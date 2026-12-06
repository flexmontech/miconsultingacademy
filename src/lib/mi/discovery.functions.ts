import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import {
  DEMO_PROSPECTS,
  DEMO_SESSION_USER_ID,
  MARKETS,
  TRAINING_PROGRAMMES,
  type CountryOption,
  type DiscoveryResult,
  type PriorityLevel,
} from "./constants";
import { extractCompanyName } from "./discovery-parser";
import { allocateProviderResults, consolidateDiscoveryResults } from "./discovery-search";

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

interface SerpApiResultItem {
  title?: string;
  link?: string;
  snippet?: string;
  date?: string;
}

interface RawSearchItem {
  title: string;
  url: string;
  snippet: string;
  publishedDate: string;
}

interface ProviderOutcome {
  provider: "Tavily" | "Google";
  results: DiscoveryResult[];
  error: string | null;
}

type SearchResponse = {
  mode: "live" | "demo";
  results: DiscoveryResult[];
  notice?: string;
  error?: string;
};

function inferCountry(text: string, url: string, market: string): CountryOption {
  if (market === "United Kingdom") return "United Kingdom";
  if (market === "United States") return "United States";
  const lower = `${text} ${url}`.toLowerCase();
  if (lower.includes(".co.uk") || lower.includes(".uk/") || lower.includes("united kingdom") || lower.includes("london") || lower.includes("uk ")) {
    return "United Kingdom";
  }
  return "United States";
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

function toDiscoveryResult(
  item: RawSearchItem,
  index: number,
  provider: "tavily" | "google",
  data: z.infer<typeof SearchInput>,
  nowIso: string,
): DiscoveryResult | null {
  let url: URL;
  try {
    url = new URL(item.url);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  } catch {
    return null;
  }

  const title = item.title.trim();
  const snippet = item.snippet.trim() || "Public snippet not available.";
  const sourceUrl = url.toString();
  const { priority, programme, opportunity } = inferPriorityAndProgramme(`${title} ${snippet}`, data.programmes);
  return {
    id: `${provider}-${Date.now()}-${index}`,
    companyName: extractCompanyName(title, snippet, sourceUrl),
    country: inferCountry(`${title} ${snippet}`, sourceUrl, data.market),
    website: url.origin,
    industry: data.industries[0] ?? "Engineering and energy",
    publicEvidence: snippet,
    sourceUrl,
    sourcePublishedDate: item.publishedDate || "Not available",
    dateSearched: nowIso,
    potentialOpportunity: opportunity,
    suggestedProgramme: programme,
    aiPriority: priority,
    isDemo: false,
  };
}

async function searchTavily(
  apiKey: string,
  query: string,
  maxResults: number,
  data: z.infer<typeof SearchInput>,
  nowIso: string,
): Promise<ProviderOutcome> {
  try {
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "basic",
        max_results: maxResults,
        include_answer: false,
      }),
    });
    if (!response.ok) {
      console.error(`Tavily search failed [${response.status}]`);
      const error = response.status === 401
        ? "Tavily API key was rejected (401)."
        : response.status === 429
          ? "Tavily rate limit reached (429)."
          : `Tavily search returned an error (${response.status}).`;
      return { provider: "Tavily", results: [], error };
    }
    const payload = (await response.json()) as { results?: TavilyResultItem[] };
    const results = (payload.results ?? [])
      .slice(0, maxResults)
      .map((item, index) => toDiscoveryResult({
        title: item.title ?? "",
        url: item.url ?? "",
        snippet: item.content ?? "",
        publishedDate: item.published_date ?? "Not available",
      }, index, "tavily", data, nowIso))
      .filter((item): item is DiscoveryResult => item !== null);
    return { provider: "Tavily", results, error: null };
  } catch (error) {
    console.error("Tavily search error:", error);
    return { provider: "Tavily", results: [], error: "Unable to reach Tavily right now." };
  }
}

async function searchGoogle(
  apiKey: string,
  query: string,
  maxResults: number,
  data: z.infer<typeof SearchInput>,
  nowIso: string,
): Promise<ProviderOutcome> {
  try {
    const params = new URLSearchParams({
      engine: "google",
      q: query,
      api_key: apiKey,
      hl: "en",
      num: String(maxResults),
    });
    if (data.market === "United Kingdom") params.set("gl", "uk");
    if (data.market === "United States") params.set("gl", "us");

    const response = await fetch(`https://serpapi.com/search.json?${params.toString()}`);
    if (!response.ok) {
      console.error(`SerpApi Google search failed [${response.status}]`);
      const error = response.status === 401
        ? "SerpApi key was rejected (401)."
        : response.status === 429
          ? "SerpApi rate limit reached (429)."
          : `SerpApi Google search returned an error (${response.status}).`;
      return { provider: "Google", results: [], error };
    }
    const payload = (await response.json()) as { organic_results?: SerpApiResultItem[]; error?: string };
    if (payload.error) {
      console.error(`SerpApi Google search error: ${payload.error}`);
      return { provider: "Google", results: [], error: "SerpApi could not complete the Google search." };
    }
    const results = (payload.organic_results ?? [])
      .slice(0, maxResults)
      .map((item, index) => toDiscoveryResult({
        title: item.title ?? "",
        url: item.link ?? "",
        snippet: item.snippet ?? "",
        publishedDate: item.date ?? "Not available",
      }, index, "google", data, nowIso))
      .filter((item): item is DiscoveryResult => item !== null);
    return { provider: "Google", results, error: null };
  } catch (error) {
    console.error("SerpApi Google search error:", error);
    return { provider: "Google", results: [], error: "Unable to reach SerpApi right now." };
  }
}

