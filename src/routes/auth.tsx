import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { acceptsDemoDetails, enterDemo } from "@/lib/mi/demo-session";
import miLogo from "@/assets/mi-logo.png.asset.json";
import trainingScene from "@/assets/project-training.png.asset.json";
import academyPhoto from "@/assets/academy-training.jpg.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — MI Academy Sales Intelligence" },
      { name: "description", content: "Enter MI Consulting Academy’s corporate training sales workspace for Primavera P6, PMO, Agile and Scrum." },
      { property: "og:title", content: "Sign in — MI Academy Sales Intelligence" },
      { property: "og:description", content: "MI Consulting Academy’s corporate training sales workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!REQUIRE_AUTH) return;
    void supabase.auth.getUser().then(({ data }) => { if (data.user) void nav({ to: "/dashboard", replace: true }); });
  }, [nav]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (!REQUIRE_AUTH) {
      if (!acceptsDemoDetails(login, password)) { setMsg("Enter any username and password for the demo."); return; }
      enterDemo(); setPassword(""); setLogin("");
      await nav({ to: "/dashboard", replace: true }); return;
    }
    setBusy(true);
    try {
      if (mode === "up") {
        const { error } = await supabase.auth.signUp({ email: login, password, options: { emailRedirectTo: window.location.origin + "/auth" } });
        setMsg(error ? error.message : "Check your email to confirm your staff account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: login, password });
        if (error) setMsg(error.message); else await nav({ to: "/dashboard" });
      }
    } catch { setMsg("Unable to sign in. Please try again."); }
    finally { setBusy(false); }
  }

  async function google() {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (r.error) { setMsg("Google sign-in failed. Please try again."); return; }
    if (!r.redirected) await nav({ to: "/dashboard" });
  }

  return <div className="min-h-screen bg-background">
    <section className="demo-entrance relative isolate min-h-[680px] overflow-hidden">
      <img src={trainingScene.url} alt="Professionals discussing project schedules, Primavera P6, PMO, Agile and Scrum" className="demo-background absolute inset-0 -z-20 h-full w-full object-cover" />
      <div className="demo-photo-shade absolute inset-0 -z-10" />
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-6 sm:px-8">
        <img src={miLogo.url} alt="MI Consulting Academy" className="brand-badge-3d h-10 w-auto max-w-[50%] rounded-md sm:h-12" />
        <span className="rounded-md bg-card/95 px-3 py-1.5 text-xs font-semibold text-primary">{REQUIRE_AUTH ? "Staff Access" : "Client Demo"}</span>
      </header>
      <div className="mx-auto grid max-w-7xl items-end gap-8 px-5 pb-10 pt-28 sm:px-8 lg:grid-cols-[1fr_380px] lg:gap-12 lg:pt-36">
        <div className="max-w-lg text-primary-foreground">
          <p className="mb-3 text-sm font-semibold">MI Consulting Academy</p>
          <h1 className="brand-title-3d text-3xl font-bold leading-tight sm:text-4xl">MI Academy<br />Sales Intelligence</h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed">Corporate training opportunities. Stronger conversations. Your next client.</p>
        </div>
        <div className="w-full rounded-lg border border-border bg-card/95 p-6 text-card-foreground shadow-lg">
          <div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-md bg-secondary text-primary"><LockKeyhole className="h-5 w-5" /></span><div><h2 className="text-xl font-semibold">{mode === "up" ? "Create staff account" : "Sign in"}</h2><p className="text-xs text-muted-foreground">{REQUIRE_AUTH ? "Authorised staff only" : "Demo access · no account required"}</p></div></div>
          {REQUIRE_AUTH && <Button type="button" variant="outline" className="mb-4 w-full" onClick={google}>Continue with Google</Button>}
          <form onSubmit={submit} className="space-y-4">
            <label className="grid gap-1.5 text-sm font-medium">{REQUIRE_AUTH ? "Email" : "Username or email"}<Input type={REQUIRE_AUTH ? "email" : "text"} required value={login} onChange={e => setLogin(e.target.value)} autoComplete="off" /></label>
            <label className="grid gap-1.5 text-sm font-medium">Password<Input type="password" required {...(REQUIRE_AUTH ? { minLength: 8 } : {})} value={password} onChange={e => setPassword(e.target.value)} autoComplete="off" /></label>
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : REQUIRE_AUTH ? mode === "up" ? "Create account" : "Sign in" : "Sign in to demo"}<ArrowRight className="ml-2 h-4 w-4" /></Button>
          </form>
          {!REQUIRE_AUTH && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Use any made-up username and password. Demo details are not verified or saved. Use sample prospect contact details only.</p>}
          {msg && <p role="status" className="mt-3 text-sm text-destructive">{msg}</p>}
          {REQUIRE_AUTH && <Button type="button" variant="link" className="mt-3 px-0" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>{mode === "in" ? "Register staff access" : "Already registered? Sign in"}</Button>}
        </div>
      </div>
    </section>
    <section className="mx-auto grid max-w-7xl gap-6 px-5 py-7 sm:grid-cols-[1fr_200px] sm:px-8">
      <div><p className="text-xs font-semibold uppercase text-accent">Corporate training</p><h2 className="mt-2 text-xl font-semibold">Primavera P6 · PMO · Agile · Scrum</h2><p className="mt-2 text-sm text-muted-foreground">Project planning, project controls and professional development.</p></div>
      <img src={academyPhoto.url} alt="Project management workshop photograph from MI Consulting Academy" className="h-28 w-full rounded-md object-cover" />
    </section>
    <footer className="border-t border-border px-5 py-4 text-center text-xs text-muted-foreground">MI Consulting Academy · Human-managed sales follow-up</footer>
  </div>;
}
