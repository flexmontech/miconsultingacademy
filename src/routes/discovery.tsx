import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { BookmarkPlus, ExternalLink, Info, Loader2, Search, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  MARKETS,
  REQUIRE_AUTH,
  TARGET_INDUSTRIES,
  TRAINING_PROGRAMMES,
  type DiscoveryResult,
  type MarketOption,
  type QualificationSummary,
} from "@/lib/mi/constants";
import { getSearchConfig, searchProspects } from "@/lib/mi/discovery.functions";
import { assessProspect } from "@/lib/mi/qualify.functions";
import { saveProspectAsLead, type MiLeadRow } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AssessmentPanel, PriorityBadge } from "@/components/mi/AssessmentPanel";
import { LeadDetailDialog } from "@/components/mi/LeadDetailDialog";

export const Route = createFileRoute("/discovery")({
  ssr: false,
  beforeLoad: async () => {
    if (!REQUIRE_AUTH) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  head: () => ({
    meta: [
      { title: "Prospect Discovery — MI Academy Sales Intelligence" },
      { name: "description", content: "Search UK and US corporate organisations for Primavera P6, PMO, and project management training opportunities." },
      { property: "og:title", content: "Prospect Discovery — MI Academy Sales Intelligence" },
      { property: "og:description", content: "Search UK and US corporate organisations for Primavera P6, PMO, and project management training opportunities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DiscoveryPage,
});

function DiscoveryPage() {
  const fetchConfig = useServerFn(getSearchConfig);
  const runSearch = useServerFn(searchProspects);
  const runAssess = useServerFn(assessProspect);

  const [tavilyConfigured, setTavilyConfigured] = useState(false);
  const [forceDemo, setForceDemo] = useState(false);
  const [market, setMarket] = useState<MarketOption>("Both markets");
  const [industries, setIndustries] = useState<string[]>(["Construction and infrastructure"]);
  const [programmes, setProgrammes] = useState<string[]>(["Primavera P6 Planning and Scheduling"]);
  const [keyword, setKeyword] = useState("");
  const [maxResults, setMaxResults] = useState(5);

  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<DiscoveryResult[]>([]);
  const [lastMode, setLastMode] = useState<"live" | "demo" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [assessments, setAssessments] = useState<Record<string, QualificationSummary>>({});
  const [assessingId, setAssessingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [duplicateLead, setDuplicateLead] = useState<MiLeadRow | null>(null);

  useEffect(() => {
    fetchConfig().then((cfg) => setTavilyConfigured(cfg.tavilyConfigured)).catch(() => setTavilyConfigured(false));
  }, [fetchConfig]);

  function toggleSelection(list: string[], value: string, setter: (v: string[]) => void) {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const clamped = Math.min(10, Math.max(1, Number(maxResults) || 5));
    setMaxResults(clamped);
    setSearching(true);
    setError(null);
    setNotice(null);
    try {
      const res = await runSearch({
        data: { market, industries, programmes, keyword: keyword.trim(), maxResults: clamped, forceDemo },
      });
      setLastMode(res.mode);
      setResults(res.results);
      if (res.notice) setNotice(res.notice);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed. Please try again.");
    } finally {
      setSearching(false);
    }
  }

  async function handleAssess(item: DiscoveryResult) {
    setAssessingId(item.id);
    try {
      const res = await runAssess({
        data: {
          companyName: item.companyName,
          country: item.country,
          website: item.website,
          industry: item.industry,
          publicEvidence: item.publicEvidence,
          sourceUrl: item.sourceUrl,
          isDemo: item.isDemo,
        },
      });
      if (res.error || !res.assessment) {
        toast.error(res.error ?? "Unable to complete AI assessment.");
        return;
      }
      setAssessments((prev) => ({ ...prev, [item.id]: res.assessment! }));
      toast.success(`AI assessment ready for ${item.companyName}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI assessment failed.");
    } finally {
      setAssessingId(null);
    }
  }

  async function handleSave(item: DiscoveryResult, status: "New" | "Shortlisted") {
    setSavingId(item.id);
    try {
      const { lead, duplicate } = await saveProspectAsLead(item, status, assessments[item.id] ?? null);
      if (duplicate) {
        toast.warning(`${lead.company_name} already exists in your pipeline. Opening existing record.`);
        setDuplicateLead(lead);
      } else {
        toast.success(`${lead.company_name} saved to Lead Pipeline (${status}).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save prospect.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">AI Sales Agent</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Prospect Discovery</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Discover UK and US corporate organisations with public Primavera P6, PMO, or capital project demand signals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {tavilyConfigured && !forceDemo ? (
            <Badge className="bg-primary text-primary-foreground">LIVE SEARCH (Tavily)</Badge>
          ) : (
            <Badge variant="secondary" className="border border-priority-medium/40 text-priority-medium">
              DEMONSTRATION MODE
            </Badge>
          )}
          {tavilyConfigured && (
            <Button type="button" size="sm" variant="outline" onClick={() => setForceDemo((v) => !v)}>
              {forceDemo ? "Switch to Live Search" : "Use Demo Mode"}
            </Button>
          )}
        </div>
      </div>

      {!tavilyConfigured && (
        <div className="flex items-start gap-2.5 rounded-lg border border-priority-medium/40 bg-priority-medium/5 p-3.5 text-sm text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-priority-medium" />
          <div>
            <p className="font-medium">Demonstration Mode active — TAVILY_API_KEY not yet configured</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Live public web search requires <code className="font-mono">TAVILY_API_KEY</code> in server-side project secrets. Until configured, searches return clearly labelled illustrative DEMO DATA accounts.
            </p>
          </div>
        </div>
      )}

      <Card className="shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Search Criteria</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
              <label className="grid gap-1.5 text-sm font-medium">
                Geographic market
                <select
                  aria-label="Geographic market"
                  value={market}
                  onChange={(e) => setMarket(e.target.value as MarketOption)}
                  className="h-10 rounded-md border border-input bg-card px-3 text-sm font-normal text-foreground"
                >
                  {MARKETS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Company or keyword (optional)
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. nuclear, rail, planner, HS2"
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Max results (1–10)
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={maxResults}
                  onChange={(e) => setMaxResults(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Target industries (multi-select)</p>
              <div className="flex flex-wrap gap-2">
                {TARGET_INDUSTRIES.map((ind) => {
                  const active = industries.includes(ind);
                  return (
                    <button
                      key={ind}
                      type="button"
                      onClick={() => toggleSelection(industries, ind, setIndustries)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted"
                      }`}
                    >
                      {ind}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Potential training programmes (multi-select)</p>
              <div className="flex flex-wrap gap-2">
                {TRAINING_PROGRAMMES.map((prog) => {
                  const active = programmes.includes(prog);
                  return (
                    <button
                      key={prog}
                      type="button"
                      onClick={() => toggleSelection(programmes, prog, setProgrammes)}
                      className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
                        active
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted"
                      }`}
                    >
                      {prog}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Searches run only on click. AI qualification is triggered on demand per prospect to control API usage.
              </p>
              <Button type="submit" disabled={searching}>
                {searching ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}
                Search Prospects
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {notice && (
        <div className="rounded-md border border-border bg-muted/60 px-4 py-2.5 text-xs text-muted-foreground">{notice}</div>
      )}
      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      )}

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">
              Search Results ({results.length}) {lastMode === "demo" && <span className="ml-1 text-xs font-normal text-muted-foreground">· DEMO DATA</span>}
            </h2>
          </div>

          <div className="space-y-4">
            {results.map((item) => {
              const itemAssessment = assessments[item.id];
              return (
                <Card key={item.id} className="shadow-xs">
                  <CardContent className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-foreground">{item.companyName}</h3>
                          <Badge variant="outline">{item.country}</Badge>
                          <PriorityBadge priority={itemAssessment?.priority ?? item.aiPriority} />
                          {item.isDemo && <Badge variant="secondary">DEMO DATA</Badge>}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.industry} · Suggested programme: <strong className="text-foreground">{itemAssessment?.suggestedProgramme ?? item.suggestedProgramme}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {item.website && item.website !== "Not available" && (
                          <Button asChild size="sm" variant="outline">
                            <a href={item.website} target="_blank" rel="noreferrer">
                              View Company <ExternalLink className="ml-1 h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => handleAssess(item)} disabled={assessingId === item.id}>
                          {assessingId === item.id ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                          Assess Opportunity
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => handleSave(item, "Shortlisted")} disabled={savingId === item.id}>
                          <Star className="mr-1.5 h-3.5 w-3.5" /> Shortlist
                        </Button>
                        <Button size="sm" onClick={() => handleSave(item, "New")} disabled={savingId === item.id}>
                          <BookmarkPlus className="mr-1.5 h-3.5 w-3.5" /> Save Prospect
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-md border border-border bg-muted/30 p-3 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Public Evidence</p>
                      <p className="text-foreground">{item.publicEvidence}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">Potential MI training opportunity:</span> {item.potentialOpportunity}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                        {item.sourceUrl ? (
                          <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline">
                            Source link <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span>Source URL: Not available</span>
                        )}
                        <span>Source date: {item.sourcePublishedDate}</span>
                        <span>Date searched: {new Date(item.dateSearched).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {itemAssessment && <AssessmentPanel assessment={itemAssessment} />}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <LeadDetailDialog
        lead={duplicateLead}
        open={Boolean(duplicateLead)}
        onOpenChange={(open) => { if (!open) setDuplicateLead(null); }}
        onLeadUpdated={(updated) => setDuplicateLead(updated)}
      />
    </div>
  );
}