# Cadence

Engineering health platform for technical managers. PR velocity, review depth, incident response — at a glance.

**Live demo:** [cadence-swart-three.vercel.app](https://cadence-swart-three.vercel.app)

---

## What it is

Cadence is a fictional SaaS observability tool for engineering managers and tech leads. It surfaces team health signals that matter — code review patterns, on-call fatigue, incident response, PR flow — without the noise of a typical project management dashboard.

This is a portfolio project. All data is mock (deterministic, seeded), no backend, no auth.

## Six views

- **Overview** — at-a-glance team health (4 metrics + chart + PR queue + activity timeline + heatmap + on-call board)
- **Team** — engineer roster with individual stats (PRs, reviews, on-call hours)
- **Pull Requests** — full PR history (600 entries) + velocity analytics + size distribution
- **Incidents** — incident log (150 entries) + severity breakdown + per-service analytics
- **On-call** — month calendar with shift details panel
- **Settings** — theme + density preferences (persisted)

Plus: drilldown drawers (engineer / PR / incident), Cmd+K command palette with fuzzy search across 768 entities + recent items.

## Design notes

- **Aesthetic:** terminal / Bloomberg-inspired editorial. JetBrains Mono primary, dark theme default.
- **No fluff:** no gradients, no rounded-full, no transforms, no decorative icons, no animated counters. Information density over decoration.
- **Data is honest:** workload metrics use medians (robust to outliers) not means. PR ages tier realistically. Mock data has narrative — Yunus Huseynkhanov as EM has low authored PRs but high reviews (visible in UI as intentional "EM signature").

## Tech stack

- Next.js 16 (App Router, route groups, ImageResponse)
- React 19
- Tailwind 4 (`@theme` tokens, `[data-theme]` cascade overrides)
- TypeScript strict
- Zustand (drawer state, theme + density preferences, command palette state)
- Recharts (lazy-loaded for /overview and /prs charts)
- cmdk (command palette)

## Mock data

Deterministic via `mulberry32` PRNG with `SEED = 0xCADECE`. Validation script ensures invariants hold across regenerations.

```bash
npm run validate:mock
# 18/18 ✓
```

Snapshot:

- 12 engineers across 2 teams (Platform / Product)
- 600 PRs over 180 days
- 150 incidents with severity tiers (P1–P4)
- 28 on-call shifts (past + 14 days future)
- 2,160 daily activity metrics
- 50 activity timeline events

## Local development

```bash
npm install
npm run dev
# http://localhost:3030
```

Quality gates:

```bash
npm run typecheck
npm run lint
npm run build
npm run validate:mock
```

## Accessibility

Lighthouse a11y target: **100/100** on all 6 routes.

- Keyboard navigation throughout (drawers, palette, sortable tables)
- ARIA: `aria-pressed` on toggles, `aria-sort` on sortable headers, `aria-current` on nav, `aria-modal` on drawers
- Native `<dialog>` for drawers + palette (browser-native focus trap, Escape, focus return)
- Reduced-motion respected globally
- Color contrast WCAG AA across both themes

## What this isn't

- Not a real backend (mock data only)
- Not real auth (fake auto-login as Yunus Huseynkhanov · EM Platform)
- Not real-time collaboration
- Not feature-parity with Linear / Datadog / PagerDuty

It's a portfolio piece demonstrating multi-view application architecture, data-dense UI design, and engineering aesthetic restraint.
