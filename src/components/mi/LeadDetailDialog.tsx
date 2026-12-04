import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, ExternalLink, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SALES_STATUSES, type QualificationSummary, type SalesStatus } from "@/lib/mi/constants";
import {
  addLeadNote,
  approveLeadForFollowup,
  fetchLeadActivities,
  saveLeadAssessment,
  updateLeadFields,
  type MiActivityRow,
  type MiLeadRow,
} from "@/lib/mi/leads";
import { assessProspect } from "@/lib/mi/qualify.functions";
import { AssessmentPanel, PriorityBadge } from "./AssessmentPanel";
import { LeadOutreach } from "./LeadOutreach";

interface LeadDetailDialogProps {
  lead: MiLeadRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLeadUpdated: (lead: MiLeadRow) => void;
}

export function LeadDetailDialog({ lead, open, onOpenChange, onLeadUpdated }: LeadDetailDialogProps) {
  const runAssess = useServerFn(assessProspect);
  const [activities, setActivities] = useState<MiActivityRow[]>([]);
  const [loadingAct, setLoadingAct] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [owner, setOwner] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [assessing, setAssessing] = useState(false);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    if (!lead || !open) return;
    setOwner(lead.assigned_owner ?? "");
    setLoadingAct(true);
    fetchLeadActivities(lead.id)
      .then(setActivities)
      .catch(() => setActivities([]))
      .finally(() => setLoadingAct(false));
  }, [lead, open]);

  if (!lead) return null;

  const urls = Array.isArray(lead.source_urls) ? (lead.source_urls as string[]) : [];
  const assessment = (lead.qualification_summary as unknown as QualificationSummary | null) ?? null;

  async function handleStatusChange(nextStatus: SalesStatus) {
    if (!lead) return;
    try {
      const updated = await updateLeadFields(lead.id, { sales_status: nextStatus }, lead.sales_status);
      onLeadUpdated(updated);
      setActivities(await fetchLeadActivities(lead.id));
      toast.success(`Status updated to ${nextStatus}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update status.");
    }
  }

  async function handleOwnerSave() {
    if (!lead) return;
    try {
      const updated = await updateLeadFields(lead.id, { assigned_owner: owner.trim() }, lead.sales_status);
      onLeadUpdated(updated);
      toast.success("Assigned owner updated.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update owner.");
    }
  }

  async function handleRunAssessment() {
    if (!lead) return;
    setAssessing(true);
    try {
      const res = await runAssess({
        data: {
          companyName: lead.company_name,
          country: lead.country,
          website: lead.website ?? "Not available",
          industry: lead.industry,
          publicEvidence: lead.source_evidence ?? "",
          sourceUrl: urls[0] ?? "",
          isDemo: lead.is_demo,
        },
      });
      if (res.error || !res.assessment) {
        toast.error(res.error ?? "AI assessment failed.");
        return;
      }
      const updated = await saveLeadAssessment(lead.id, res.assessment);
      onLeadUpdated(updated);
      setActivities(await fetchLeadActivities(lead.id));
      toast.success("AI Sales Agent assessment saved.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI assessment failed.");
    } finally {
      setAssessing(false);
    }
  }

  async function handleApproveFollowup() {
    if (!lead) return;
    setApproving(true);
    try {
      const updated = await approveLeadForFollowup(lead.id);
      onLeadUpdated(updated);
      setActivities(await fetchLeadActivities(lead.id));
      toast.success("Human approval recorded. No automated messages were sent.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to record approval.");
    } finally {
      setApproving(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!lead || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await addLeadNote(lead.id, noteText);
      setNoteText("");
      setActivities(await fetchLeadActivities(lead.id));
      toast.success("Internal note added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle className="text-xl">{lead.company_name}</DialogTitle>
            <PriorityBadge priority={lead.ai_priority} />
            {lead.is_demo && <Badge variant="secondary">DEMO DATA</Badge>}
          </div>
          <DialogDescription>
            {lead.industry} · {lead.country} · Discovered {new Date(lead.discovery_date).toLocaleDateString()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="grid gap-3 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Sales status
              <select
                aria-label="Sales status"
                value={lead.sales_status}
                onChange={(e) => handleStatusChange(e.target.value as SalesStatus)}
                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground"
              >
                {SALES_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-1 text-xs font-medium text-muted-foreground">
              Assigned owner
              <div className="flex gap-1.5">
                <Input
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="MI staff email or name"
                  className="h-9 bg-card text-sm"
                />
                <Button type="button" size="sm" variant="outline" onClick={handleOwnerSave}>Save</Button>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-primary/25 bg-primary/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  <ShieldAlert className="h-4 w-4" />
                  Human-in-the-Loop Sales Approval
                </p>
                <p className="text-xs text-muted-foreground">
                  This system never sends automated emails, LinkedIn messages, or calls. Approval records human sign-off for MI staff to conduct manual follow-up.
                </p>
              </div>
              {lead.approved_for_followup ? (
                <div className="flex items-center gap-1.5 rounded-md border border-primary/30 bg-card px-3 py-1.5 text-xs font-medium text-primary">
                  <CheckCircle2 className="h-4 w-4" />
                  Approved by {lead.approved_by_email} on {lead.approved_at ? new Date(lead.approved_at).toLocaleDateString() : ""}
                </div>
              ) : (
                <Button size="sm" onClick={handleApproveFollowup} disabled={approving}>
                  {approving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />}
                  Approve for Sales Follow-up
                </Button>
              )}
            </div>
          </div>

          <LeadOutreach lead={lead} onUpdated={onLeadUpdated} />

          <div className="space-y-2 rounded-lg border border-border bg-card p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Public Evidence & Sources</p>
            <p className="text-foreground">{lead.source_evidence || "No source snippet recorded."}</p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
              <span>
                Website:{" "}
                {lead.website && lead.website !== "Not available" ? (
                  <a href={lead.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline">
                    {lead.website} <ExternalLink className="h-3 w-3" />
                  </a>
                ) : "Not available"}
              </span>
              <span>Source published: {lead.source_published_date || "Not available"}</span>
              <span>Suggested programme: <strong className="text-foreground">{lead.suggested_programme || "Not available"}</strong></span>
            </div>
            {urls.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {urls.map((u, idx) => (
                  <a
                    key={idx}
                    href={u}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-border bg-muted/50 px-2 py-1 text-xs text-accent hover:underline"
                  >
                    Source link {idx + 1} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">AI Sales Agent Qualification</h3>
              <Button size="sm" variant="outline" onClick={handleRunAssessment} disabled={assessing}>
                {assessing ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                {assessment ? "Re-run AI Assessment" : "Assess Opportunity"}
              </Button>
            </div>
            {assessment ? (
              <AssessmentPanel assessment={assessment} />
            ) : (
              <p className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                No AI qualification assessment has been run for this lead yet. Click &ldquo;Assess Opportunity&rdquo; to generate an on-demand assessment.
              </p>
            )}
          </div>

          <div className="space-y-3 border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Internal Notes & Activity History</h3>
            <form onSubmit={handleAddNote} className="space-y-2">
              <Textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add an internal note, human verification finding, or manual follow-up update..."
                rows={2}
              />
              <Button type="submit" size="sm" disabled={savingNote || !noteText.trim()}>
                {savingNote ? "Saving..." : "Add Internal Note"}
              </Button>
            </form>

            <div className="space-y-2">
              {loadingAct ? (
                <p className="text-xs text-muted-foreground">Loading activity history...</p>
              ) : activities.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity recorded yet.</p>
              ) : (
                activities.map((a) => (
                  <div key={a.id} className="rounded-md border border-border bg-muted/30 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 text-muted-foreground">
                      <span className="font-medium capitalize text-foreground">{a.activity_type.replace("_", " ")}</span>
                      <span>
                        {a.author_email ?? "MI Staff"} · {new Date(a.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-foreground">{a.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}