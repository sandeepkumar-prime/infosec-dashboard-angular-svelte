# Card #28: Dashboard panels and charts

## Assess, the card lead, 2026-12-02

### Where the work is
- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte (the brief named the programme folder as the code repository; it has no remote and holds no app, so the Svelte repository is used, as on #26, #27, #35 and #36).
- Branch: `card/28-dashboard-panels` (local rule `card/<n>-<slug>`), from `card/27-headline-numbers` at 37b6b3c, not from main: this card depends on #27 (the data store, `Panel`, score colour, the `/dashboard` page), which is in Offered and not merged. Once #27's pull request #40 is merged, Build rebases this branch on main; this card's pull request cannot merge before #40.
- Worktree: `.prime/tmp/28/work` in the programme folder (a clone; Vite and Vitest fail in a path with `#`, so not the brief's `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#28/work`).
- Application folder: the repository root. Node 24 (v24.22.3 here).
- Test commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest; `vite.config.js` includes `src/**/*.{test,spec}.{js,ts}` and `tests/**`).
- Pipeline: `.github/workflows/ci.yml` (runs on pull requests and on main).

### Tests before the change (37b6b3c, Node v24.22.3, local)
- `npm test`: 24 files, **68 of 68 pass**.
- `npm run check`: 225 files, 0 errors, 0 warnings.
- `npm run build`: succeeds.
- Logs: `.prime/tmp/28/{npm-ci,baseline-test,baseline-check,baseline-build}.log` in the programme folder.

### Reference (read only)
Angular repository at 9b6a76d. Scenarios in `docs/MIGRATION_VALIDATION.md`:
- B7 donut centre 21 "OPEN RISKS"; legend Critical 4 / 19%, High 6 / 29%, Medium 7 / 33%, Low 4 / 19%; red, orange, yellow, green.
- B8 six month groups Jun-Nov, two bars each (42/35, 38/40, 51/39, 46/44, 33/41, 29/24); "Net change over period: +16 findings" in red.
- B9 six domain cards with score, trend arrow, passed/total controls and open findings ("1 open finding" singular for Cloud Security).
- B10 score colours: 80 and above green, 65-79 amber, below 65 red; progress bars the same.
- B12 six asset categories; Applications 81 / 87 93.1% orange (below the 95% target), the rest teal/green; Databases 64 / 64 100.0%.
- B13 five incident rows (INC-2041, 2038, 2036, 2033, 2024) with severity badge and status pill; subtitle "5 incidents not closed".
- Not this card: B11 and the alerts panel (#29); C4 legend click to `/reports?severity=High` (#31, the donut's `severitySelect` is rendered but wired there); E12 dashboard numbers after a status change (follows from #27's reactive store; the drawer is another card).
- Unit tests to port: none (no Angular specs for these components; the store logic is covered by #27).

### Change map
Angular source (lines) -> Svelte target:
- `shared/components/donut-chart/*` (64; conic-gradient, no chart library) -> `src/lib/shared/components/DonutChart.svelte`
- `shared/components/bar-chart/*` (90) -> `src/lib/shared/components/BarChart.svelte`
- `shared/components/progress-bar/*` (27) -> `src/lib/shared/components/ProgressBar.svelte`
- `shared/components/severity-badge/*` (27) -> `src/lib/shared/components/SeverityBadge.svelte` (also used by the register later)
- `features/dashboard/components/risk-distribution/*` (58), `incident-trend/*` (38), `domain-overview/*` (69), `asset-coverage/*` (40) -> `src/lib/features/dashboard/*.svelte`
- `features/dashboard/dashboard.component.html` lines 45-95 without the alerts panel, and the matching part of `dashboard.component.css` (33) -> `src/routes/dashboard/+page.svelte` (charts row, domains row with the alerts slot left for #29, assets and incidents row; incidents table uses `truncate` from #27 and `dd MMM` dates).
- Data: already in #27's store (`severityDistribution`, `domainSummaries`, `getMonthlyTrends`, `getAssetCategories`, `getIncidents`); no new data code expected. Global `.table`, `.pill`, `.grid-2`, `.grid-wide`, `.mono` are already in `src/app.css`.
- Entry point: `/dashboard`.
- Tests: acceptance tests under `tests/acceptance/card-28/`, rendering the page as #27's do (`tests/acceptance/card-36` browser helper, or component render with jsdom).

### Is it one slice (INVEST)
- Independent: only on #27 (Offered, pull request #40). Nothing else.
- Negotiable: the card names what is shown, not how.
- Valuable: completes the dashboard except alerts; a person opens `/dashboard` and reads every panel.
- Estimable: six scenarios define done.
- Small: about 480 Angular lines map here (shared charts 208, panel components 205, page template and CSS about 70); Svelte drops decorators and imports, so about 400-450 authored lines, at the 400-line guide, much of it verbatim CSS. Roadmap: 4 steps (shared charts and badge; risk distribution and trend panels; domain overview and asset coverage; page wiring and incidents table). One readable pull request.
- Testable: scenarios at `/dashboard`.

Judgement: one slice a person can try. Named smaller cut, if Plan or the person wants it: charts (B7, B8, donut and bar chart) and the rest (B9, B10, B12, B13) are independent halves of about 200 lines each; not proposed, since the card is at the guide and each half alone leaves the dashboard visibly unfinished.

### Standing answers used
SA-2 (existing tests unchanged), SA-3 (tooling, e.g. how panels are rendered in tests, is the agent's).

### Exit criteria
- Branch exists and is linked from the card: `card/28-dashboard-panels`, pushed; linked in the Assess done comment.
- Application folder and test command on the card: repository root, `npm test`, in the done comment.
- Tests passing before the change: 68 of 68 on 37b6b3c, in the done comment.
- One slice: yes, judged above.
