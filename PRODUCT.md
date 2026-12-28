# Product

DPDP Service Desk, by Humaineeti: a compliance workspace for India's Digital
Personal Data Protection Act 2023. Source: the owner's modernisation brief
(2026-11-27) and the Phase 0 audit in `docs/REDESIGN_NOTES.md`. Visual decisions
live in `docs/DESIGN.md`, not here.

## Platform

web

## Stack

Vite 5 + React 18 (plain JSX), React Router 6, Redux Toolkit, axios,
Tailwind CSS 3, shadcn/ui on Radix, lucide-react. Self-hosted fonts
(@fontsource). Fixed by the owner; no major upgrades without approval.

## Users

- **Data Protection Officers (DPOs):**
  - triage hundreds of violations found in the lineage graph;
  - approve consent screens and notices;
  - own the RoPA register and vendor contracts.
- **Service agents:**
  - answer data-principal requests (DSARs) inside the 90-day window, often in
    Hindi or Bengali, some arriving through a voice line;
  - log requests;
  - draft responses.
- **Application and organisation admins:**
  - set up applications, users, API keys and webhooks;
  - design consent screens, often for the first time and without training.

They work at a desk, all day, under office light; some work late triage
shifts.

## Product Purpose

Find personal data, answer requests on time, and prove compliance, from one
desk.

## Positioning

A calm, professional operations tool in the class of Linear, Vanta,
Mercury-style finance tools and Datadog. It must not look AI-generated.

## Operating Context

- **Self-hosted:** each organisation runs its own deployment inside its own
  VPC, with one organisation per deployment and several applications under it.
- **Nothing may leave the network:** no CDN, Google Fonts, analytics,
  telemetry or remote images.
- **Per-deployment branding and module availability** come from
  `public/deployment-config.js`.

## Capabilities and Constraints

**Modules:**
- Monitor
- DSAR desk
- Consent manager (designer + screens)
- Vendor desk
- Notice design
- RoPA register
- Clause ↔ Control
- Root cause
- Settings, Profile and Help

**Constraints:**
- **The redesign is presentation-only.** API calls, auth/session logic, routes
  and permissions stay as they are; tests in `/e2e` enforce the network
  contract.
- **Some actions are demo-only today** (DSAR send, vendor contract
  activation), and stay that way until the backend is wired.

## Brand Commitments

- **Burnt orange** is used only for the primary action, focus, the selected
  indicator and the main chart series.
- **Square corners** everywhere, with a few listed exceptions.
- **IBM Plex Sans / Mono**, with Plex Sans Devanagari and Noto Sans Bengali.
- **Light, dark and system themes.**
- **Sentence case.** Hindi and Bengali user data is never transliterated or
  translated.
- **No data before login:** the sign-in page shows only static product
  information.

## Evidence on Hand

- **Before screenshots:** `docs/redesign-notes/before/`.
- **Two reference images** supplied by the owner:
  - a finance transactions screen with a cascading filter;
  - Linear-style menus and sidebar.
- **Feature inventory and critique:** `docs/redesign-notes/` (432 items) and
  `docs/REDESIGN_NOTES.md` §14 (critique score 22/40).

## Product Principles

1. Colour means something, or it is not there.
2. Tables beat cards for anything people scan, sort, filter or act on in bulk.
3. One clear priority per screen.
4. Keyboard first: ⌘K, `/`, `Esc`, `↑`/`↓` + `Enter`, `?`.
5. Every state is designed: loading, empty, error, no results, locked.
6. A first-time admin can design and publish a consent screen without being
   shown how.

## Accessibility & Inclusion

- WCAG 2.2 AA in both themes; contrast is checked by a unit test against the
  tokens.
- Correct `lang="hi"` / `lang="bn"` attributes, and line height ≥ 1.6 for
  those scripts.
- Full keyboard paths through sign-in, the shell, tables, overlays, the
  designer and settings.
- `prefers-reduced-motion` respected, with an in-app override.
