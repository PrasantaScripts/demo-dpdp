# Screens, calls and response shapes

The inventory behind the demo. It was worked out from the frontend code (`web/src`) and the server's routes, controllers and `/ui/*` projections. It lists every route, tab, detail panel and dialog, the API calls each one makes, and the response shape it expects. The mock that answers each call is named in brackets, under `src/demo/`.

## The app at a glance

| Item | What it is |
|---|---|
| Framework | React 18 + Vite 5, plain JavaScript (JSX), no TypeScript |
| Router | React Router 6. The real app uses `createBrowserRouter`; the demo uses `createHashRouter` (`src/app/router.jsx`) |
| API client | One axios instance, `apiClient` in `src/api/client.js`, base `/api/v1`. Every API module goes through it. The demo gives it an in-browser adapter (`src/demo/api/adapter.js`) |
| Auth | JWT access token in Redux memory, with refresh through `POST /auth/refresh`. `RequireAuth` restores the session on reload |
| State | Redux Toolkit with two slices: `auth` (user, organization) and `session` (selected application, application list) |
| Page data | `useUiData(page)` calls `GET /ui/<page>` and keeps one cached copy per user, application and page. The request interceptor adds `?application_id=` to most paths |
| Styles | Tailwind 3 with OKLCH design tokens (`src/styles/tokens.css`) and shadcn/ui primitives (Radix) |
| Fonts | IBM Plex Sans, Plex Mono, Plex Sans Devanagari and Noto Sans Bengali, self-hosted through `@fontsource`. No font CDN |
| Icons | lucide-react |
| Charts and graphs | Lineage graph: `@xyflow/react`. Bars and tiles: plain DOM |
| Sockets | None. The sidebar counts poll `GET /ui/shell` every 30 s |
| Tracking or analytics | None found |
| Outside the folder | `@dpdp/consent-sdk` (monorepo `sdk/js-sdk/src`), used for the consent preview and its colour maths. It is copied to `vendor/consent-sdk`, with `sdk/shared/languages.json` copied to `vendor/shared` |

### Common response rules

- A successful response is `{ data, meta? }`, and an error is `{ error: { code, message, details? } }`.
- Every helper unwraps `r.data.data`, with three exceptions:
  - `listApplications`, `listNotices` and `listDsars` return the envelope `r.data`.
  - `noticeAudio`, `downloadIncidentAttachment` and `exportViolations` return blobs.
- These paths are not scoped by application: `/applications`, `/organization`, `/users`, `/auth`, `/setup`, `/webhook-*`, `/audit` and `/api-keys`.

## Shell (every signed-in page)

| Part | Calls | Shape read |
|---|---|---|
| `SetupGate` | `GET /setup/status` | `{ registered }` (`api/handlers/accountHandlers.js`) |
| `RequireAuth` / restore | `POST /auth/refresh`, `GET /auth/me` | `{ access_token, refresh_token }`; `{ user: { id, email, name, status, must_change_password, roles[{role, application_id, custom_role_id?, custom_role_name?}], extra_permissions[], permissions[] }, organization: { id, name, slug, fiduciary_name, status } }` |
| Sidebar: application switcher | `GET /applications?limit=100` (envelope) | `[{ id, name, key, external_ref, description, status, branding{accent, logo_url, font} }]` |
| Sidebar: badges and the "Lineage graph · synced" chip | `GET /ui/shell` (polled every 30 s) | `{ counts{dsar, screens, notices, vendors, rca}, graph{graph_nodes, graph_edges, scanned_on, run_id, run_status} }` (`pages/otherPages.js buildShell`) |
| Header | (none) | Page title and crumb, "About this page" sheet, search (⌘K), theme menu, user menu (My profile, Settings, Theme, Keyboard shortcuts, Sign out → `POST /auth/logout`) |
| Command palette (⌘K) | `GET /ui/{monitor,rca,dsar,vendors,ropa,clauses,notices}` when they are not cached yet | The records of each page |
| Help menu | (none) | Getting started, Guide for this page, Keyboard shortcuts, What's new, Glossary, Contact, About dialog |
| Welcome moment and first-run tour | (none) | Shown once after a sign-in through the form |

