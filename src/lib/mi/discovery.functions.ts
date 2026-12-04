import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  DEMO_PROSPECTS,
  MARKETS,
  TRAINING_PROGRAMMES,
  type CountryOption,
  type DiscoveryResult,
  type PriorityLevel,
} from "./constants";

const SearchInput = z.object({
  market: z.enum(MARKETS),
  industries: z.array(z.string()).default([]),
  programmes: z.array(z.string()).default([]),
  keyword: z.string().trim().max(120).optional().default(""),
  maxResults: z.number().int().min(1).max(10).default(5),
  forceDemo: z.boolean().optional().default(false),
});

interface TavilyResultItem {
  title?: string;
  url?: string;
  content?: string;
  published_date?: string;
}

function inferCountry(text: string, url: string, market: string): CountryOption {
  if (market === "United Kingdom") return "United Kingdom";
  if (market === "United States") return "United States";
  const lower = `${text} ${url}`.toLowerCase();
  if (lower.includes(".co.uk") || lower.includes(".uk/") || lower.includes("united kingdom") || lower.includes("london") || lower.includes("uk ")) {
    return "United Kingdom";
  }
  return "United States";
}

function inferCompanyName(title: string, url: string): string {
  const cleanTitle = title.split(/[|\-–—]/)[0]?.trim() ?? "";
  if (cleanTitle && cleanTitle.length >= 2 && cleanTitle.length <= 70) return cleanTitle;
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const root = host.split(".")[0] ?? host;
    return root.charAt(0).toUpperCase() + root.slice(1);
  } catch {
    return "Not available";
  }
}

function inferPriorityAndProgramme(text: string, selectedProgrammes: string[]): { priority: PriorityLevel; programme: string; opportunity: string } {
  const lower = text.toLowerCase();
  const hasP6 = lower.includes("primavera") || lower.includes("p6");
  const hasControls = lower.includes("project controls") || lower.includes("planner") || lower.includes("scheduler") || lower.includes("pmo");
  const hasCapital = lower.includes("infrastructure") || lower.includes("capital project") || lower.includes("construction") || lower.includes("data centre") || lower.includes("data center");

  const priority: PriorityLevel = hasP6 || (hasControls && hasCapital) ? "High" : hasControls || hasCapital ? "Medium" : "Low";
  const programme = selectedProgrammes[0] ?? (
    hasP6 ? "Primavera P6 Planning and Scheduling"
      : lower.includes("pmo") ? "PMO Training and Development"
      : lower.includes("agile") || lower.includes("scrum") ? "Agile and Scrum"
      : lower.includes("business analyst") || lower.includes("business analysis") ? "Business Analysis"
      : TRAINING_PROGRAMMES[0]
  );
  const opportunity = hasP6
    ? "Public signal references Primavera P6 or scheduling roles; potential corporate training opportunity (requires verification)."
    : hasControls
      ? "Public signal indicates project controls or PMO activity; potential team capability development opportunity (requires verification)."
      : "Relevant sector activity identified in public sources; verify whether internal project delivery teams require training.";
  return { priority, programme, opportunity };
}

export const getSearchConfig = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const key = process.env["TAVILY_API_KEY"];
    return { tavilyConfigured: Boolean(key && key.trim().length > 0) };
  });

