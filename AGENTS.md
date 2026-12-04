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
- `store.ts` holds one AppState in two modes: the Chicago demo in browser localStorage, or a signed-in live workspace stored as one JSON state row per workspace in the backend (workspaces.ts); isolation is enforced by membership RLS, and demo data never enters live workspaces.
- Sample websites are one reusable template (sampleSite.ts + /sample/$id), created only on request per prospect, always labeled as demonstration content and blocked from fabricated claims.
- Industries are configuration records (presets + custom), never per-industry pages.
- Never modify or use the data/database of the reference project "Web Sales Connect"; read-only reference only.
- Phase 2 extends the existing browser store with optional campaign and draft collections, normalizing old records on load to preserve Phase 1 data; pure CSV, qualification, and template logic lives in phase2.ts for testability and future migration.
- CSV parsing uses Papa Parse, with reviewed column mappings, explicit authorization for B2C imports, and duplicate-email detection; live business search uses the connected Google Maps provider; no remote website audit is connected.
- Navigation follows four business workflow tabs: Lead Finder, Prospects, Outreach & Pipeline, Settings. Lead Finder combines catalog targeting, audience selection, live search and campaign/CSV sourcing; client profile and workspace access belong in Settings to avoid duplicate tools. Legacy audiences/industries/showcase/internal URLs redirect without deleting stored data; existing sample links remain readable, but sample creation is retired.
- AI Business Matchmaker: `recommendMatch` server fn (src/lib/legeseb/matchmaker.functions.ts) calls the AI Gateway SDK with a strict JSON schema; `cleanMatch` (matchmaker.ts) constrains output to real themes and caps lists, so the UI never shows unsupported options.
- `.env` holds only publishable client keys and stays tracked; removing it breaks the app's backend connection.
- Real lead search: `searchLeads` (leadSearch.functions.ts) calls Google Maps Places Text Search via the connector gateway, requires sign-in and caps 20 results, so the paid API is never an open public proxy; results become "Connected provider" prospects only when the user saves them.
- Prospect progress uses the workspace's ordered stages and existing `moveProspect` store updates; colors cycle by stage position through semantic CSS tokens so renamed/custom stages stay supported without implying automated outreach or reply tracking.
