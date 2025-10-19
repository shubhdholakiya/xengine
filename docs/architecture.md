# EatAZ X Engine – Architecture Overview

## Platform Summary
- **Framework:** Next.js 14 (App Router, TypeScript)
- **Hosting:** Vercel Hobby, leveraging Edge-friendly serverless functions where possible
- **Data Source of Record:** Google Sheets (three primary tabs + audit log)
- **Queues & Cron:** Vercel Cron invoking `/api/cron/promote`
- **LLM Providers:** Pluggable interface; default Gemini (Google AI Studio free tier)
- **Auth:** Google OAuth (Sheets access) + optional X OAuth (automation). Feature flags gate public mode features.

## High-Level Flow
1. **Insights Intake** – Internal owner submits via web form or CSV import. Server action validates privacy flag, appends to Sheets, emits audit event.
2. **Sync Service** – Background sync job (`/api/sync`) reconciles Sheets ↔ local cache (Supabase-like JSON persisted in Vercel KV-compatible store) with last-writer-wins and audit log.
3. **Generation Pipeline**
   - User triggers “Generate drafts”.
   - Server action fetches the insight payload, calls LLM provider (Gemini by default) via `LLMProvider.generateCandidates`.
   - Drafts scored locally; results persisted to Sheets “Candidates” tab and surfaced in UI.
4. **Approval & Scheduling**
   - User rates/approves candidates.
   - Approved items enter queue; scheduling logic enforces quiet hours and caps.
   - Cron promotes top approved candidate; if auto-post enabled, posts via X API; otherwise marks “ready to copy”.
5. **Posting & Logging**
   - Posting status recorded in `Posts Log` sheet with metrics and X URL when applicable.
   - Daily analysis job aggregates performance and updates dashboards.

## Key Modules
- `lib/googleSheets.ts` – OAuth client, range helpers, sync delta detection, audit logging.
- `lib/models.ts` – TypeScript types for Insights, Candidates, Posts, Accounts.
- `lib/llm/` – Provider interface, Gemini implementation, scoring & penalties logic.
- `lib/scoring.ts` – Virality score calculation, character limits, penalties, tests.
- `lib/scheduler.ts` – Quiet-hour aware scheduling + cap enforcement.
- `lib/xClient.ts` – Wrapper around official X API (via `twitter-api-v2`), encrypted token storage.
- `lib/eventLog.ts` – Structured event logging (generation, sync, postings) persisted to Sheets “Audit” tab.
- `components/` – Shared UI primitives (tables, forms, charts, copy buttons).
- `app/api/` – Serverless API routes for sync, cron, oauth callbacks, CSV import/export.

## Data Sync Strategy
- **Sheets Tabs:** `Insights`, `Candidates`, `Posts Log`, `Audit`.
- **Primary Keys:** `id` columns generated UUIDv7, stored in hidden column for reconciliation.
- **Versioning:** Each row carries `updated_at` ISO timestamp; last-writer-wins uses timestamp comparison.
- **Audit Trail:** Every mutation appends a row to `Audit` with entity, action, actor, timestamp, diff summary.

## Security & Compliance
- OAuth tokens encrypted with AES-256-GCM using `SECRET_ENCRYPTION_KEY`.
- Google OAuth scope restricted to spreadsheets by ID.
- No UI automation; ChatGPT flow only opens new tab + copies prompt.
- Feature flags govern public signups, multi-tenant, autopost.
- Input validation ensures anonymisation, privacy flag enforcement, and numeric boundaries.

## Testing Strategy
- `vitest` unit tests for scoring, length enforcement, scheduler caps.
- Integration test mocking LLM provider to verify candidate structure.
- Lightweight flow test covering insight → generate → approve → schedule pipeline with mocked APIs.

## Deployment & Operations
- Environment variables configured via Vercel dashboard (`env.example` documented).
- Vercel Cron every morning 9am local time hitting `/api/cron/promote`.
- Structured logging to Vercel Log Drains + Sheets Audit tab.
- Manual kill switch toggles `AUTOPOSTING_ENABLED` feature flag.
- Setup checklist in README ensures Google Sheet sharing, OAuth credentials, cron, optional seed script.
