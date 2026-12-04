import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ProspectProgress } from "@/components/legeseb/ProspectProgress";
import { DEFAULT_STAGES, moveProspect } from "@/lib/legeseb/model";
import { activateDemoWorkspace, getState, resetDemo, update, useAppState } from "@/lib/legeseb/store";

function ProgressHarness() {
  const state = useAppState();
  const prospect = state.prospects[0];
  if (!prospect) throw new Error("Expected an existing prospect");
  return <ProspectProgress stages={state.stages} stageId={prospect.stageId} onStageChange={(stageId) => update((current) => moveProspect(current, prospect.id, stageId))} />;
}

beforeEach(() => { activateDemoWorkspace(); resetDemo(); });
afterEach(cleanup);

describe("Prospect progress", () => {
  it("uses the existing five-stage workflow in order", () => {
    expect(DEFAULT_STAGES.map((stage) => stage.name)).toEqual(["Discovered", "Active Ready", "Pitched", "Viewed", "Won"]);
  });

  it("manually advances and moves back only the selected prospect, preserving drafts", () => {
    const before = getState();
    render(<ProgressHarness />);
    fireEvent.click(screen.getByRole("button", { name: "Set stage to Won" }));
    expect(getState().prospects[0]?.stageId).toBe("won");
    expect(getState().prospects.slice(1)).toEqual(before.prospects.slice(1));
    expect(getState().drafts).toEqual(before.drafts);
    fireEvent.click(screen.getByRole("button", { name: "Set stage to Discovered" }));
    expect(getState().prospects[0]?.stageId).toBe("discovered");
    cleanup();
    activateDemoWorkspace();
    expect(getState().prospects[0]?.stageId).toBe("discovered");
  });

  it("respects renamed workspace stages and does not advance on render", () => {
    update((state) => ({ ...state, stages: state.stages.map((stage) => stage.id === "ready" ? { ...stage, name: "Qualified" } : stage) }));
    const before = getState();
    render(<ProgressHarness />);
    expect(getState().prospects).toEqual(before.prospects);
    fireEvent.click(screen.getByRole("button", { name: "Set stage to Qualified" }));
    expect(getState().prospects[0]?.stageId).toBe("ready");
  });
});