## Login — `#/login`

- **Calls:** `POST /auth/login` → `{ access_token, refresh_token, user }`, then `GET /auth/me`.
- **Content:** a static story panel; the help, footer and support link are static.
- **Demo:** the form is filled in with the demo user. The sign-in always enters the app, and nothing typed is stored or sent.

## Monitor — `#/monitor`

**Calls**
- `GET /ui/monitor` (`pages/monitorPage.js`):
  `{ kpis[{key, label, value, unit, sub}], violations[], dpia[], notices{published, without_notice, checks, gaps}, vendors{active, in_progress, expiring, missing, line}, graph_validation{total, pass, review, fail, legend[{label, color}]}, breach_templates{en|hi|bn:{title, body}}, dsar_perf, vault }`
- `GET /consent/summary`, for the vault card and the "Active consents" and "Withdrawals" figures:
  `{ purposes[{purpose_key, title, count, withdrawn, pii_types, retention_text}], pii_cloud[{pii_type, category, count, withdrawn}], applications[], total_consents }`

**Each violation** is `{ id, ref, severity, app, title, clause, activity, detected_on, finding, pii[], trace[{name, kind, hit?, broken?, caption?}], lineages[{id, sinks[], trace[]}], code_paths[] }`.

**What the page shows**
- A greeting with links: high-severity violations, vendors without a contract, activities without a notice.
- Headline tiles: compliance score, open violations, DSARs (fixed as "Not measured yet" in the code), opt-in rate ("Not measured yet").
- A strip: DPIA coverage, active consents, withdrawals, screen drop-off.
- Panels: Needs attention, DPIA, Consent notices, Breach notice template (en / हिन्दी / বাংলা, Copy), DSAR SLA (fixed as "Not measured yet"), Vendors & contracts, Consent record vault, Graph validation.

**Detail panels and drill-downs**
- **Violation sheet** (a row, or `?sel=<violation id>`) with a lineage graph and "Open root-cause analysis" → `#/rca?q=<violation ref>`.
- **Vault drill-downs:**
  - `GET /consent/principals/search?q=`
  - `GET /consent/purposes/:key/principals` → `{ purpose_key, title, active, withdrawn, retention_text, principals[] }`
  - `GET /consent/pii/:code/principals` → `{ pii_type, consents, purposes, withdrawn, principals[] }`
  - `GET /consent/principals/:id/history` → `[{ decision, purpose_key, items, channel, language, occurred_at, screen_id, screen_version }]`

## DSAR desk — `#/dsar`

**Calls**
- `GET /ui/dsar` (`pages/otherPages.js buildDsarPage`):
  `{ workflow_hint, window, steps[5], counts, requests[] }`
- Each request is `{ id, record_id, allowed_transitions[], name, type, app, channel, received, status, due, tags[], lang, bucket, audio{title, lang, length, note}|null, step, transcription_label, transcription, message, message_en, note, located[{activity, stores, pii[], shared}], located_note, draft }`.

**Views and table**
- Views: Open, Overdue, Responded, All.
- Search, filters, "Due this week", columns, saved views, density.

