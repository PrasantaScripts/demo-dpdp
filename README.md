# DPDP Service Desk — demo prototype

This is a copy of the real frontend (`web/`) with its API swapped for an in-browser mock. It looks the same as the app, screen for screen. It needs no backend, no database and no login server, and it builds to **one self-contained file**, `dist/index.html`. You can open that file by double-clicking it, or host it on any static host.

Everything in it is made up. The company is an invented online retailer, **Bazaarika**, with three applications: Store, Rewards and Seller Hub.

## Quick start

```bash
npm install          # Node 20 or newer
npm run build        # writes dist/index.html
```

Open `dist/index.html` in a browser. The sign-in form is already filled in; press **Sign in**.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the demo with hot reload at http://localhost:5173 |
| `npm run build` | Builds the single file `dist/index.html` |
| `npm run test:demo` | Checks the demo data: links, totals and the five stories |
| `npm run smoke` | Opens every screen of the built file in Chromium. Run `npm run build` first |
| `npm test` | The real app's own component tests, plus the demo data checks. One of them, `tests/SdkGuideTab.test.jsx` › T-GUIDE-18, reads SDK files at a monorepo path (`../sdk/js-sdk`) and fails in this standalone copy; it does not test the demo |

## Change the company name

1. Edit `src/demo/config.js`:
   - `COMPANY.shortName` is shown in the sidebar, the application names and the greeting.
   - `COMPANY.legalName` is used in the notices, DSAR replies and the breach letter, including the Hindi and Bengali texts.
   - `COMPANY.slug`.
   - `COMPANY.grievanceEmail`. Keep a non-`example.com` domain here, because the app's notice checks treat `@example.com` as an unfilled template. The default uses the reserved `.example` domain.
2. Change the demo user in two places: `DEMO_LOGIN` in `src/demo/config.js` (what the login form shows) and `DEMO_USER` in `src/demo/data/company.js` (who is signed in).
3. The grievance officer's name is set in `src/demo/data/company.js` (`ORGANIZATION.grievance_contact.name`). It is also written out in Devanagari and Bengali script in `data/notices.js`, `data/requests.js`, `data/templates.js` and `writer.js`. Search for `अपर्णा` and `অপর্ণা`.
4. Rebuild with `npm run build`.

## Change the data

All the data is in `src/demo/data/`, one file per subject. Each file starts with a comment that explains its fields.

| File | What is in it |
|---|---|
| `company.js` | The organization, the 3 applications and the users |
| `purposes.js` | Why each application collects data. Notices, screens and the vault point at these keys |
| `ropa.js` | The processing activities (RoPA register) and the vendors each one sends data to |
| `vendors.js` | Vendors and their contract status and checklist |
| `findings.js` | What the latest scan found: each one is a Monitor violation and a Root cause incident, with its lineage trace and fix |
| `analysis.js` | The check register, the DPIA, and the run history behind "things are improving" |
| `notices.js` | Privacy notices in English, Hindi and Bengali |
| `consentScreens.js` | Consent screens, with their Hindi and Bengali texts. Each entry makes a pair: the banner and its preference centre |
| `policies.js` | Privacy policy, terms, cookie policy and uses without consent, per application. The texts are written by `src/demo/policyWriter.js` |
| `consentRecords.js` | The people in the consent vault and every decision they made |
| `requests.js` | DSAR requests and their draft replies |
| `settings.js` | Roles, API keys, webhooks, the audit log, retention and AI usage records |
| `templates.js` | The breach letter (English, Hindi, Bengali) and the app's standard page wording |

**Rules that keep the demo believable:**

- **Dates are "days from today".** For example, `received: 94` means 94 days ago. Dates are worked out when the page loads, so the demo always looks current. Do not write calendar dates.
- **Never type a total.** Every count, score, percentage and badge is calculated from the records, in `src/demo/pages/`. Add or remove a record and the numbers follow.
- **Keep ids consistent.** A vendor code, activity id or purpose key must exist wherever it is used. Run `npm run test:demo` after a change: it fails on any broken link.
- **Use PII codes from the catalogue** in `src/fixtures/pii.js`.
- **Quote clauses only as they appear** in the app's clause library, `src/fixtures/clauses.js`.
- **Hindi and Bengali.** "Translate" in the demo has no translation service. It looks up the hand-written Hindi and Bengali of the prepared texts (`src/demo/writer.js`). Any text without one is reported as not translated, with a message that says so.

## How it works

- **The mock is in one place.** `src/api/client.js` gives the app's single axios instance a custom adapter (`src/demo/api/adapter.js`). Every call is answered in the browser by a handler in `src/demo/api/handlers/`, after 200–400 ms so loading states look natural.
- **Changes stay in memory.** Handlers change the records in `src/demo/db.js`, so a change made during the demo shows on every screen. Reloading the page starts again from the data files.
- **Unmocked calls are logged.** A call with no handler logs `[demo] No mock for METHOD /path` in the browser console.
- **Sign-in.** The login form is filled in, and **Sign in** always enters the app. Nothing typed is stored or sent. A "signed in" flag in this tab's sessionStorage keeps you signed in when you refresh; **Sign out** clears it.
- **Routes are hash routes**, such as `#/monitor`, so refreshing a page on a static host never gives a 404.

Files changed compared with `web/`:

| Path | Change |
|---|---|
| `src/api/client.js` | Mock adapter |
| `src/app/router.jsx` | Hash router |
| `src/features/auth/LoginPage.jsx` | Login filled in |
| `src/components/layout/Sidebar.jsx` | One "Demo · sample data" line |
| `src/features/notices/policies/DocumentCard.jsx` | "View published text" opens a dialog, because there is no server for the public page |
| `src/features/notices/noticeGaps.js`, `noticeRows.js` | A use without consent is not listed as missing a notice |
| `src/features/rca/RcaPage.jsx`, `IncidentLineageTab.jsx` | No "Detections per day" chart; "Open larger" above the graph |
| `src/features/dsar/RequestTabs.jsx` | "What they asked for" on each request |
| `index.html` | robots `noindex` |
| `vite.config.js` | Single file, no source maps |
| `package.json` | Exact versions, the single-file plugin, Playwright |

New: `src/demo/` (the data and the mock), `vendor/consent-sdk` and `vendor/shared` (copies of the monorepo's consent SDK, which the preview uses), `tests/demo/`, `smoke/`.

## Host it

`dist/index.html` is the whole site. Upload that one file to any static host, such as an S3 bucket, Netlify, GitHub Pages or an intranet web server. It needs no rewrites, no headers and no server code. It makes no network requests, and it carries `<meta name="robots" content="noindex">`.

## Known differences from the real app

These are app behaviour, not changes:

- **Some figures show "Not measured yet".** The DSAR tiles on Monitor and the opt-in and drop-off tiles say "Not measured yet", because the real app hard-codes that for those figures.
- **The voice request player is disabled.** The real app shows "Playback not available yet" for every voice request.
- **The sidebar badges lag.** They refresh every 30 seconds, so after an action the badge can take up to 30 seconds to change.

These are demo differences:

- **"Excel" export gives a CSV.** The export dialog's "Excel (.xlsx)" option downloads a CSV file, which opens in Excel. The PDF option gives a simple one-page PDF.
- **"Listen" plays a chime.** It plays a short generated tone, not a voice reading.
