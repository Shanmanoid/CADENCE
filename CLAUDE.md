# CLAUDE.md — Cadence (Engineering Health Dashboard)

> Этот файл читается Claude Code автоматически в каждой сессии.
> Следуй ему строго. При конфликте между этим файлом и дефолтным поведением — этот файл главнее.

---

## 0. Прежде чем писать код

**ОБЯЗАТЕЛЬНО перед первой задачей в каждой сессии:**

1. Прочитай скилл `frontend-design` если доступен: `/mnt/skills/public/frontend-design/SKILL.md`. Если путь недоступен — следуй принципам из раздела «Design Principles» ниже.
2. Перечитай этот `CLAUDE.md` целиком. Не пропускай разделы «Hard Constraints» и «Anti-Patterns».
3. Если задача крупная (новая area, рефакторинг, новый primitive) — сначала опиши план в 5-8 буллетах и **дождись подтверждения** прежде чем писать код.
4. После кода — прогоняй `npm run typecheck` / `lint` / `build`. Все три должны быть зелёные.

---

## 1. О продукте

**Cadence** — engineering health platform с 6 views. Overview = at-a-glance team health, остальные 5 = specialty deep-dive views для конкретных concerns:

- **/overview** — at-a-glance health status (existing, done)
- **/team** — engineer roster с individual performance stats
- **/prs** — full PR history table + velocity analytics
- **/incidents** — incident log + resolution analytics
- **/on-call** — rotation calendar past + future
- **/settings** — user preferences (theme, density)

Каждая sub-page adds что-то что Overview не может показать. Overview = "team в одном взгляде", sub-pages = "one specific concern deep-dive".

**Core thesis:** мониторишь PR review time, on-call fatigue, code review depth, bug rate — metrics которые показывают *всё ли ок с командой*, а не *сколько мы shipped*. Это инструмент для tech leads и engineering managers, не для product owners.

**User mental model:** senior engineer / tech lead / EM который проводит день в CLI и IDE. Открывает Cadence чтобы:
- Утром: проверить health metrics за вчера, увидеть что pending в PR queue, кто on-call сегодня
- В течение дня: реагировать на incidents, drill-down в проблемные PRs
- Еженедельно: review команды, обсуждение workload distribution

**Scope:** multi-view app. НЕТ landing page, НЕТ login flow. Entry на любой route direct (fake auto-login, юзер уже "залогинен" как Yunus Huseynkhanov, EM команды Platform).

---

## 2. Brand identity

**Name:** Cadence
**Tagline:** "The rhythm of healthy engineering."
**Positioning:** Quiet observability for human teams. Не про velocity, не про OKRs — про устойчивый ритм работы.

**Voice:** Tech-coded, terse, technical. Никакого маркетингового восторга. Лейблы короткие ("PR REVIEW TIME", не "Average Pull Request Review Duration"). Все units explicit ("48h", "12 PRs", "3.2 reviews/PR"). Empty states honest ("No incidents this period.").

---

## 3. Visual identity

**Aesthetic:** Terminal / Bloomberg / Linear-leaning. Monospace heavy. Dark theme primary, light theme secondary (toggle).

**Typography:**
- **Display / numerics:** JetBrains Mono (tabular-nums везде где числа)
- **UI labels:** JetBrains Mono uppercase tracking-wide
- **Body / prose (rare):** Inter regular
- НЕ используем serif шрифты. Это не editorial проект — это tool. Serif сломает technical voice.

**Type scale (примерные значения):**
- Mega numerics (overview cards): `text-[40px] lg:text-[56px] font-mono tabular-nums`
- Section headers: `text-[11px] font-mono tracking-[0.14em] uppercase text-muted`
- Body labels: `text-[13px] font-mono`
- Mini meta: `text-[10px] font-mono tracking-[0.12em] uppercase text-muted`

**Color tokens (CSS vars в globals.css):**

