import { describe, expect, it } from "vitest";
import {
  DEMO_PROSPECTS,
  MARKETS,
  SALES_STATUSES,
  TARGET_INDUSTRIES,
  TRAINING_PROGRAMMES,
  findDuplicateLead,
  normalizeDomain,
} from "@/lib/mi/constants";

describe("MI Academy Sales Intelligence domain rules", () => {
  it("supports the required UK, US, and Both markets", () => {
    expect(MARKETS).toEqual(["United Kingdom", "United States", "Both markets"]);
  });

  it("includes all 8 target industries and 7 MI training programmes", () => {
    expect(TARGET_INDUSTRIES).toHaveLength(8);
    expect(TRAINING_PROGRAMMES).toHaveLength(7);
    expect(TRAINING_PROGRAMMES).toContain("Primavera P6 Planning and Scheduling");
    expect(TRAINING_PROGRAMMES).toContain("PMO Training and Development");
  });

  it("includes all 8 required sales pipeline statuses", () => {
    expect(SALES_STATUSES).toEqual([
      "New",
      "Under Review",
      "Qualified",
      "Shortlisted",
      "Contacted",
      "Follow-up Required",
      "Converted",
      "Not Suitable",
    ]);
  });

  it("marks every demonstration prospect explicitly as DEMO DATA", () => {
    expect(DEMO_PROSPECTS.length).toBe(6);
    for (const item of DEMO_PROSPECTS) {
      expect(item.isDemo).toBe(true);
      expect(item.publicEvidence).toContain("DEMO DATA");
    }
  });

  it("normalizes domains and prevents duplicate leads by domain or company name", () => {
    expect(normalizeDomain("https://www.Bechtel.com/careers")).toBe("bechtel.com");
    expect(normalizeDomain("Not available")).toBeNull();

    const existing = [
      { id: "1", company_name: "Turner & Townsend", normalized_domain: "turnerandtownsend.com", website: "https://www.turnerandtownsend.com" },
    ];
    expect(findDuplicateLead(existing, { companyName: "Turner & Townsend UK", website: "https://turnerandtownsend.com/uk" })?.id).toBe("1");
    expect(findDuplicateLead(existing, { companyName: "Turner and Townsend", website: null })).toBeNull();
    expect(findDuplicateLead(existing, { companyName: "  turner & townsend  ", website: null })?.id).toBe("1");
    expect(findDuplicateLead(existing, { companyName: "Jacobs", website: "https://jacobs.com" })).toBeNull();
  });
});