export const searchProspects = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => SearchInput.parse(input))
  .handler(async ({ data, context }): Promise<{
    mode: "live" | "demo";
    results: DiscoveryResult[];
    notice?: string;
    error?: string;
  }> => {
    const nowIso = new Date().toISOString();
    const apiKey = process.env["TAVILY_API_KEY"]?.trim();
    const useDemo = data.forceDemo || !apiKey;

    if (useDemo) {
      const kw = data.keyword.toLowerCase();
      let filtered = DEMO_PROSPECTS.filter((p) => {
        if (data.market !== "Both markets" && p.country !== data.market) return false;
        if (data.industries.length > 0 && !data.industries.includes(p.industry)) return false;
        if (kw && !`${p.companyName} ${p.industry} ${p.publicEvidence} ${p.suggestedProgramme}`.toLowerCase().includes(kw)) return false;
        return true;
      });
      if (filtered.length === 0) {
        filtered = DEMO_PROSPECTS.filter((p) => data.market === "Both markets" || p.country === data.market);
      }
      const results: DiscoveryResult[] = filtered.slice(0, data.maxResults).map((p) => ({
        ...p,
        suggestedProgramme: data.programmes[0] ?? p.suggestedProgramme,
        dateSearched: nowIso,
      }));

      await context.supabase.from("mi_search_sessions").insert({
        market: data.market,
        industries: data.industries,
        programmes: data.programmes,
        keyword: data.keyword || null,
        max_results: data.maxResults,
        mode: "demo",
        result_count: results.length,
        created_by: context.userId,
      });

      return {
        mode: "demo",
        results,
        notice: apiKey
          ? "Showing clearly labelled DEMO DATA. Switch to Live Search to query current public web sources via Tavily."
          : "TAVILY_API_KEY is not yet configured on the server. Showing clearly labelled DEMO DATA for demonstration.",
      };
    }

    const marketTerms =
      data.market === "United Kingdom" ? "UK OR \"United Kingdom\""
        : data.market === "United States" ? "US OR \"United States\""
        : "UK OR US";
    const industryPart = data.industries.length > 0 ? data.industries.slice(0, 3).join(" OR ") : "construction infrastructure engineering capital projects";
    const progPart = data.programmes.length > 0 ? data.programmes.slice(0, 2).join(" OR ") : "\"Primavera P6\" OR \"project controls\" OR PMO";
    const query = [data.keyword, `(${industryPart})`, `(${progPart})`, `(${marketTerms})`, "(jobs OR careers OR project OR announcement)"]
      .filter(Boolean)
      .join(" ")
      .slice(0, 380);

    try {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: "basic",
          max_results: data.maxResults,
          include_answer: false,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`Tavily search failed [${response.status}]: ${errText}`);
        return {
          mode: "live",
          results: [],
          error: response.status === 401
            ? "Tavily API key was rejected (401). Please verify TAVILY_API_KEY in server secrets."
            : response.status === 429
              ? "Tavily API rate limit reached (429). Please wait a moment before searching again."
              : `Tavily search returned an error (${response.status}). Please try again.`,
        };
      }

      const payload = (await response.json()) as { results?: TavilyResultItem[] };
      const rawItems = payload.results ?? [];
      const results: DiscoveryResult[] = rawItems.slice(0, data.maxResults).map((item, idx) => {
        const url = item.url ?? "";
        const title = item.title ?? "";
        const snippet = item.content?.trim() || "Public snippet not available.";
        let website = "Not available";
        try {
          if (url) website = new URL(url).origin;
        } catch {
          website = "Not available";
        }
        const { priority, programme, opportunity } = inferPriorityAndProgramme(`${title} ${snippet}`, data.programmes);
        return {
          id: `live-${Date.now()}-${idx}`,
          companyName: inferCompanyName(title, url),
          country: inferCountry(`${title} ${snippet}`, url, data.market),
          website,
          industry: data.industries[0] ?? "Engineering and energy",
          publicEvidence: snippet,
          sourceUrl: url,
          sourcePublishedDate: item.published_date || "Not available",
          dateSearched: nowIso,
          potentialOpportunity: opportunity,
          suggestedProgramme: programme,
          aiPriority: priority,
          isDemo: false,
        };
      });

      await context.supabase.from("mi_search_sessions").insert({
        market: data.market,
        industries: data.industries,
        programmes: data.programmes,
        keyword: data.keyword || null,
        max_results: data.maxResults,
        mode: "live",
        result_count: results.length,
        created_by: context.userId,
      });

      return { mode: "live", results };
    } catch (err) {
      console.error("Tavily search error:", err);
      return {
        mode: "live",
        results: [],
        error: "Unable to reach the Tavily search service right now. Please try again or switch to Demonstration Mode.",
      };
    }
  });