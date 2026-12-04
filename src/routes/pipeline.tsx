import { hasDemoEntry } from "@/lib/mi/demo-session";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, KanbanSquare, Search, Table as TableIcon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  PRIORITIES,
  REQUIRE_AUTH,
  SALES_STATUSES,
  TARGET_INDUSTRIES,
  TRAINING_PROGRAMMES,
  type SalesStatus,
} from "@/lib/mi/constants";
import { fetchLeads, removeDemoLeads, updateLeadFields, type MiLeadRow } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PriorityBadge } from "@/components/mi/AssessmentPanel";
import { LeadDetailDialog } from "@/components/mi/LeadDetailDialog";

export const Route = createFileRoute("/pipeline")({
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
      { title: "Lead Pipeline — MI Academy Sales Intelligence" },
      { name: "description", content: "Manage saved corporate prospects, AI qualification assessments, human follow-up approvals, and sales statuses." },
      { property: "og:title", content: "Lead Pipeline — MI Academy Sales Intelligence" },
      { property: "og:description", content: "Manage saved corporate prospects, AI qualification assessments, human follow-up approvals, and sales statuses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PipelinePage,
});

const PRIORITY_RANK: Record<string, number> = { High: 3, Medium: 2, Low: 1 };

const STAGE_BOX_STYLES: Record<SalesStatus, string> = {
  New: "border-t-4 border-t-tile-blue bg-tile-blue-soft/45",
  "Under Review": "border-t-4 border-t-tile-indigo bg-tile-indigo-soft/45",
  Qualified: "border-t-4 border-t-tile-teal bg-tile-teal-soft/45",
  Shortlisted: "border-t-4 border-t-tile-amber bg-tile-amber-soft/45",
  Contacted: "border-t-4 border-t-tile-violet bg-tile-violet-soft/45",
  "Follow-up Required": "border-t-4 border-t-tile-coral bg-tile-coral-soft/45",
  Converted: "border-t-4 border-t-tile-emerald bg-tile-emerald-soft/45",
  "Not Suitable": "border-t-4 border-t-muted-foreground/40 bg-muted/50",
};

function PipelinePage() {
  const [leads, setLeads] = useState<MiLeadRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"table" | "kanban">("table");
  const [selectedLead, setSelectedLead] = useState<MiLeadRow | null>(null);

  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("all");
  const [industry, setIndustry] = useState("all");
  const [programme, setProgramme] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "priority">("date");

  useEffect(() => {
    fetchLeads().then(setLeads).finally(() => setLoading(false));
  }, []);

  const demoCount = useMemo(() => leads.filter((l) => l.is_demo).length, [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => {
        if (country !== "all" && l.country !== country) return false;
        if (industry !== "all" && l.industry !== industry) return false;
        if (programme !== "all" && l.suggested_programme !== programme) return false;
        if (priority !== "all" && l.ai_priority !== priority) return false;
        if (status !== "all" && l.sales_status !== status) return false;
        if (q && !`${l.company_name} ${l.industry} ${l.suggested_programme ?? ""} ${l.assigned_owner ?? ""}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return (PRIORITY_RANK[b.ai_priority] ?? 0) - (PRIORITY_RANK[a.ai_priority] ?? 0);
        }
        return new Date(b.discovery_date).getTime() - new Date(a.discovery_date).getTime();
      });
  }, [leads, search, country, industry, programme, priority, status, sortBy]);

  async function handleQuickStatus(lead: MiLeadRow, nextStatus: SalesStatus) {
    try {
      const updated = await updateLeadFields(lead.id, { sales_status: nextStatus }, lead.sales_status);
      setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      toast.success(`${lead.company_name} moved to ${nextStatus}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function handleClearDemo() {
    try {
      const removed = await removeDemoLeads();
      setLeads((prev) => prev.filter((l) => !l.is_demo));
      toast.success(`Removed ${removed} demo record(s). Live records remain intact.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove demo records.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-sidebar via-primary to-tile-indigo p-5 text-primary-foreground shadow-sm sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/80">Sales Pipeline</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-primary-foreground">Lead Management</h1>
            <p className="mt-1 text-sm text-primary-foreground/85">
              Qualify saved prospects, record human follow-up approvals, and track corporate opportunities.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {demoCount > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
                onClick={handleClearDemo}
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove Demo ({demoCount})
              </Button>
            )}
            <div className="inline-flex rounded-md border border-primary-foreground/25 bg-primary-foreground/10 p-0.5">
              <Button size="sm" variant={view === "table" ? "secondary" : "ghost"} className={view === "table" ? "" : "text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"} onClick={() => setView("table")}>
                <TableIcon className="mr-1.5 h-3.5 w-3.5" /> Table
              </Button>
              <Button size="sm" variant={view === "kanban" ? "secondary" : "ghost"} className={view === "kanban" ? "" : "text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"} onClick={() => setView("kanban")}>
                <KanbanSquare className="mr-1.5 h-3.5 w-3.5" /> Pipeline
              </Button>
            </div>
            <Button asChild size="sm" variant="secondary" className="font-semibold">
              <Link to="/discovery"><Search className="mr-1.5 h-3.5 w-3.5" /> Discover More</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="shadow-xs">
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company or owner..." className="lg:col-span-2" />
          <select aria-label="Filter by country" value={country} onChange={(e) => setCountry(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm">
            <option value="all">All countries</option>
            <option value="United Kingdom">United Kingdom</option>
            <option value="United States">United States</option>
          </select>
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm">
            <option value="all">All statuses</option>
            {SALES_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm">
            <option value="all">All priorities</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select aria-label="Sort leads" value={sortBy} onChange={(e) => setSortBy(e.target.value as "date" | "priority")} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm">
            <option value="date">Sort: Discovery date</option>
            <option value="priority">Sort: AI priority</option>
          </select>
          <select aria-label="Filter by industry" value={industry} onChange={(e) => setIndustry(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm lg:col-span-3">
            <option value="all">All industries</option>
            {TARGET_INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select aria-label="Filter by programme" value={programme} onChange={(e) => setProgramme(e.target.value)} className="h-10 rounded-md border border-input bg-card px-2.5 text-sm lg:col-span-3">
            <option value="all">All training programmes</option>
            {TRAINING_PROGRAMMES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading pipeline...</p>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed shadow-xs">
          <CardContent className="py-12 text-center">
            <p className="text-sm font-medium text-foreground">No leads match your current filters.</p>
            <p className="mt-1 text-xs text-muted-foreground">Discover corporate prospects and save them to build your MI Academy sales pipeline.</p>
          </CardContent>
        </Card>
      ) : view === "table" ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organisation</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Suggested Programme</TableHead>
                <TableHead>AI Priority</TableHead>
                <TableHead>Sales Status</TableHead>
                <TableHead>Follow-up Approval</TableHead>
                <TableHead>Discovered</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((lead) => (
                <TableRow key={lead.id} className="cursor-pointer hover:bg-muted/40" onClick={() => setSelectedLead(lead)}>
                  <TableCell>
                    <div className="font-medium text-foreground">
                      {lead.company_name} {lead.is_demo && <Badge variant="secondary" className="ml-1 text-[10px]">DEMO DATA</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">{lead.industry}</div>
                  </TableCell>
                  <TableCell className="text-sm">{lead.country}</TableCell>
                  <TableCell className="text-sm">{lead.suggested_programme || "Not available"}</TableCell>
                  <TableCell><PriorityBadge priority={lead.ai_priority} /></TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Status for ${lead.company_name}`}
                      value={lead.sales_status}
                      onChange={(e) => handleQuickStatus(lead, e.target.value as SalesStatus)}
                      className="h-8 rounded border border-input bg-card px-2 text-xs"
                    >
                      {SALES_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </TableCell>
                  <TableCell className="text-xs">
                    {lead.approved_for_followup ? (
                      <span className="inline-flex items-center gap-1 font-medium text-primary">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Pending human review</span>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {new Date(lead.discovery_date).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-2 lg:grid-cols-4">
          {SALES_STATUSES.map((stage) => {
            const items = filtered.filter((l) => l.sales_status === stage);
            return (
              <div key={stage} className={`rounded-lg border border-border p-3 shadow-2xs ${STAGE_BOX_STYLES[stage]}`}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-foreground">{stage}</h2>
                  <Badge variant="secondary" className="font-mono text-[11px]">{items.length}</Badge>
                </div>
                <div className="space-y-2.5">
                  {items.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedLead(lead)}
                      className="w-full rounded-md border border-border bg-card p-3 text-left shadow-2xs transition-colors hover:border-accent"
                    >
                      <p className="text-sm font-medium text-foreground">{lead.company_name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{lead.country} · {lead.suggested_programme}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={lead.ai_priority} />
                        {lead.is_demo && <Badge variant="secondary" className="text-[10px]">DEMO</Badge>}
                      </div>
                    </button>
                  ))}
                  {items.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No leads</p>}
                </div>
              </div>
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
        }}
      />
    </div>
  );
}