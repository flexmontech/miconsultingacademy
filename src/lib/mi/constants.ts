// Temporary demo toggle: set to true and restore RLS/auth middleware after the client demo.
export const REQUIRE_AUTH = false;
export const DEMO_SESSION_USER_ID = "00000000-0000-0000-0000-000000000000";
export const DEMO_SESSION_EMAIL = "demo@miconsulting-academy.com";

export const MARKETS = [
  "United Kingdom",
  "United States",
  "Both markets",
] as const;
export type MarketOption = (typeof MARKETS)[number];
export type CountryOption = "United Kingdom" | "United States";

export const TARGET_INDUSTRIES = [
  "Construction and infrastructure",
  "Engineering and energy",
  "Data centres and mission-critical infrastructure",
  "Project management consultancies",
  "Oil, gas and energy",
  "Corporate project management offices (PMO)",
  "Transportation and utilities",
  "Large-scale capital projects",
  "Government & Public Sector",
  "Non-Profits & Charities",
  "SMEs & Boutique Consultancies",
] as const;
export type TargetIndustry = (typeof TARGET_INDUSTRIES)[number];

export const TRAINING_PROGRAMMES = [
  "Primavera P6 Fundamentals",
  "Primavera P6 Advanced",
  "Primavera P6 Planning and Scheduling",
  "PMO Training and Development",
  "Project Management",
  "Business Analysis",
  "Agile and Scrum",
] as const;
export type TrainingProgramme = (typeof TRAINING_PROGRAMMES)[number];

export const SALES_STATUSES = [
  "New",
  "Under Review",
  "Qualified",
  "Shortlisted",
  "Contacted",
  "Follow-up Required",
  "Converted",
  "Not Suitable",
] as const;
export type SalesStatus = (typeof SALES_STATUSES)[number];

export const PRIORITIES = ["High", "Medium", "Low"] as const;
export type PriorityLevel = (typeof PRIORITIES)[number];

export interface QualificationSummary {
  companyOverview: string;
  verifiedPublicEvidence: string[];
  potentialOpportunity: string;
  priority: PriorityLevel;
  priorityReason: string;
  suggestedProgramme: string;
  salesConversationAngle: string;
  evidenceGapsAndUncertainties: string[];
  recommendedNextAction: string;
  assessedAt: string;
}

export interface DiscoveryResult {
  id: string;
  companyName: string;
  country: CountryOption;
  website: string;
  industry: string;
  publicEvidence: string;
  sourceUrl: string;
  sourcePublishedDate: string;
  dateSearched: string;
  potentialOpportunity: string;
  suggestedProgramme: string;
  aiPriority: PriorityLevel;
  isDemo: boolean;
}

export function normalizeDomain(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed || trimmed === "not available") return null;
  try {
    const parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function normalizeCompanyName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function findDuplicateLead<T extends { id: string; company_name: string; normalized_domain?: string | null; website?: string | null }>(
  existing: T[],
  candidate: { companyName: string; website?: string | null },
): T | null {
  const candDomain = normalizeDomain(candidate.website);
  const candName = normalizeCompanyName(candidate.companyName);
  for (const lead of existing) {
    const leadDomain = lead.normalized_domain ?? normalizeDomain(lead.website);
    if (candDomain && leadDomain && candDomain === leadDomain) return lead;
    if (candName && normalizeCompanyName(lead.company_name) === candName) return lead;
  }
  return null;
}

/**
 * Illustrative demonstration accounts (Part 11).
 * Clearly marked DEMO DATA — never presented as live search results or verified MI customers.
 */
export const DEMO_PROSPECTS: Omit<DiscoveryResult, "dateSearched">[] = [
  {
    id: "demo-bechtel",
    companyName: "Bechtel",
    country: "United States",
    website: "https://www.bechtel.com",
    industry: "Large-scale capital projects",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): Public engineering & project controls careers frequently list Primavera P6 scheduling and mega-project controls roles across US energy and infrastructure programmes.",
    sourceUrl: "https://www.bechtel.com/careers/",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential enterprise upskilling for project planners and controls teams supporting complex capital schedules.",
    suggestedProgramme: "Primavera P6 Planning and Scheduling",
    aiPriority: "High",
    isDemo: true,
  },
  {
    id: "demo-aecom",
    companyName: "AECOM",
    country: "United States",
    website: "https://aecom.com",
    industry: "Construction and infrastructure",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): Publicly announced transportation and water infrastructure delivery contracts often require standardised PMO and P6 schedule governance.",
    sourceUrl: "https://aecom.com/services/program-management/",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential PMO methodology alignment and Primavera P6 Advanced cohort training for regional delivery teams.",
    suggestedProgramme: "PMO Training and Development",
    aiPriority: "High",
    isDemo: true,
  },
  {
    id: "demo-turner-townsend",
    companyName: "Turner & Townsend",
    country: "United Kingdom",
    website: "https://www.turnerandtownsend.com",
    industry: "Project management consultancies",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): UK programme management and data centre advisory teams regularly recruit project controls specialists and schedule managers.",
    sourceUrl: "https://www.turnerandtownsend.com/services/programme-management/",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential specialist Primavera P6 Planning and Scheduling training for expanding UK project controls practices.",
    suggestedProgramme: "Primavera P6 Advanced",
    aiPriority: "High",
    isDemo: true,
  },
  {
    id: "demo-atkinsrealis",
    companyName: "AtkinsRéalis",
    country: "United Kingdom",
    website: "https://www.atkinsrealis.com",
    industry: "Engineering and energy",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): Public UK rail, nuclear, and energy transition delivery programmes indicate ongoing demand for structured project management and planning capability.",
    sourceUrl: "https://www.atkinsrealis.com/en/markets",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential cross-functional Project Management and Primavera P6 Fundamentals cohorts for graduate and mid-level engineers.",
    suggestedProgramme: "Primavera P6 Fundamentals",
    aiPriority: "Medium",
    isDemo: true,
  },
  {
    id: "demo-jacobs",
    companyName: "Jacobs",
    country: "United States",
    website: "https://www.jacobs.com",
    industry: "Data centres and mission-critical infrastructure",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): Mission-critical facility and advanced manufacturing project portfolios highlight complex schedule integration and business analysis needs.",
    sourceUrl: "https://www.jacobs.com/solutions",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential Business Analysis and PMO governance training for mission-critical delivery leaders.",
    suggestedProgramme: "Business Analysis",
    aiPriority: "Medium",
    isDemo: true,
  },
  {
    id: "demo-balfour-beatty",
    companyName: "Balfour Beatty",
    country: "United Kingdom",
    website: "https://www.balfourbeatty.com",
    industry: "Transportation and utilities",
    publicEvidence: "DEMO DATA (illustrative — requires human verification): Major UK highways, rail, and power transmission projects require rigorous planning, scheduling, and subcontractor controls.",
    sourceUrl: "https://www.balfourbeatty.com/how-we-work/",
    sourcePublishedDate: "Illustrative sample",
    potentialOpportunity: "Potential Primavera P6 Planning and Scheduling workshops for regional project planners and site controls staff.",
    suggestedProgramme: "Primavera P6 Planning and Scheduling",
    aiPriority: "High",
    isDemo: true,
  },
];