Dark theme (default):
```
--bg-base:       #0a0a0a    (near-black, не pure black)
--bg-raised:     #141414    (cards, panels)
--bg-elevated:   #1c1c1c    (modals, drawers)
--rule:          #262626    (borders, dividers)
--rule-strong:   #383838    (selected borders)
--text-primary:  #e8e8e8    (primary text)
--text-muted:    #8a8a8a    (labels, meta) — ОБЯЗАТЕЛЬНО проверь contrast 4.5:1
--text-faint:    #5a5a5a    (disabled, placeholder)
--accent:        #50e3a4    (positive trend, success — terminal green)
--warning:       #e3b450    (yellow, caution)
--critical:     #e35050    (red, incidents, regressions)
--info:          #5099e3    (links, info)
```

Light theme:
```
--bg-base:       #fafaf9
--bg-raised:     #ffffff
--bg-elevated:   #ffffff
--rule:          #e5e5e3
--rule-strong:   #c8c8c5
--text-primary:  #0a0a0a
--text-muted:    #65635e   (тот же tone что в LINDER, проверен 5.5:1)
--text-faint:    #a5a5a0
--accent:        #2da670   (darker green for light bg contrast)
--warning:       #c08a20
--critical:     #c03838
--info:          #2570c0
```

**Theme toggle storage:** `localStorage.cadence-theme = "dark" | "light"`. SSR безопасно через `<html data-theme="dark">` set'ится через inline script до hydration (no flash).

---

## 4. Hard constraints

Эти правила НЕ обсуждаются. Если возникает соблазн нарушить — стоп, спрашивай.

1. **Никаких gradients нигде.** Solid colors only. Если нужен hierarchy — opacity или другой token.
2. **Никаких rounded-full / rounded-2xl на UI элементах.** Только square corners или tiny `rounded-[2px]` для chips/badges. Terminal aesthetic = sharp edges.
3. **Никаких transforms на hover (scale, rotate, translate).** Только color/opacity transitions.
4. **Никаких icons-as-decoration.** Иконки только функциональные (chevron для expand, close X, search). НЕ ставим иконки рядом с лейблами просто "для красоты".
5. **Все числа — tabular-nums.** В таблицах, в overview, в графиках — везде. Цифры должны выравниваться по вертикали.
6. **Никаких animated illustrations / lottie / 3D на dashboard.** Это observability tool, не marketing site.
7. **Reduced motion respected.** Глобальный @media (prefers-reduced-motion: reduce) в globals.css обнуляет transitions.
8. **WCAG 2.1 AA минимум.** text-muted на bg-base должен быть ≥4.5:1 в обеих темах. Проверь через axe перед merge.

---

## 5. Anti-patterns (распространённые ошибки которых избегаем)

- **"Sparkly dashboard" ловушка** — много цветных gradient cards, glow effects, hero numbers с rainbow text. Это shadcn-template look, antipattern для Cadence.
- **Иконка перед каждым лейблом** — вместо "👥 Team Health" пиши `TEAM HEALTH` mono uppercase. Иконка не несёт информации сверх текста.
- **Pie charts** — почти всегда хуже bar chart для comparison. Используй sparingly, только когда часть-целое реально важна.
- **Empty states with cartoons / illustrations** — пиши text. "No incidents this period." Не нужен squirrel holding empty box.
- **Generic SaaS copywriting** — "Track your team's velocity!" "Get insights!" Замени на specific terse statements: "PR review time, last 30 days."
- **Centered everything** — terminal/dashboard left-aligned by default. Numbers right-aligned (для tabular). Centering is rare.
- **Animated number counter (count-up)** — выглядит gimmicky. Числа меняются мгновенно с opacity fade 150ms (как PricePill в LINDER).

---

## 6. Tech stack

- **Framework:** Next.js 16 App Router
- **React:** 19
- **Styling:** Tailwind CSS 4 (config через `@theme` в globals.css)
- **State:** Zustand (skipHydration: true, partialize для persist)
- **Charts:** Recharts (используй только supported chart types, не custom D3 если можно избежать)
- **Tables:** native HTML table или TanStack Table если sorting/filtering сложный
- **Command palette:** cmdk (от Vercel/shadcn — battle-tested)
- **Mock data:** static TypeScript files в `lib/mock-data/`. Generated через seed function для consistency.
- **TypeScript:** strict mode, no `any`, exhaustive checks where applicable
- **Fonts:** next/font/google для JetBrains Mono и Inter
- **Icons:** lucide-react (только когда функциональны)
- **Deploy target:** Vercel

