import { hasDemoEntry } from "@/lib/mi/demo-session";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { fetchLeadActivities, fetchLeads, type MiActivityRow, type MiLeadRow } from "@/lib/mi/leads";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LeadDetailDialog } from "@/components/mi/LeadDetailDialog";

export const Route = createFileRoute("/activity")({
  ssr: false,
  beforeLoad: async () => {
    if (!REQUIRE_AUTH) {
      if (!hasDemoEntry()) throw redirect({ to: "/auth" });
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  head: () => ({
    meta: [
      { title: "Activity & Notes — MI Academy Sales Intelligence" },
      { name: "description", content: "Chronological log of internal notes, AI assessments, status changes, and human follow-up approvals." },
      { property: "og:title", content: "Activity & Notes — MI Academy Sales Intelligence" },
      { property: "og:description", content: "Chronological log of internal notes, AI assessments, status changes, and human follow-up approvals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ActivityPage,
});

const TYPES = ["all", "note", "approval", "assessment", "status_change", "created"] as const;

function ActivityPage() {
  const [activities, setActivities] = useState<MiActivityRow[]>([]);
  const [leads, setLeads] = useState<MiLeadRow[]>([]);
  const [filter, setFilter] = useState<(typeof TYPES)[number]>("all");
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<MiLeadRow | null>(null);

  useEffect(() => {
    Promise.all([fetchLeadActivities(), fetchLeads()])
      .then(([a, l]) => {
        setActivities(a);
        setLeads(l);
      })
      .finally(() => setLoading(false));
  }, []);

  const leadMap = useMemo(() => new Map(leads.map((l) => [l.id, l])), [leads]);
  const filtered = useMemo(
    () => (filter === "all" ? activities : activities.filter((a) => a.activity_type === filter)),
    [activities, filter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Audit & Collaboration</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Activity & Internal Notes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Full audit trail of internal staff notes, human sales approvals, status updates, and AI assessments.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`rounded-md border px-2.5 py-1.5 text-xs capitalize transition-colors ${
                filter === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"
              }`}
            >
              {t.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading activity log...</p>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed shadow-xs">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No activity entries recorded for this filter yet.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => {
            const lead = leadMap.get(a.lead_id);
            return (
              <Card key={a.id} className="shadow-xs">
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">{a.activity_type.replace("_", " ")}</Badge>
                      {lead ? (
                        <button
                          type="button"
                          onClick={() => setSelectedLead(lead)}
                          className="text-sm font-semibold text-primary hover:underline"
                        >
                          {lead.company_name}
                        </button>
                      ) : (
                        <span className="text-sm font-semibold text-foreground">Lead record</span>
                      )}
                    </div>
                    <p className="text-sm text-foreground">{a.content}</p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>{a.author_email ?? "MI Staff"}</p>
                    <p className="font-mono">{new Date(a.created_at).toLocaleString()}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <LeadDetailDialog
        lead={selectedLead}
        open={Boolean(selectedLead)}
        onOpenChange={(open) => { if (!open) setSelectedLead(null); }}
        onLeadUpdated={(updated) => {
          setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
          setSelectedLead(updated);
          fetchLeadActivities().then(setActivities).catch(() => {});
        }}
      />
    </div>
  );
}