import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, KanbanSquare, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { fetchLeadActivities, fetchLeads, type MiActivityRow, type MiLeadRow } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/mi/AssessmentPanel";
import { LeadDetailDialog } from "@/components/mi/LeadDetailDialog";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    if (!REQUIRE_AUTH) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  head: () => ({
    meta: [
      { title: "Dashboard — MI Academy Sales Intelligence" },
      { name: "description", content: "Overview of corporate prospect discovery, qualification, and sales pipeline activity for MI Consulting Academy." },
      { property: "og:title", content: "Dashboard — MI Academy Sales Intelligence" },
      { property: "og:description", content: "Overview of corporate prospect discovery, qualification, and sales pipeline activity for MI Consulting Academy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const [leads, setLeads] = useState<MiLeadRow[]>([]);
  const [activities, setActivities] = useState<MiActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<MiLeadRow | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchLeads(), fetchLeadActivities()])
      .then(([l, a]) => {
        if (!active) return;
        setLeads(l);
        setActivities(a.slice(0, 8));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const countStatus = (status: string) => leads.filter((l) => l.sales_status === status).length;
  const metrics = [
    { label: "Total Prospects", value: leads.length },
    { label: "New", value: countStatus("New") },
    { label: "Under Review", value: countStatus("Under Review") },
    { label: "Qualified", value: countStatus("Qualified") },
    { label: "Shortlisted", value: countStatus("Shortlisted") },
    { label: "Contacted", value: countStatus("Contacted") },
    { label: "Follow-ups Required", value: countStatus("Follow-up Required") },
    { label: "Converted", value: countStatus("Converted") },
  ];

  const priorityLeads = leads.filter((l) => l.ai_priority === "High" && l.sales_status !== "Not Suitable").slice(0, 5);
  const recentLeads = leads.slice(0, 5);
  const leadNameMap = new Map(leads.map((l) => [l.id, l.company_name]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">MI Consulting Academy</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sales Intelligence Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Live metrics from your internal MI Academy corporate prospect pipeline.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/discovery">
              <Search className="mr-1.5 h-4 w-4" /> Prospect Discovery
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/pipeline">
              <KanbanSquare className="mr-1.5 h-4 w-4" /> Lead Pipeline
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map((m) => (
          <Card key={m.label} className="shadow-xs">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">{m.label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-foreground">{loading ? "—" : m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {!loading && leads.length === 0 ? (
        <Card className="border-dashed shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <h2 className="text-lg font-semibold text-foreground">No corporate prospects saved yet</h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Start in Prospect Discovery to search UK and US organisations for Primavera P6, PMO, and project management training signals, assess opportunities, and save leads to your pipeline.
            </p>
            <Button asChild className="mt-5">
              <Link to="/discovery">
                Open Prospect Discovery <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Priority Prospects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {priorityLeads.length === 0 ? (
                <p className="text-sm text-muted-foreground">No High-priority prospects in the active pipeline yet.</p>
              ) : (
                priorityLeads.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLead(lead)}
                    className="flex w-full items-start justify-between gap-2 rounded-md border border-border bg-card p-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{lead.company_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{lead.suggested_programme || lead.industry}</p>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-[11px]">{lead.sales_status}</Badge>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recently Saved Leads</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recentLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => setSelectedLead(lead)}
                  className="flex w-full items-start justify-between gap-2 rounded-md border border-border bg-card p-3 text-left transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {lead.company_name} {lead.is_demo && <span className="text-[10px] font-normal text-muted-foreground">(DEMO)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{lead.country} · {lead.industry}</p>
                  </div>
                  <PriorityBadge priority={lead.ai_priority} />
                </button>
              ))}
            </CardContent>
          </Card>

          <Card className="shadow-xs">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Recent Activity</CardTitle>
                <Link to="/activity" className="text-xs text-accent hover:underline">View all</Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent activity recorded.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="rounded-md border border-border bg-muted/30 p-2.5 text-xs">
                    <p className="font-medium text-foreground">{leadNameMap.get(a.lead_id) ?? "Lead"}</p>
                    <p className="mt-0.5 text-muted-foreground">{a.content}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/80">{new Date(a.created_at).toLocaleString()}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <LeadDetailDialog
        lead={selectedLead}
        open={Boolean(selectedLead)}
        onOpenChange={(open) => { if (!open) setSelectedLead(null); }}
        onLeadUpdated={(updated) => {
          setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
          setSelectedLead(updated);
        }}
      />
    </div>
  );
}