async function logSearchSession(data: z.infer<typeof SearchInput>, mode: "live" | "demo", resultCount: number) {
  await supabase.from("mi_search_sessions").insert({
    market: data.market,
    industries: data.industries,
    programmes: data.programmes,
    keyword: data.keyword || null,
    max_results: data.maxResults,
    mode,
    result_count: resultCount,
    created_by: DEMO_SESSION_USER_ID,
  }).then(() => {}, () => {});
}

export const getSearchConfig = createServerFn({ method: "GET" })
  .handler(async () => {
    const tavilyConfigured = Boolean(process.env["TAVILY_API_KEY"]?.trim());
    const serpApiConfigured = Boolean(process.env["SERPAPI_API_KEY"]?.trim());
    return { tavilyConfigured, serpApiConfigured, liveSearchConfigured: tavilyConfigured || serpApiConfigured };
  });

export const searchProspects = createServerFn({ method: "POST" })
  .inputValidator((input) => SearchInput.parse(input))
  .handler(async ({ data }): Promise<SearchResponse> => {
    const nowIso = new Date().toISOString();
    const tavilyApiKey = process.env["TAVILY_API_KEY"]?.trim();
    const serpApiKey = process.env["SERPAPI_API_KEY"]?.trim();
    const liveSearchConfigured = Boolean(tavilyApiKey || serpApiKey);
    const useDemo = data.forceDemo || !liveSearchConfigured;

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
      await logSearchSession(data, "demo", results.length);
      return {
        mode: "demo",
        results,
        notice: liveSearchConfigured
          ? "Showing clearly labelled DEMO DATA. Switch to Live Search to query current public sources via Tavily and Google through SerpApi."
          : "TAVILY_API_KEY and SERPAPI_API_KEY are not configured. Showing clearly labelled DEMO DATA for demonstration.",
      };
    }

    const marketTerms = data.market === "United Kingdom" ? "UK OR \"United Kingdom\""
      : data.market === "United States" ? "US OR \"United States\""
      : "UK OR US";
    const industryPart = data.industries.length > 0 ? data.industries.slice(0, 3).join(" OR ") : "construction infrastructure engineering capital projects";
    const progPart = data.programmes.length > 0 ? data.programmes.slice(0, 2).join(" OR ") : "\"Primavera P6\" OR \"project controls\" OR PMO";
    const query = [data.keyword, `(${industryPart})`, `(${progPart})`, `(${marketTerms})`, "(jobs OR careers OR project OR announcement)"]
      .filter(Boolean)
      .join(" ")
      .slice(0, 380);

    const allocation = allocateProviderResults(data.maxResults, Boolean(tavilyApiKey), Boolean(serpApiKey));
    const emptyOutcome = (provider: "Tavily" | "Google"): ProviderOutcome => ({ provider, results: [], error: null });
    const [tavily, google] = await Promise.all([
      tavilyApiKey && allocation.tavily > 0
        ? searchTavily(tavilyApiKey, query, allocation.tavily, data, nowIso)
        : Promise.resolve(emptyOutcome("Tavily")),
      serpApiKey && allocation.serpApi > 0
        ? searchGoogle(serpApiKey, query, allocation.serpApi, data, nowIso)
        : Promise.resolve(emptyOutcome("Google")),
    ]);

    const results = consolidateDiscoveryResults([google.results, tavily.results], data.maxResults);
    await logSearchSession(data, "live", results.length);

    const successfulProviders = [google, tavily].filter((outcome) => !outcome.error && (outcome.provider === "Google" ? allocation.serpApi > 0 : allocation.tavily > 0));
    const failures = [google, tavily].filter((outcome) => outcome.error);
    const response: SearchResponse = { mode: "live", results };
    if (results.length > 0) {
      const providerNames = successfulProviders.map((outcome) => outcome.provider === "Google" ? "Google (SerpApi)" : "Tavily").join(" + ");
      response.notice = `Live results from ${providerNames}; cross-provider duplicates removed.${failures.length ? ` ${failures.map((outcome) => outcome.error).join(" ")}` : ""}`;
    } else if (failures.length > 0) {
      response.error = `${failures.map((outcome) => outcome.error).join(" ")} Please try again or switch to Demonstration Mode.`;
    } else {
      response.notice = "No matching public prospects were found. Try a broader sector or keyword.";
    }
    return response;
  });
