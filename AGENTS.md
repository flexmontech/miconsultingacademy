<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture
- **Independent MI Academy data model:** All internal sales intelligence data lives in MI-specific tables (`mi_leads`, `mi_lead_activities`, `mi_search_sessions`, `mi_settings`, `user_roles`) inside the project's independent Lovable Cloud database, protected by authenticated RLS and explicit `GRANT`s with zero `anon` access.
- **Controlled search & AI spend:** Prospect Discovery (`src/lib/mi/discovery.functions.ts`) executes Tavily live search (`TAVILY_API_KEY` server secret) only on user action (capped at 10 results, default 5) and falls back to clearly labelled `DEMO DATA` when unconfigured; AI Qualification (`src/lib/mi/qualify.functions.ts`) runs strictly on demand via `@lovable.dev/ai-gateway` with a strict JSON schema separating verified public evidence from AI conclusions.
- **Human-in-the-loop control:** Lead approval (`approveLeadForFollowup`) records approving staff email, timestamp, and an audit entry in `mi_lead_activities` without sending any automated emails, messages, or calls.
- **Duplicate prevention:** `findDuplicateLead` (`src/lib/mi/constants.ts`) matches on normalized company domain or normalized company name before insert so existing records are opened instead of overwritten.
- **Navigation & auth boundary:** All internal routes (`/`, `/discovery`, `/pipeline`, `/activity`, `/settings`) guard access via `beforeLoad` redirecting unauthenticated users to `/auth`.
