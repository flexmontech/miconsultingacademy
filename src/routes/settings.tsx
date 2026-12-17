import { hasDemoEntry } from "@/lib/mi/demo-session";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, KeyRound, Send, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { getSearchConfig } from "@/lib/mi/discovery.functions";
import { getDigestStatus, runDigestNow, type DigestStatus } from "@/lib/mi/digest.functions";
import { fetchCurrentUserRole, fetchSettings, removeDemoLeads, updateSettings } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/settings")({
  ssr: false,
  beforeLoad: async () => {
    if (!REQUIRE_AUTH) {
      if (!hasDemoEntry()) throw redirect({ to: "/auth" });
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  head: () => ({
    meta: [
      { title: "Settings — MI Academy Sales Intelligence" },
      { name: "description", content: "Manage MI Consulting Academy searches, Monday and Thursday prospect digests, staff access and business details." },
      { property: "og:title", content: "Settings — MI Academy Sales Intelligence" },
      { property: "og:description", content: "Manage MI Consulting Academy searches, Monday and Thursday prospect digests, staff access and business details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const fetchConfig = useServerFn(getSearchConfig);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "sales_user">("sales_user");
  const [tavilyConfigured, setTavilyConfigured] = useState(false);
  const [ukDetails, setUkDetails] = useState("");
  const [usDetails, setUsDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const fetchDigestStatus = useServerFn(getDigestStatus);
  const sendDigest = useServerFn(runDigestNow);
  const [digest, setDigest] = useState<DigestStatus | null>(null);
  const [sendingDigest, setSendingDigest] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ""));
    fetchCurrentUserRole().then(setRole).catch(() => setRole("sales_user"));
    fetchConfig().then((c) => setTavilyConfigured(c.tavilyConfigured)).catch(() => setTavilyConfigured(false));
    fetchDigestStatus().then(setDigest).catch(() => setDigest(null));
    fetchSettings().then((s) => {
      if (s) {
        setUkDetails(s.uk_business_details ?? "");
        setUsDetails(s.us_business_details ?? "");
      }
    }).catch(() => {});
  }, [fetchConfig, fetchDigestStatus]);

  async function handleSaveFooter(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSettings(ukDetails, usDetails);
      toast.success("MI UK and MI US business details saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSendDigest() {
    setSendingDigest(true);
    try {
      const result = await sendDigest();
      if (result.status === "sent" || result.status === "no_new_prospects") toast.success(result.message);
      else toast.error(result.message);
      fetchDigestStatus().then(setDigest).catch(() => {});
    } catch {
      toast.error("The digest could not be completed. Please try again later.");
    } finally {
      setSendingDigest(false);
    }
  }

  async function handleClearDemo() {
    setClearing(true);
    try {
      const count = await removeDemoLeads();
      toast.success(`Removed ${count} DEMO DATA record(s). Live records were not affected.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove demo records.");
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Configuration</p>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Application Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Internal staff access, live search configuration status, and MI Consulting Academy business details.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" /> Staff Account & Access
            </CardTitle>
            <CardDescription>Authenticated internal access for MI Consulting Academy staff.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Signed-in user</span>
              <span className="font-medium text-foreground">{email || (REQUIRE_AUTH ? "Loading..." : "Open Demo Access (sign-in paused)")}</span>
            </div>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-muted-foreground">Assigned role</span>
              <Badge variant="outline">{role === "admin" ? "Administrator" : "Sales User"}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Internal prospects, AI assessments, and activity notes are protected behind authenticated access and are never publicly exposed.
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-primary" /> Tavily Live Search API
            </CardTitle>
            <CardDescription>Server-side web search integration for Prospect Discovery.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Integration status</span>
              {tavilyConfigured ? (
                <Badge className="bg-primary text-primary-foreground">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Configured (Live Search)
                </Badge>
              ) : (
                <Badge variant="secondary">Not configured (Demo Mode)</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              To enable live public web search, configure the <code className="font-mono text-foreground">TAVILY_API_KEY</code> secret in Project Settings → Secrets. Keys are read exclusively on the server and never exposed to browsers.
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-primary" /> Monday &amp; Thursday Prospect Digest
            </CardTitle>
            <CardDescription>
              Searches recent UK and US public contract awards, removes organisations already in the pipeline or sent before, reads public contact details from each organisation's own website, and emails the list to the sales manager for verification. Prospects are never contacted.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Schedule</p>
                <p className="font-medium text-foreground">{digest?.schedule ?? "Monday and Thursday, 07:12 UTC"}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Sent to</p>
                <p className="truncate font-medium text-foreground">{digest?.recipient ?? "info@mi-consulting.co.uk"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Last run</p>
                <p className="font-medium text-foreground">
                  {digest?.lastRun
                    ? `${new Date(digest.lastRun.startedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · ${
                        digest.lastRun.status === "sent"
                          ? `${digest.lastRun.prospectsSent} prospect(s) sent`
                          : digest.lastRun.status === "no_new_prospects"
                            ? "no new prospects"
                            : digest.lastRun.status === "running"
                              ? "in progress"
                              : "did not complete"
                      }`
                    : "Not run yet"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <span className="text-xs text-muted-foreground">
                {digest ? `${digest.totalProspectsSent} prospect(s) sent to date. ` : ""}{email ? "Sending now emails the sales manager straight away and can take up to a minute." : "Manual sending requires a signed-in staff account; scheduled delivery runs independently of demo access."}
              </span>
              <Button onClick={handleSendDigest} disabled={sendingDigest || !email}>
                <Send className="mr-1.5 h-4 w-4" />
                {sendingDigest ? "Searching and sending..." : "Send digest now"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">MI UK & MI US Business Details (Footer)</CardTitle>
            <CardDescription>
              Add official MI Consulting Academy UK and US business details once supplied by the owner. Administrators can update these values.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveFooter} className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                MI UK Business Details
                <Input
                  value={ukDetails}
                  onChange={(e) => setUkDetails(e.target.value)}
                  placeholder="Enter official MI UK address or registration details"
                  disabled={role !== "admin"}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                MI US Business Details
                <Input
                  value={usDetails}
                  onChange={(e) => setUsDetails(e.target.value)}
                  placeholder="Enter official MI US address or office details"
                  disabled={role !== "admin"}
                />
              </label>
              <div className="flex items-center justify-between md:col-span-2">
                <span className="text-xs text-muted-foreground">
                  {role === "admin" ? "Changes display in the application footer." : "Administrator role required to edit organisation footer details."}
                </span>
                {role === "admin" && (
                  <Button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Business Details"}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-xs lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Demonstration Data Control</CardTitle>
            <CardDescription>
              Remove any saved illustrative DEMO DATA records from your pipeline without affecting genuine live prospect records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={handleClearDemo} disabled={clearing}>
              <Trash2 className="mr-1.5 h-4 w-4" />
              {clearing ? "Removing..." : "Remove All DEMO DATA Leads"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}