---

## 7. Mock data architecture

Все mock data — static TypeScript files, generated один раз через seed function для воспроизводимости.

**Domain entities:**
- 12 engineers (2 teams × 6: Platform team, Product team)
- 180 days history
- ~600 PRs (~3-4 per engineer per week)
- ~150 incidents (varying severity)
- ~24 on-call shifts (week-long rotations)
- Daily aggregated metrics per engineer и per team

**Files в `lib/mock-data/`:**
- `engineers.ts` — array of 12 Engineer objects (name, role, team, avatar initials, joined date)
- `prs.ts` — generated PR history (id, author, reviewers, opened, merged/closed, size lines, review_duration_hours, state)
- `incidents.ts` — generated incident log (id, severity, started, acknowledged, resolved, on_call_engineer, service)
- `on-call-shifts.ts` — rotation schedule
- `daily-metrics.ts` — pre-aggregated daily snapshots per engineer (PRs opened, PRs reviewed, incidents handled, hours on-call)
- `seed.ts` — deterministic random generator (seeded prng) для воспроизводимости

**Naming conventions:**
- Real-sounding engineer names: half international (Maya Chen, Lukas Weber, Aisha Patel, Marco Rossi, etc.), не "User 1 / User 2". Каждый с unique initials для avatar.
- Service names: `gateway`, `auth-service`, `billing-api`, `frontend-web`, `mobile-api`, `data-pipeline` (realistic для observability tool)
- PR titles: `fix: race condition in checkout`, `feat: paginate user list`, `chore: bump deps`, etc. Не lorem ipsum.

**Random consistency:** Использовать seeded PRNG (например `seedrandom` package или manual implementation), seed хардкоден. Каждый build даёт same data — predictable for testing и review.

---

## 8. Dashboard structure (6 areas)

**Layout:** Sidebar (left, 240px) + Main content (flex-1) + Top bar (60px above main).

**Sidebar:**
- Logo "CADENCE" mono uppercase top
- Nav items: Overview / Team / PRs / Incidents / On-call / Settings
- User avatar at bottom (Yunus Huseynkhanov, EM Platform)
- Collapse to icon-only at < 1024px

**Top bar:**
- Date range picker (7d / 30d / 90d / 180d / custom)
- Personal/Team toggle (segment control)
- Theme toggle (sun/moon icon button)
- Cmd+K hint ("⌘K to search")

**Main content — 6 areas (vertical scroll):**

1. **Overview band** (top) — 4 metric cards horizontal:
   - PR review time median (with sparkline last 14d)
   - Bug escape rate (% per release)
   - On-call incident count (period total)
   - Code review depth score (avg comments/PR)
   Each card clickable → sets active metric для main chart below.

2. **Main chart** — time-series для active metric. Recharts AreaChart with gradient fill (НЕТ — solid fill с low opacity), x-axis dates, y-axis values, tooltip on hover.

3. **Team health heatmap** — grid: rows = 12 engineers, columns = days (7 or 30 depending on date range). Cells colored по workload score (combines PRs + reviews + incidents + on-call). Click row → drawer с individual stats для engineer.

4. **PR queue widget** — table currently open PRs:
   - Columns: Title (truncated), Author (avatar+name), Reviewers, Opened (relative time), Size (additions/deletions), Status
   - Sortable headers
   - Filter: by status / age bucket / size
   - Age bucket coloring: red border-l для >48h, yellow для >24h, green default
   - Click row → drawer с PR details (commit list, review comments simulated)

5. **On-call board** — next 14 days:
   - Visual timeline showing who's on-call each day
   - Below: incident summary per shift (count, mean acknowledge time, escalations)
   - Click incident count → drawer с list of incidents

