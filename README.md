# EatAZ X Engine

EatAZ X Engine turns POS insights into high-quality X (Twitter) drafts, manages approvals, schedules through the official X API, and learns from historical performance using Google Sheets as the system of record.

## Stack & Hosting
- Next.js 14 (App Router, TypeScript)
- Tailwind CSS UI
- Google Sheets for persistence & audit log
- Gemini (Google AI Studio) free tier as default LLM provider (pluggable interface)
- twitter-api-v2 for official X API access (optional)
- Vercel Hobby hosting + Vercel Cron for daily promotions

## Screenshots
| Insights | Candidates |
| --- | --- |
| ![Insights screen](./public/screens/insights.svg) | ![Candidates screen](./public/screens/candidates.svg) |

| Posts & Queue | Weekly Learning Loop |
| --- | --- |
| ![Posts screen](./public/screens/posts.svg) | ![Weekly learning dashboard](./public/screens/weekly.svg) |

## Getting Started

### 1. Clone & Install
```bash
npm install
```

### 2. Configure Environment
Copy `env.example` to `.env.local` (for local) and add the required values. Key variables:

| Variable | Description |
| -------- | ----------- |
| `NEXT_PUBLIC_APP_URL` | Base URL for the app (e.g., http://localhost:3000) |
| `GOOGLE_SHEETS_ID` | ID of the shared Google Sheet with tabs: Insights, Candidates, Posts Log, Audit, Settings |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth credentials from Google Cloud (Sheets scope) |
| `GOOGLE_OAUTH_REDIRECT_URI` | e.g., http://localhost:3000/api/auth/google/callback |
| `GEMINI_API_KEY` | API key from Google AI Studio (optional for manual mode) |
| `SECRET_ENCRYPTION_KEY` | 32-byte hex key for encrypting sensitive tokens |
| `FEATURE_FLAGS` | Comma-separated toggles (`autoposting=false,multiWorkspace=false,...`) |

Any unset value falls back to safe defaults, but auto-posting requires explicit configuration.

### 3. Google Sheets Setup
1. Create a spreadsheet with the tabs: `Insights`, `Candidates`, `Posts Log`, `Audit`, `Settings`.
2. Add header rows matching the application columns (first row is left for headers; data starts on row 2).
3. Share the sheet with the OAuth client email.
4. Generate a refresh token using the in-app Settings -> Generate OAuth Link flow, then set `GOOGLE_OAUTH_REFRESH_TOKEN` in Vercel.

### 4. LLM Provider (Gemini)
- Create a free project in [Google AI Studio](https://makersuite.google.com/app/apikey).
- Set the key as `GEMINI_API_KEY`.
- Override the provider later by adding new implementations under `lib/llm/` and updating settings (pluggable interface).

### 5. X API (optional)
- Apply for X developer access and create an app.
- Add `X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_SECRET`.
- Toggle auto-posting in Settings once you are ready (kill switch lives in Google Sheets `Settings` tab).

### 6. Local Development
```bash
npm run dev
```
Visit http://localhost:3000.

### 7. Seeding Demo Data
Populate a small demo dataset (writes to your configured Google Sheet):
```bash
npm run seed:demo
```
Prefer a manual import? Load the CSVs under `data/` directly from the Insights and Candidates screens (`data/demo-insights.csv`, `data/demo-candidates.csv`, `data/demo-posts.csv`).

### 8. Testing & Quality
```bash
npm run test      # unit & integration tests (Vitest)
npm run typecheck # TypeScript correctness
npm run lint      # ESLint
```

### 9. Cron Promotion
Add a Vercel scheduled function hitting `/api/cron/promote` daily (defaults to 15:00 local timezone, quiet hours respected). The cron handler is idempotent—running it multiple times does not duplicate posts.

## Core Workflows
- **Insights:** Capture new metrics, sync with Google Sheets, import/export CSV, trigger LLM generation.
- **Candidates:** Review drafts, adjust copy, approve, copy to clipboard, or push instructions to ChatGPT manually.
- **Posts:** Monitor queue, run manual cron, log manual posts, view analytics dashboards, and next-angle suggestions.
- **Settings:** Toggle the auto-post kill switch, adjust caps/timezone, view integration status, generate Google OAuth links.

## Weekly Learning Loop
The `/posts` area surfaces:
- Weekly engagement trends (angles, hooks, posting windows).
- Remaining daily/monthly caps and the next scheduled slot based on quiet hours.
- Suggestions for the next three high-potential hooks informed by recent performance.
- Manual logging tools to paste X URLs and metrics so Sheets stay accurate.

## Manual ChatGPT Flow
Automation of ChatGPT is intentionally disabled. Use the "Send to ChatGPT (manual)" button on Candidate cards to copy a pre-built prompt to your clipboard and open chat.openai.com in a new tab for pasting.

## Accessibility Commitments
- Every form input pairs with a visible `<label>` and helper copy.
- Filter chips and buttons expose `aria-pressed` state and remain reachable with the keyboard.
- Toast notifications announce via `aria-live="polite"`, and dark-theme colors maintain WCAG-compliant contrast.

## Security & Compliance Notes
- All automated posting uses the official X API.
- OAuth tokens (Google/X) must be stored encrypted using `SECRET_ENCRYPTION_KEY` (see `lib/utils.ts`).
- Privacy checks enforced on Insight creation (`privacyOk` required).
- Audit log entries sync to the `Audit` sheet for every create/update.
- Feature flags (`FEATURE_FLAGS`) gate public / multi-tenant features until ready.

## Future Extensions
- Multi-workspace support behind feature flag.
- Stripe integration for paid plans.
- Additional LLM providers and fine-tuned prompt controls.
- Expanded analytics (cohort reports, benchmark comparisons).

## Troubleshooting
- **Gemini errors:** Verify `GEMINI_API_KEY` and that the project has API access.
- **Sheets sync issues:** Ensure the spreadsheet ID and OAuth refresh token are correct, and that the sheet is shared with the OAuth client.
- **X API failures:** Check rate limits and credential validity. Auto-posting stops automatically if errors occur, and items fall back to scheduled/manual mode.

---
Built with a free-first footprint: no paid services required for the MVP, compliant with X and Google terms, and ready to flip to public multi-tenant mode when desired.
"# xengine" 
