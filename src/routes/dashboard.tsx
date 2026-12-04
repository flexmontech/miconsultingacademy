import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  KanbanSquare,
  Mail,
  Search,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { hasDemoEntry } from "@/lib/mi/demo-session";
import { followUpState } from "@/lib/mi/outreach";
import { fetchLeadActivities, fetchLeads, type MiActivityRow, type MiLeadRow } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/mi/AssessmentPanel";
import { LeadDetailDialog } from "@/components/mi/LeadDetailDialog";

export const Route = createFileRoute("/dashboard")({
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
    { label: "Total Prospects", value: leads.length, icon: Building2, box: "border-t-4 border-t-tile-navy bg-tile-navy-soft/75", iconBg: "bg-tile-navy text-primary-foreground" },
    { label: "New", value: countStatus("New"), icon: Sparkles, box: "border-t-4 border-t-tile-blue bg-tile-blue-soft/75", iconBg: "bg-tile-blue text-primary-foreground" },
    { label: "Under Review", value: countStatus("Under Review"), icon: Eye, box: "border-t-4 border-t-tile-indigo bg-tile-indigo-soft/75", iconBg: "bg-tile-indigo text-primary-foreground" },
    { label: "Qualified", value: countStatus("Qualified"), icon: CheckCircle2, box: "border-t-4 border-t-tile-teal bg-tile-teal-soft/75", iconBg: "bg-tile-teal text-primary-foreground" },
    { label: "Shortlisted", value: countStatus("Shortlisted"), icon: Star, box: "border-t-4 border-t-tile-amber bg-tile-amber-soft/75", iconBg: "bg-tile-amber text-primary-foreground" },
    { label: "Contacted", value: countStatus("Contacted"), icon: Mail, box: "border-t-4 border-t-tile-violet bg-tile-violet-soft/75", iconBg: "bg-tile-violet text-primary-foreground" },
    { label: "Follow-ups Required", value: countStatus("Follow-up Required"), icon: Clock, box: "border-t-4 border-t-tile-coral bg-tile-coral-soft/75", iconBg: "bg-tile-coral text-primary-foreground" },
    { label: "Converted", value: countStatus("Converted"), icon: Trophy, box: "border-t-4 border-t-tile-emerald bg-tile-emerald-soft/75", iconBg: "bg-tile-emerald text-primary-foreground" },
  ];

  const priorityLeads = leads.filter((l) => l.ai_priority === "High" && l.sales_status !== "Not Suitable").slice(0, 5);
  const reminders = leads.filter(l => followUpState(l.follow_up_at, l.sales_status)).sort((a, b) => (a.follow_up_at ?? "").localeCompare(b.follow_up_at ?? ""));
  const recentLeads = leads.slice(0, 5);
  const leadNameMap = new Map(leads.map((l) => [l.id, l.company_name]));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-sidebar via-primary to-tile-blue p-5 text-primary-foreground shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/80">MI Consulting Academy</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-primary-foreground">Sales Intelligence Dashboard</h1>
            <p className="mt-1 text-sm text-primary-foreground/85">
              Live metrics from your internal MI Academy corporate prospect pipeline.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" className="font-semibold shadow-xs">
              <Link to="/discovery">
                <Search className="mr-1.5 h-4 w-4" /> Prospect Discovery
              </Link>
            </Button>
            <Button asChild variant="outline" className="border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground">
              <Link to="/pipeline">
                <KanbanSquare className="mr-1.5 h-4 w-4" /> Lead Pipeline
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <Card key={m.label} className={`overflow-hidden border shadow-xs transition-transform hover:-translate-y-0.5 ${m.box}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-foreground/80">{m.label}</p>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md shadow-2xs ${m.iconBg}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-foreground">{loading ? "—" : m.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <section className="border-y border-border py-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Clock className="h-5 w-5 text-tile-coral" />Follow-up Reminders</h2>
          <Badge variant="outline">{reminders.filter(l => followUpState(l.follow_up_at, l.sales_status) === "overdue").length} overdue · {reminders.filter(l => followUpState(l.follow_up_at, l.sales_status) === "upcoming").length} upcoming</Badge>
        </div>
        {reminders.length === 0 ? <p className="text-sm text-muted-foreground">No follow-ups scheduled.</p> : <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {reminders.map(lead => <Button key={lead.id} variant="outline" className="h-auto min-w-0 justify-start whitespace-normal p-3 text-left" onClick={() => setSelectedLead(lead)}>
            <div className="min-w-0 space-y-1"><p className="break-words font-semibold">{lead.company_name}</p><p className={followUpState(lead.follow_up_at, lead.sales_status) === "overdue" ? "text-destructive" : "text-muted-foreground"}>{followUpState(lead.follow_up_at, lead.sales_status) === "overdue" ? "Overdue" : "Upcoming"} · {lead.follow_up_at ? new Date(lead.follow_up_at).toLocaleString() : ""}</p><p className="break-words text-xs text-muted-foreground">{lead.assigned_owner || "Unassigned"}</p></div>
          </Button>)}
        </div>}
      </section>

      {!loading && leads.length === 0 ? (
        <Card className="border-2 border-dashed border-tile-blue/35 bg-tile-blue-soft/45 shadow-xs">
          <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-tile-blue text-primary-foreground shadow-xs">
              <Search className="h-6 w-6" />
            </span>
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
          <Card className="overflow-hidden border-t-4 border-t-tile-coral shadow-xs">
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

          <Card className="overflow-hidden border-t-4 border-t-tile-blue shadow-xs">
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

          <Card className="overflow-hidden border-t-4 border-t-tile-teal shadow-xs">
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
