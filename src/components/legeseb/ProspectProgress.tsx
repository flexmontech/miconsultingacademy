import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Stage } from "@/lib/legeseb/model";
import { cn } from "@/lib/utils";

interface ProspectProgressProps {
  stages: Stage[];
  stageId: string;
  onStageChange: (stageId: string) => void;
}

const stageColors = [
  "text-progress-discovered",
  "text-progress-ready",
  "text-progress-pitched",
  "text-progress-viewed",
  "text-progress-won",
];

export function ProspectProgress({ stages, stageId, onStageChange }: ProspectProgressProps) {
  const currentIndex = stages.findIndex((stage) => stage.id === stageId);
  const currentStage = stages[currentIndex];

  return (
    <section aria-label="Prospect progress" className="space-y-4 border-y border-border py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Lead progress</h2>
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {currentStage ? `Stage ${currentIndex + 1} of ${stages.length} · ${currentStage.name}` : "Stage not assigned"}
        </p>
      </div>
      <ol className="flex flex-col gap-1 sm:flex-row sm:gap-0" aria-label="Pipeline stages">
        {stages.map((stage, index) => {
          const active = index === currentIndex;
          const passed = currentIndex >= 0 && index < currentIndex;
          return (
            <li key={stage.id} className={cn("relative min-w-0 flex-1", stageColors[index % stageColors.length])}>
              {index < stages.length - 1 && (
                <span aria-hidden="true" data-passed={passed} className="progress-connector absolute left-[21px] top-7 h-full w-0.5 bg-border sm:left-1/2 sm:top-[21px] sm:h-0.5 sm:w-full" />
              )}
              <Button
                variant="ghost"
                aria-label={`Set stage to ${stage.name}`}
                aria-current={active ? "step" : undefined}
                disabled={active}
                title={stage.name}
                onClick={() => onStageChange(stage.id)}
                className="progress-step relative h-auto w-full justify-start gap-3 rounded-none px-0 py-2 text-left text-inherit hover:bg-transparent hover:text-inherit disabled:opacity-100 sm:flex-col sm:justify-start sm:gap-3 sm:px-1 sm:py-0 sm:text-center"
              >
                <span data-active={active} data-passed={passed} className="progress-node flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-current text-sm font-semibold">
                  {passed ? <Check aria-hidden="true" /> : index + 1}
                </span>
                <span data-active={active} className={cn("progress-label min-h-10 min-w-0 content-center whitespace-normal break-words rounded-md px-2 py-1 text-xs sm:w-full", active ? "font-bold" : "font-medium")}>
                  {stage.name}
                </span>
              </Button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}