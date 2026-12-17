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
- **On-demand MI Academy assistant:** The site-wide bottom-right chatbot (`src/components/mi/MiChatbot.tsx`) sends the complete current conversation to `askMiAssistant` only after a user submits a question; it is customer-facing and focused on courses and sales enquiries, without staff-workflow guidance, tools, private lead access, automatic searches, record changes, or outreach.
- **Evidence presentation:** Use the shared PublicEvidence view for discovery and saved leads, limiting displayed excerpts to two short bullets and consistent source/date fields while preserving full stored evidence for qualification.
- **Independent MI Academy data model:** All internal sales intelligence data lives in MI-specific tables (`mi_leads`, `mi_lead_activities`, `mi_search_sessions`, `mi_settings`, `user_roles`) inside the project's independent Lovable Cloud database, protected by RLS and explicit grants; temporary `demo_open_*` policies permit demo access and must be removed before real client contact data is used.
- **Controlled search & AI spend:** Prospect Discovery (`src/lib/mi/discovery.functions.ts`) executes one capped Tavily and/or SerpApi Google search per user action using server secrets, splits the requested result limit between configured providers, and deduplicates consolidated results before display (maximum 10, default 5). It falls back to clearly labelled `DEMO DATA` when neither provider is configured; AI Qualification (`src/lib/mi/qualify.functions.ts`) runs strictly on demand via `@lovable.dev/ai-gateway` with a strict JSON schema separating verified public evidence from AI conclusions.
- **Human-in-the-loop control:** Lead approval (`approveLeadForFollowup`) records approving staff email, timestamp, and an audit entry in `mi_lead_activities` without sending any automated emails, messages, or calls.
- **Duplicate prevention:** `findDuplicateLead` (`src/lib/mi/constants.ts`) matches on normalized company domain or normalized company name before insert so existing records are opened instead of overwritten.
- **Navigation & demo entry:** `/` opens `/auth`; internal pages use a session-only demo-entry flag while `REQUIRE_AUTH` is false, and real authentication when true. The flag is presentation only, not security; never store submitted demo passwords or treat them as authenticated identities.
- **Sales workspace:** Contact details, manual email drafts and follow-up timestamps persist on leads; reminders derive from open leads. Approved drafts can be sent directly via the connected Gmail gateway (`src/lib/mi/email.functions.ts`) in executive HTML format—which automatically logs activity and advances open leads to Contacted—or copied to clipboard without sending.
- **Scheduled prospect digest:** The Monday/Thursday digest (`src/lib/mi/digest.server.ts`, cron route `/api/public/jobs/lead-digest`, Settings "Send digest now") is separate from Discovery and the pipeline: it reads free public award registers, excludes organisations in `mi_leads` or `mi_digest_prospects`, takes contact details only from each organisation's own verified website (AI may suggest a domain, never contacts), and emails the sales manager only — it never saves leads or contacts prospects. Managed callbacks validate cron authentication; manual actions require real staff sign-in. Retain scheduled work with the hosting request waitUntil when available; the scheduler may time out waiting before the run finishes. Atomically claim one run and reserve prospects before sending to prevent overlapping searches or replay of uncertain sends. Why: the client asked for an independent, zero-subscription task with no duplicates and no invented contact data.
