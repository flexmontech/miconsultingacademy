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
import { extractCompanyName, formatEvidenceBullets } from "@/lib/mi/discovery-parser";

describe("MI Academy Sales Intelligence domain rules", () => {
  it("supports the required UK, US, and Both markets", () => {
    expect(MARKETS).toEqual(["United Kingdom", "United States", "Both markets"]);
  });

  it("includes all 11 target industries and 7 MI training programmes", () => {
    expect(TARGET_INDUSTRIES).toHaveLength(11);
    expect(TRAINING_PROGRAMMES).toHaveLength(7);
    expect(TRAINING_PROGRAMMES).toContain("Primavera P6 Planning and Scheduling");
    expect(TRAINING_PROGRAMMES).toContain("PMO Training and Development");
  });

  it.each([
    "Government & Public Sector",
    "Non-Profits & Charities",
    "SMEs & Boutique Consultancies",
  ])("supports %s as a prospect search sector", (sector) => {
    expect(TARGET_INDUSTRIES).toContain(sector);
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

  it("extracts real employer names instead of raw job-ad titles", () => {
    expect(
      extractCompanyName(
        "Senior Primavera P6 Planner at Balfour Beatty | LinkedIn",
        "Join our rail team in London.",
        "https://www.linkedin.com/jobs/view/12345",
      ),
    ).toBe("Balfour Beatty");

    expect(
      extractCompanyName(
        "P6 Planner (Warwick) - Costain Group - Reed.co.uk",
        "Infrastructure planning role using Primavera P6.",
        "https://www.reed.co.uk/jobs/p6-planner/123",
      ),
    ).toBe("Costain Group");

    expect(
      extractCompanyName(
        "Current Vacancy | P6 Planner",
        "Delivering major UK rail programmes.",
        "https://careers.mace-group.com/jobs/p6-planner",
      ),
    ).toBe("Mace Group");
  });

  it("does not present job-board page titles as company names", () => {
    expect(
      extractCompanyName(
        "P6 Planning Job Vacancies North West",
        "Browse the latest planning vacancies.",
        "https://www.p6planning.co.uk/jobs/north-west",
      ),
    ).toBe("Organisation (see source)");
    expect(
      extractCompanyName(
        "Primavera P6 Planner Scheduler Jobs",
        "Find your next scheduling role.",
        "https://www.primaverap6jobs.com/latest",
      ),
    ).toBe("Organisation (see source)");
  });

  it("formats messy scraped snippets into clean readable bullet points", () => {
    const raw = `
      ### Apply Now | Sign in
      **Mace Group** is hiring a Senior Primavera P6 Planner | London • Full-time
      Lead baseline schedules for major UK rail infrastructure programmes.
      https://example.com/apply
      Work closely with PMO and project controls leads across multiple capital projects.
    `;
    const bullets = formatEvidenceBullets(raw, 3);
    expect(bullets.length).toBeGreaterThanOrEqual(2);
    expect(bullets.length).toBeLessThanOrEqual(3);
    expect(bullets.join(" ")).not.toContain("###");
    expect(bullets.join(" ")).not.toContain("**");
    expect(bullets.join(" ")).not.toContain("https://");
  });
});