**Detail panel** (a row, or `?sel=<code>`)
- **Request** tab: what the person asked for (with an English version for other languages), step rail, audio player (the app's own player is always disabled: "Playback not available yet"), transcription, note.
- **Data located** tab.
- **Response** tab: the draft and "Copy draft".

**Actions**
- Start work: `POST /dsars/:id/transition {to}`.
- Send & mark responded: `POST /dsars/:id/respond {response_text}`.
- Reject (needs a reason): `POST /dsars/:id/transition`.
- Bulk Start work and Reject: `POST /dsars/bulk/transition` → `{ results[{id, ok, record|error}], succeeded, failed }`.

**Dialogs**
- **Log new request** sheet: `GET /purposes`, then `POST /dsars` → `{ code, … }`.

## Consent manager — `#/consent` and `#/screens`

**Calls**
- `GET /ui/consent` → `{ crumb, intro, brand_accents[] }` (the rest is not read).
- `GET /purposes`, `GET /notices` (envelope), `GET /organization` (`grievance_contact`), `GET /consent-screens`.

**Screen object**: `{ id, display_id, application_id, name[{en},{hi}…], widget_type, group_id, branding{accent_hex, logo_url, launcher{show, position}}, design, languages{code:bool}, purpose_blocks{lang:[{purpose_key, title, activity, items, retention_text, notice_id, notice_version, default_on}]}, translations{lang:{status, …}}, status, approval{…}, version, versions[last], has_unpublished_changes, updated_on, item_count }` (`api/handlers/consentHandlers.js`).

**List view**
- Screens table, row actions (Open, Duplicate, Archive), and the "New consent screen" menu (starting points, Duplicate, Blank).
- First-run checklist and the archive dialog.

**Designer** (`?screen=<id>&step=…`)
- Every screen is a pair joined by `group_id`: a consent banner and its preference centre. An edit or approval of one applies to both.
- Steps: Purposes & data, Notice & languages, Branding (accent, logo, launcher, the documents linked), Review & publish. The name is edited in the header.
- The preview also reads `GET /policies` for "More information" and "Uses without consent".
- Live SDK preview with states, languages, device, theme, and "Open large preview".
- The action bar:
  - Save draft: `POST` / `PATCH /consent-screens`.
  - Translate: `POST …/translate {languages}` → screen + `translated[]`, `failures[]`.
  - Request approval, Approve, Publish, Approve & publish.

**`#/screens`** (hidden route)
- The table of all screens and their detail with lint: `GET /consent-screens/:id/lint` → `{ results[{id, level, ref, label, pass, why}] }`.
- **New screen** dialog, plus Publish and Archive.

## Notice design — `#/notices`

**Calls**
- `GET /ui/notices` (`pages/otherPages.js buildNoticesPage`):
  `{ crumb, intro, as_of, needs_design[{key, consent_key, ropa, pii, items, retention, covers{purpose, datastores, recipients}, lacks[], about}], needs_rework[] }`
- `GET /notices` (envelope), `GET /purposes`, `GET /organization`.

**Notice object**: `{ id, code, purpose_key, title, body_by_language{}, status, version, versions[last], translation_languages[], translations{}, approval{…}, has_unpublished_changes, listen_languages[], legacy_notified, covers_consent_refs[], generated{original{title, body_by_language}}|null, source_change }` (`api/handlers/noticeHandlers.js`).

**Worklist**
- Views: All, Needs a notice, Draft, Pending approval, Approved, Published.
- Search, filters and grouping.

**Detail panel**
- A gap shows what the notice must cover and what it lacks, with "Create notice for this purpose".
- A notice shows its summary, the step tracker, the checks (the app's own `lib/noticeLint.js`), the recommended rework and the next action.

**Preview sheet**
- Language tabs and Copy.
- **Listen**: `GET /notices/:id/audio/:lang` (a WAV blob; the demo plays a generated chime).
- **Edit body** opens the editor sheet:
  - Translate: `POST /notices/:id/translate`.
  - Save draft: `PATCH`.
  - Request approval.
  - **Restore original**: `POST /notices/:id/restore-original`.

**Approval and publishing**: `POST …/request-approval`, `…/approve`, `…/publish`, `…/approve-and-publish`.

**Dialogs**
- **New notice**: `GET /ai/status`, `POST /purposes`, `POST /notices`, and "Generate with AI" `POST /ai/notice-body` → `{ body, failing_checks[], attempts, model, cost }`.
- **Generate notices (n)**: a language chooser, then `POST /notices/generate` → `{ notice, failing_checks, translation_failures, cost }`.

## Policies & legal — `#/notices/policies`

The second tab of Notice design. One set of documents per application (`api/handlers/policyHandlers.js`, `pages/policies.js`).

- `GET /policies` → four documents, `kind` = privacy | terms | cookies | legitimate_uses: `{ kind, enabled, source, url, title_by_language, body_by_language, languages[], cookie_rows[], generated, blanks[], version, has_unpublished_changes, published, public_url, uses_now[]? }`.
- `PUT /policies/:kind`, `POST /policies/:kind/generate`, `…/translate`, `…/restore-original`, `…/publish`.
- "Generate a draft with AI" uses prepared text (`policyWriter.js`). Translate knows Hindi and Bengali for that text only, and says so for anything else.
- "View published text" opens a dialog; the real app opens a public page on its server.
- Uses without consent: `PATCH /purposes/:id` and `POST /purposes` with `lawful_basis`, `legitimate_use_clause`, `legitimate_use_note`. A purpose a screen asks for is refused (409).

## Consent vault — `#/vault`

- Reads `GET /consent/summary`, `/consent/purposes/:key/principals`, `/consent/pii/:code/principals` (`limit`, `offset`), `/consent/principals/search`, `…/:id/history`, and `…/:id/receipt` (text; marked as an unsigned demo receipt).
- "Record a decision": `POST /consent/admin-event {principal_id, purpose_key, decision, note}`.

## Vendor desk — `#/vendors`

**Calls**
- `GET /ui/vendors` (`pages/vendorsPage.js`): `{ crumb, intro, has_analysis_run, counts{attention, missing, in_progress, expiring, active, all}, vendors[] }`.
- Each vendor is `{ id, record_id, source, analysis_ref, name, category, app, country, cross_border, status('missing'|'in progress'|'expiring'|'active'), dates, bucket[], owner, headline, warning, pii[], via, checklist[{ok, text, ref}], violation_refs[] }`.

**Views and table**: Needs attention, Missing, In progress, Expiring, Active, All; plus the table and its filters.

**Detail panel** (`?sel=VND-…`)
- Contract details, linked violations (links to `#/rca?q=<ref>`), PII received, the activities that send it data, and the contract checklist.

**Actions**
- **Generate DPA draft**: a confirm dialog, then the app's own toast.
- **Mark contract active**: `POST /vendors/:id/activate`. The mock refuses when clauses are missing, as the server does, and lists them in the toast.

**Dialogs**
- **Add vendor** sheet: `POST /vendors` → `{ code, … }`.

## RoPA register — `#/ropa`

**Calls**
- `GET /ui/ropa` (`pages/otherPages.js buildRopaPage`): `{ crumb, records[] }`.
- Each record is `{ id, activity, stores, pii[], transfers, notice, legal_basis, app, children, children_flags[], purpose, registered, source, clauses[], recipients }`.

**Detail panel** (`?sel=ROPA-…`)
- Purpose, the record, PII categories, the DPDP clauses engaged (links to Clause ↔ Control), recipients and transfers.

## Clause ↔ Control — `#/clauses`

**Calls**
- `GET /ui/clauses` (`pages/otherPages.js buildClausesPage`): `{ clauses{crumb, chapters[{key, title, mapped, pct, rows[{clause, req, desc, ob, penalty, controls[]}]}]}, controls{id:{name, type, desc, evidence}} }`.
- **Source:** built from the app's own clause library, `src/fixtures/clauses.js`, unchanged. The mapped counts are calculated.

**Page**
- Search (`?q=`), obligation and mapping filters, and Jump to chapter.

**Detail panel**
- The **Clause sheet**: the requirement and the mapped control cards.

## Root cause — `#/rca`

**Calls**
- `GET /ui/rca` (`pages/otherPages.js buildRcaPage`): `{ crumb, incidents[] }`.
- Each incident is `{ id, ref, application_id, triage{status, note, updated_at, updated_by_name}, violation_ref, title, severity, kind, app, status_line, detected, clauses[], principals, pii[], trace[], lineages[], code_paths[], analysis[{k, v, root?}], plan[{action, control, owner, status}] }`.

**Page**
- Facets (Show filters), group by clause / application / issue type, search and filters.

**Detail panel**
- **Overview** tab: summary, cause analysis, the triage card (`PUT /incidents/:ref/triage`), and evidence and attachments:
  - `GET` / `POST /incidents/:ref/attachments`
  - `DELETE …/:id`
  - `GET …/:id/download` (blob)
- **Lineage** tab: the graph, the step list and "Open larger".
- **PII & principals**, **Activity** (remediation plan, code paths) and **Related** tabs.

**Actions and dialogs**
- **Bulk triage**: `POST /incidents/bulk/triage`.
- **Export violations** dialog: `GET /incidents/export` (blob + `content-disposition`). The demo hands out a CSV for "Excel" and a one-page PDF for "PDF".

## Settings — `#/settings/*` and `#/profile`

| Tab | Calls | Shape (mock) |
|---|---|---|
| Profile | `PATCH /auth/me`, `POST /auth/change-password` | `{ user }`, tokens (`accountHandlers.js`) |
| Analysis runs (default) | `GET /analysis-runs?limit=25&application_id=` | Runs `[{ run_id, application_id, run_label, status, requested_agents[], counts{agent:{…}}, warnings_count, errors_count, ingested_at, activated_at, superseded_at, superseded_by, bundle_size_bytes, bundle_checksum, external_application_ref }]`, with a run detail sheet (`pages/reports.js`) |
| Organization | `GET` / `PATCH /organization` | `{ id, name, slug, fiduciary_name, status, grievance_contact{name, email, phone} }` |
| Applications | `GET` / `POST /applications`, `POST /applications/:id/archive` | Application objects. "Generate notices" per application reuses the notices dialog |
| Users & roles | `GET /users`, `POST /users`, `POST /users/:id/reset-password`, `PUT /users/:id/roles`, `GET` / `POST` / `PATCH` / `DELETE /roles` | Users; `{ permissions[{key, label, locked, roles}], roles[{id, name, permissions, users_count}] }` |
| API keys | `GET` / `POST /applications/:id/api-keys`, `POST /api-keys/:id/rotate` and `/revoke` | `{ api_key, secret }`. The secret is a fake `…_DEMO_ONLY_not_a_real_secret` (`settingsHandlers.js`) |
| Webhooks | `GET` / `POST` / `DELETE /webhook-endpoints`, `GET /webhook-deliveries?endpoint_id=` | Endpoints, deliveries, `{ endpoint, secret }` |
| Audit log | `GET /audit-log?action&from&to` | `[{ _id, actor{user_id}, action, target{collection, id, code}, before, after, timestamp }]` |
| Retention | `GET /retention-violations`, `POST …/:id/resolve`, `POST …/bulk/resolve` | `[{ _id, source_collection, source_id, code, retention_until, detected_at, status }]` |
| AI usage | `GET /ai/usage` | `{ all_time, this_month, by_user[], by_notice[], recent[], rates, sarvam{…}, combined }` (`pages/reports.js`) |
| SDK guide, Appearance, About | (none) | Static |

## Help centre — `#/help`

- The index, Getting started, nine guides (`#/help/guides/<id>`), Glossary, Keyboard shortcuts, What's new and About.
- All of it is static content, apart from the Getting started ticks.

## Calls defined in the app but never made by any screen

None of these is mocked; any call to one logs `[demo] No mock for …` in the console.

- `listDsars`, `getDsar`, `patchDsar`, `dsarPerformance`, `dsarLocate`, `dsarDraft`, `dsarTranscription`
- `listRopa`, `listClauses`, `listControls`, `listIncidents`, `getIncident`
- `monitor.api.js` (every function)
- `noticeCoverage`, `consentRecommendations`, `adminEvent`
- `listVendors`, `getVendor`, `patchVendor`, `listDocs`, `uploadDoc`, `deleteDoc`, `draftClauses`
