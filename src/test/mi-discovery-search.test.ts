import { describe, expect, it } from "vitest";
import type { DiscoveryResult } from "@/lib/mi/constants";
import { allocateProviderResults, consolidateDiscoveryResults } from "@/lib/mi/discovery-search";

function prospect(overrides: Partial<DiscoveryResult>): DiscoveryResult {
  return {
    id: "result-1",
    companyName: "Example Construction",
    country: "United Kingdom",
    website: "https://example.com",
    industry: "Construction and infrastructure",
    publicEvidence: "Public project controls signal.",
    sourceUrl: "https://example.com/careers/planner",
    sourcePublishedDate: "Not available",
    dateSearched: "2026-12-06T18:00:00.000Z",
    potentialOpportunity: "Potential training opportunity.",
    suggestedProgramme: "Primavera P6 Planning and Scheduling",
    aiPriority: "High",
    isDemo: false,
    ...overrides,
  };
}

describe("multi-provider prospect discovery", () => {
  it("splits one user-requested limit between Tavily and SerpApi", () => {
    expect(allocateProviderResults(5, true, true)).toEqual({ tavily: 2, serpApi: 3 });
    expect(allocateProviderResults(10, true, true)).toEqual({ tavily: 5, serpApi: 5 });
  });

  it("uses only the configured provider and never exceeds ten requested results", () => {
    expect(allocateProviderResults(5, true, false)).toEqual({ tavily: 5, serpApi: 0 });
    expect(allocateProviderResults(5, false, true)).toEqual({ tavily: 0, serpApi: 5 });
    expect(allocateProviderResults(20, true, true)).toEqual({ tavily: 5, serpApi: 5 });
  });

  it("removes repeated sources, domains and company names across provider batches", () => {
    const google = prospect({ id: "google-1" });
    const sameDomain = prospect({ id: "tavily-1", companyName: "Different Trading Name", sourceUrl: "https://example.com/projects/rail" });
    const sameName = prospect({ id: "tavily-2", website: "https://example.org", sourceUrl: "https://example.org/jobs/pmo" });
    const unique = prospect({ id: "tavily-3", companyName: "Unique Infrastructure", website: "https://unique.test", sourceUrl: "https://unique.test/careers" });
    expect(consolidateDiscoveryResults([[google], [sameDomain, sameName, unique]], 5)).toEqual([google, unique]);
  });

  it("caps consolidated output at the requested result count", () => {
    const first = prospect({ id: "google-1" });
    const second = prospect({ id: "tavily-1", companyName: "Second Company", website: "https://second.test", sourceUrl: "https://second.test/careers" });
    expect(consolidateDiscoveryResults([[first], [second]], 1)).toEqual([first]);
  });
});
