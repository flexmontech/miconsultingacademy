import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, Search, KanbanSquare, ClipboardList, Settings, LogOut, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { REQUIRE_AUTH } from "@/lib/mi/constants";
import { fetchCurrentUserRole, fetchSettings, type MiSettingsRow } from "@/lib/mi/leads";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import miLogo from "@/assets/mi-logo.png.asset.json";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/discovery", label: "Prospect Discovery", icon: Search },
  { to: "/pipeline", label: "Lead Pipeline", icon: KanbanSquare },
  { to: "/activity", label: "Activity / Notes", icon: ClipboardList },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const nav = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const isAuthPage = path === "/auth";

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<"admin" | "sales_user">("sales_user");
  const [settings, setSettings] = useState<MiSettingsRow | null>(null);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;
      setUserEmail(data.user?.email ?? null);
      if (data.user) {
        const [r, s] = await Promise.all([
          fetchCurrentUserRole().catch(() => "sales_user" as const),
          fetchSettings().catch(() => null),
        ]);
        if (!active) return;
        setRole(r);
        setSettings(s);
      } else {
        const s = await fetchSettings().catch(() => null);
        if (!active) return;
        setSettings(s);
      }
    }
    void loadSession();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
      if (session?.user) {
        void loadSession();
      } else {
        void fetchSettings().then((s) => { if (active) setSettings(s); }).catch(() => {});
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    await nav({ to: "/auth" });
  }

  if (isAuthPage) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-sidebar-border bg-sidebar px-6 py-4 text-sidebar-foreground">
          <div className="mx-auto flex max-w-7xl items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src={miLogo.url}
                alt="MI Consulting Academy"
                className="brand-badge-3d h-9 w-auto shrink-0 rounded-lg sm:h-10"
              />
              <div>
                <p className="brand-title-3d text-base font-extrabold leading-tight tracking-wide text-sidebar-foreground sm:text-lg">MI Academy Sales Intelligence</p>
                <p className="text-[11px] text-sidebar-foreground/75">MI Consulting Academy · Internal B2B Platform</p>
              </div>
            </div>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-12">{children}</main>
        <footer className="border-t border-border bg-card px-6 py-4 text-center text-xs text-muted-foreground">
          MI Academy Sales Intelligence · Internal Corporate Business Development Tool · Human-managed outreach only
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <img
              src={miLogo.url}
              alt="MI Consulting Academy"
              className="brand-badge-3d h-9 w-auto shrink-0 rounded-lg sm:h-10"
            />
            <div className="min-w-0">
              <p className="brand-title-3d truncate text-base font-extrabold leading-tight tracking-wide text-sidebar-foreground sm:text-lg">MI Academy Sales Intelligence</p>
              <p className="hidden truncate text-[11px] text-sidebar-foreground/75 sm:block">MI Consulting Academy</p>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: to === "/" }}
                activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-2 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {userEmail && (
              <div className="hidden items-center gap-2 md:flex">
                <Badge variant="outline" className="whitespace-nowrap border-sidebar-foreground/30 text-[11px] font-normal text-sidebar-foreground">
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  {role === "admin" ? "Admin" : "Sales User"}
                </Badge>
                <span className="max-w-[11rem] truncate text-xs text-sidebar-foreground/80">{userEmail}</span>
              </div>
            )}
            {userEmail ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            ) : REQUIRE_AUTH ? (
              <Button asChild size="sm" variant="secondary">
                <Link to="/auth">Sign in</Link>
              </Button>
            ) : (
              <Badge variant="outline" className="whitespace-nowrap border-sidebar-foreground/30 text-[11px] font-normal text-sidebar-foreground">
                Demo Access
              </Badge>
            )}
          </div>
        </div>

        <nav aria-label="Mobile navigation" className="flex gap-1 overflow-x-auto border-t border-sidebar-border/60 px-3 py-2 lg:hidden">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              activeProps={{ className: "bg-sidebar-accent text-sidebar-accent-foreground font-medium" }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-sidebar-foreground/85 hover:bg-sidebar-accent/70"
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6">{children}</main>

      <footer className="border-t border-border bg-card px-4 py-4 text-xs text-muted-foreground md:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <img src={miLogo.url} alt="MI Consulting Academy" className="h-7 w-auto shrink-0 rounded-md" />
            <span>
              <span className="font-medium text-foreground">MI Academy Sales Intelligence</span> · Internal tool for MI Consulting Academy (
              <a href="https://www.miconsulting-academy.com" target="_blank" rel="noreferrer" className="underline hover:text-foreground">
                miconsulting-academy.com
              </a>
              )
            </span>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>MI UK: {settings?.uk_business_details?.trim() || "Details configurable in Settings"}</span>
            <span>MI US: {settings?.us_business_details?.trim() || "Details configurable in Settings"}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}