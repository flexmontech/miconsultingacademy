import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const DigestJobBody = z.object({
  kind: z.literal("lead-digest"),
  dryRun: z.boolean().optional(),
  testRecipient: z.string().trim().email().optional(),
});

export const Route = createFileRoute("/api/public/jobs/lead-digest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const parsed = DigestJobBody.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request body." }, { status: 400 });

        const { runLeadDigest } = await import("@/lib/mi/digest.server");
        const summary = await runLeadDigest({
          trigger: "schedule",
          dryRun: parsed.data.dryRun ?? false,
          ...(parsed.data.testRecipient ? { testRecipient: parsed.data.testRecipient } : {}),
        });
        return Response.json(summary, { status: summary.status === "failed" ? 500 : 200 });
      },
    },
  },
});
