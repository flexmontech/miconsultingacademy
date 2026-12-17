import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const DigestJobBody = z.object({
  kind: z.literal("lead-digest"),
  dryRun: z.boolean().optional(),
}).strict();

export const Route = createFileRoute("/api/public/jobs/lead-digest")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const parsed = DigestJobBody.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "Invalid request body." }, { status: 400 });

        const { runLeadDigest } = await import("@/lib/mi/digest.server");
        const work = runLeadDigest({
          trigger: "schedule",
          dryRun: parsed.data.dryRun ?? false,
        });
        // Nitro's Cloudflare adapter attaches the hosting execution context here.
        // Retain the work if the scheduler stops waiting after its five-second window.
        if ("waitUntil" in request && typeof request.waitUntil === "function") request.waitUntil(work);
        const summary = await work;
        return Response.json({ status: summary.status, candidatesReviewed: summary.candidatesReviewed, prospectsSent: summary.prospectsSent }, { status: summary.status === "failed" ? 500 : 200 });
      },
    },
  },
});
