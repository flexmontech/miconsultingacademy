# MI Academy Sales Intelligence

**Business:** MI Consulting Academy ([miconsulting-academy.com](https://www.miconsulting-academy.com))  
**Application type:** Internal Corporate Sales Intelligence & Lead Qualification Web Application

## Mission & Business Objective

MI Academy Sales Intelligence is an internal business development platform built for MI Consulting Academy's sales team. It helps staff identify UK and US organisations that may benefit from corporate training (including Primavera P6, PMO Training and Development, Project Management, Business Analysis, and Agile and Scrum), assess public demand signals, qualify opportunities, and manage prospects through a structured pipeline under human-managed follow-up controls.

## Main Features

- **Dashboard:** Displays real-time summary metrics calculated from database records (total prospects, New, Under Review, Qualified, Shortlisted, Contacted, Follow-ups Required, and Converted), priority prospects, recently saved leads, and recent activity.
- **Prospect Discovery:** Search UK, US, or both markets across 8 target industries and 7 MI training programmes (default 5 results, maximum 10). Supports live public web search via the Tavily Search API and a clearly labelled Demonstration Mode.
- **On-Demand AI Qualification:** Generates structured prospect assessments on user request, clearly distinguishing verified public evidence from AI-generated recommendations and listing items requiring human verification.
- **Lead Pipeline:** Searchable and filterable table and Kanban views across 8 sales statuses with duplicate prevention (matched by company domain or name), internal notes, and full activity history.
- **Human-in-the-Loop Sales Approval:** Explicit *Approve for Sales Follow-up* control that records the approving staff member and date in the audit log. No automated emails, messages, or calls are ever sent.
- **Settings:** Displays staff account and role status, Tavily API configuration status, administrator-editable MI UK and MI US footer details, and demo record cleanup controls.

## Technology Stack

- **Frontend:** React 19, TypeScript, TanStack Start / TanStack Router, Tailwind CSS v4, Radix UI / shadcn components
- **Backend & Database:** Independent Lovable Cloud PostgreSQL database with Row-Level Security (RLS) and TanStack Start server functions
- **Live Search:** Tavily Search API (`https://api.tavily.com/search`) invoked exclusively server-side
- **AI Qualification:** Server-side structured generation via Lovable AI Gateway
- **Testing:** Vitest

## Database Overview

- `public.mi_leads` — Corporate prospect records, source evidence, clickable URLs, structured AI qualification summary, sales status, human approval fields, and `is_demo` flag.
- `public.mi_lead_activities` — Audit history for internal notes, status transitions, AI assessments, and human follow-up approvals.
- `public.mi_search_sessions` — Basic log of discovery queries, mode (`live` or `demo`), and result counts.
- `public.mi_settings` — Administrator-managed MI UK and MI US business details displayed in the footer.
- `public.user_roles` — Role assignments (`admin`, `sales_user`) enforced via a security-definer `has_role` helper and RLS policies.

## Search API & Server-Side Secret Configuration

Live public web search uses the Tavily Search API through a server-side function (`src/lib/mi/discovery.functions.ts`).

- Set the `TAVILY_API_KEY` secret in **Project Settings → Secrets**.
- API keys are never exposed in frontend code, network responses, or client logs.
- API usage is governed by user-initiated searches (capped at 10 results) and on-demand AI qualification. Tavily usage is billed under the account that owns the configured key.

## Authentication & Access Control

- All internal routes (`/`, `/discovery`, `/pipeline`, `/activity`, `/settings`) require authentication via `/auth`.
- Public (`anon`) database access is disabled across all MI tables.
- Administrators (`admin` role in `user_roles`) can manage organisation footer settings; Sales Users (`sales_user` role) and authenticated staff can discover prospects, run assessments, manage leads, and record notes/approvals.

## Demonstration Mode

When `TAVILY_API_KEY` is not yet configured (or when Demo Mode is toggled on), Prospect Discovery operates in **DEMONSTRATION MODE** using clearly labelled `DEMO DATA` illustrative accounts (Bechtel, AECOM, Turner & Townsend, AtkinsRéalis, Jacobs, Balfour Beatty). Demo records are visually marked as illustrative, require human verification before sales use, and can be deleted cleanly from Pipeline or Settings without affecting live records.

## Known Limitations & Testing Status

- **Tavily Live Search:** Requires `TAVILY_API_KEY` to be configured in Project Settings → Secrets before live web queries run.
- **Staff Role Assignment:** Initial administrator role assignment is managed in the database `user_roles` table.
- **Testing:** Domain rules, market/industry/programme/status definitions, duplicate detection, and demo-data labelling are covered by unit tests (`src/test/mi-domain.test.ts`).

## Operating Instructions

1. Sign in via `/auth` using an MI staff account.
2. Configure `TAVILY_API_KEY` in Project Settings → Secrets to activate Live Search.
3. Use **Prospect Discovery** to search UK/US corporate targets, run on-demand **Assess Opportunity** checks, and save or shortlist prospects.
4. Review and manage leads in **Lead Pipeline**, add internal verification notes, and record **Approve for Sales Follow-up** prior to manual human outreach.
