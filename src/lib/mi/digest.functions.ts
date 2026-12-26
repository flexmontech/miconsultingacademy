import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createServerFn } from "@tanstack/react-start";
import { DIGEST_RECIPIENT, DIGEST_SCHEDULE_LABEL } from "./digest";

export interface DigestStatus {
  recipient: string;
  schedule: string;
  lastRun: { status: string; startedAt: string; prospectsSent: number; trigger: string; note: string | null } | null;
  totalProspectsSent: number;
}

export const getDigestStatus = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async (): Promise<DigestStatus> => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [{ data: runs, error: runError }, { count, error: countError }] = await Promise.all([
    supabaseAdmin
      .from("mi_digest_runs")
      .select("status, started_at, prospects_sent, trigger, error")
      .order("started_at", { ascending: false })
      .limit(1),
    supabaseAdmin.from("mi_digest_prospects").select("id", { count: "exact", head: true }).eq("delivery_status", "sent"),
  ]);
  if (runError || countError) throw new Error("Unable to read digest history.");
  const last = runs?.[0];
  const status = last?.status === "running" && Date.now() - new Date(last.started_at).getTime() > 20 * 60 * 1000
    ? "interrupted"
    : last?.status;
  return {
    recipient: DIGEST_RECIPIENT,
    schedule: DIGEST_SCHEDULE_LABEL,
    lastRun: last
      ? { status: status ?? last.status, startedAt: last.started_at, prospectsSent: last.prospects_sent, trigger: last.trigger, note: last.error }
      : null,
    totalProspectsSent: count ?? 0,
  };
});

/** Manual run from Settings. The recipient is fixed on the server and repeat runs are rate-limited there. */
export const runDigestNow = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(
  async (): Promise<{ status: string; message: string; prospectsSent: number }> => {
    const { runLeadDigest } = await import("./digest.server");
    const summary = await runLeadDigest({ trigger: "manual", dryRun: false });
    return { status: summary.status, message: summary.message, prospectsSent: summary.prospectsSent };
  },
);
