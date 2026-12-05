import { Badge } from "@/components/ui/badge";
import { summarizePublicEvidence } from "@/lib/mi/discovery-parser";
import type { PriorityLevel, QualificationSummary } from "@/lib/mi/constants";

export function PriorityBadge({ priority }: { priority: string }) {
  const p = priority as PriorityLevel;
  const cls =
    p === "High"
      ? "border-priority-high/30 bg-priority-high/10 text-priority-high"
      : p === "Medium"
        ? "border-priority-medium/30 bg-priority-medium/10 text-priority-medium"
        : "border-priority-low/30 bg-priority-low/10 text-priority-low";
  return (
    <Badge variant="outline" className={`font-medium ${cls}`}>
      {priority} Priority
    </Badge>
  );
}

export function AssessmentPanel({ assessment }: { assessment: QualificationSummary }) {
  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">AI-generated assessment</p>
          <p className="text-xs text-muted-foreground">
            Priority is an AI-assisted recommendation, not a confirmed sales qualification.
          </p>
        </div>
        <PriorityBadge priority={assessment.priority} />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Company overview</p>
        <p className="text-foreground">{assessment.companyOverview}</p>
      </div>

      <div className="rounded-md border border-border bg-card p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Verified public information</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-foreground">
          {summarizePublicEvidence(assessment.verifiedPublicEvidence.join("\n")).map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-md border border-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">AI-generated assessment · Opportunity</p>
          <p className="mt-1 text-foreground">{assessment.potentialOpportunity}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Suggested MI programme:</span> {assessment.suggestedProgramme}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Priority rationale:</span> {assessment.priorityReason}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">Suggested sales approach</p>
          <p className="mt-1 text-foreground">{assessment.salesConversationAngle}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Recommended next action:</span> {assessment.recommendedNextAction}
          </p>
        </div>
      </div>

      <div className="rounded-md border border-priority-medium/40 bg-priority-medium/5 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-priority-medium">
          Information requiring human verification
        </p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-foreground">
          {assessment.evidenceGapsAndUncertainties.map((gap, idx) => (
            <li key={idx}>{gap}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}