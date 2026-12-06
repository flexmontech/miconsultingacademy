import {
  normalizeCompanyName,
  normalizeDomain,
  type DiscoveryResult,
} from "./constants";

export interface ProviderAllocation {
  tavily: number;
  serpApi: number;
}

/** Allocate one capped request per configured provider without exceeding the user's result limit. */
export function allocateProviderResults(
  maxResults: number,
  tavilyAvailable: boolean,
  serpApiAvailable: boolean,
): ProviderAllocation {
  const limit = Math.min(10, Math.max(1, Math.trunc(maxResults)));
  if (tavilyAvailable && serpApiAvailable) {
    const serpApi = Math.ceil(limit / 2);
    return { tavily: limit - serpApi, serpApi };
  }
  return {
    tavily: tavilyAvailable ? limit : 0,
    serpApi: serpApiAvailable ? limit : 0,
  };
}

/** Consolidate provider batches, removing repeated sources, domains and company names. */
export function consolidateDiscoveryResults(
  batches: DiscoveryResult[][],
  maxResults: number,
): DiscoveryResult[] {
  const seenSources = new Set<string>();
  const seenDomains = new Set<string>();
  const seenNames = new Set<string>();
  const consolidated: DiscoveryResult[] = [];

  for (const result of batches.flat()) {
    const source = result.sourceUrl.trim().toLowerCase().replace(/\/$/, "");
    const domain = normalizeDomain(result.website);
    const name = normalizeCompanyName(result.companyName);
    const genericName = name === "organisation see source";

    if (source && seenSources.has(source)) continue;
    if (domain && seenDomains.has(domain)) continue;
    if (name && !genericName && seenNames.has(name)) continue;

    if (source) seenSources.add(source);
    if (domain) seenDomains.add(domain);
    if (name && !genericName) seenNames.add(name);
    consolidated.push(result);
    if (consolidated.length >= maxResults) break;
  }

  return consolidated;
}