6. **Activity timeline** — vertical stream of last 50 events:
   - Compact format: timestamp / icon / actor / verb / object
   - Examples: "10:42 · merge · Maya Chen merged PR #234 into main", "09:15 · incident · auth-service degraded, p2"
   - Filter chips: PRs / Incidents / Reviews / Deploys
   - Live tail vibes (даже если не realtime — имитация)

---

## 9. Command palette (Cmd+K)

Triggered by Cmd+K (Ctrl+K на Windows) или клик на hint в top bar.

**Sections:**
- Recent (last 5 items user clicked into)
- Engineers (12 items, fuzzy search by name)
- PRs (search by title or PR number)
- Incidents (search by id or service)
- Navigation (jump to Overview / Team / etc.)
- Actions (Toggle theme, Switch to personal view, Sign out — disabled, tooltip "Demo mode")

**Behavior:**
- Esc to close
- Arrow keys to navigate
- Enter to activate
- Highlighted match characters in results
- Empty state: recent items + suggestion "Try searching for engineer or PR"

**Library:** cmdk (Vercel's). Style overrides to match terminal aesthetic.

---

## 10. Routing structure

App Router, multi-view. All 6 routes live under `app/(shell)/`.

```
/ — redirects to /overview
/overview — existing dashboard
/team — roster + individual stats
/prs — history table + analytics
/incidents — log + analytics
/on-call — calendar + details panel
/settings — preferences (minimal)
```

No login flow. Entry на any route direct (fake auto-login persists).

---

## 11. Development methodology

Тот же rhythm что в LINDER:

1. **Plan-first** — для каждой новой area / primitive: Claude Code пишет план в 5-8 буллетах, ждёт approve, потом код.
2. **Quality gates** — typecheck / lint / build все зелёные после каждой сессии.
3. **Incremental priorities** — план на 13 приоритетов (см. ниже), закрываем по одному, не прыгаем вперёд.
4. **Pre-flight 5 questions** — перед каждой area: state read/write, mobile behavior, reduced-motion, keyboard, a11y semantics.
5. **Acceptance URLs** — каждая area имеет URLs для manual QA (например `/dashboard?metric=bug-rate&range=90d`).
6. **No screenshots from CLI** — Claude Code не делает screenshots, я снимаю сам.

---

## 12. Priorities (planned 13 phases)

1. **Mock data + types + seed** ✅
2. **Theme infrastructure** ✅
3. **Layout shell** ✅
4. **Overview — metrics band + chart** ✅
5. **Overview — PR queue + activity** ✅
6. **Overview — heatmap + on-call board** ✅
7. **Drilldown drawers** (engineer / PR / incident types)
8. **/team page** — roster table + individual stats
9. **/prs page** — history table + analytics panel
10. **/incidents page** — log + analytics
11. **/on-call page** — month calendar + details
12. **/settings page** — theme + density preferences
13. **Command palette + polish + deploy** — cmdk integration, Cmd+K shortcut, fuzzy search, final a11y audit, meta + OG image, Vercel deploy.

---

## 13. Performance targets

- Initial bundle < 250KB (gzipped) для main route
- Time to interactive < 1.5s on fast 3G
- Lighthouse Performance ≥ 90
- Lighthouse Accessibility 100
- No layout shift on theme toggle

If main bundle exceeds — investigate (likely Recharts or cmdk; lazy-load if needed).

---

## 14. What this project is NOT

To prevent scope creep:

- НЕ real backend (still mock data only)
- НЕ real auth (fake auto-login preserves)
- НЕ real-time collaboration
- НЕ full feature parity с Linear / Datadog / PagerDuty

Если в процессе возникает соблазн добавить feature которая не в этом списке — стоп, спрашивай прежде чем строить.

---

## 15. References (для inspiration, НЕ копирования)

- **Linear** (linear.app) — terminal aesthetic, dense data, command palette
- **Vercel dashboard** (vercel.com/dashboard) — clean dark theme, monospace hints
- **Bloomberg Terminal** screenshots — extreme density, tabular numbers
- **Datadog** — observability dashboard structure
- **Hyper.app** — terminal typography reference

НЕ копируй визуально — extract patterns, build своё.

---

End of CLAUDE.md.
