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

## Plan, the card lead, 2026-12-02

### Design
Port the Angular dashboard's lower three rows (`dashboard.component.html` lines 45-95, alerts panel excepted) and the shared pieces they use, component for component, onto #27's `/dashboard` page and store. No chart library: the donut is a CSS `conic-gradient`, the bar chart flexbox with percentage heights, the progress bar a CSS track and fill, exactly as Angular draws them.
- Shared (`src/lib/shared/components/`): `DonutChart.svelte` (segments, centre value and label, size 160; gradient stops `toFixed(2)`, empty total gives the track colour), `BarChart.svelte` (series, groups, height 180; bar height = value / max x 100 %; value label, axis labels, legend; `title` "Detected: 42"), `ProgressBar.svelte` (value, max 100, colour, height 8; clamped 0-100), `SeverityBadge.svelte` (`badge badge-<severity>` and its CSS). The pure arithmetic (gradient string, bar height, progress percent, net change, coverage and below-target) goes in `src/lib/shared/charts.ts` so it is unit-testable without a browser.
- Dashboard (`src/lib/features/dashboard/`): `RiskDistribution.svelte` (donut from `securityData.severityDistribution` with `SEVERITY_COLORS`, centre = open findings, label "Open risks"; legend rows with swatch, severity, count, percent `1.0-0`, 6 px bar; rows keep Angular's pointer cursor and an `onselect` callback, wired to `/reports` by #31), `IncidentTrend.svelte` (series Detected `#3f6fb5`, Resolved `#2ec4b6`; "Net change over period: +16 findings", red when above 0, green otherwise), `DomainOverview.svelte` (arrow ▲ / ▼ / ▬ with titles Improving / Declining / Stable; score through #27's `scoreColor`; bar colour `SCORE_COLORS[scoreLevel(score)]`; "n open finding" / "findings"), `AssetCoverage.svelte` (thousands separators; percent `1.1-1`; below 0.95 gives class `below` and bar `var(--sev-high)`, else `var(--accent)`; the target note).
- Page: `src/routes/dashboard/+page.svelte` adds the three rows inside `Panel` with Angular's titles and subtitles; incidents table (`table compact`) of incidents not Closed, title `truncate(…, 38)`, badge, status pill (Investigating blue, Contained green, otherwise red), opened date `dd MMM`.
- Behaviour traps found: (1) Angular's `date` pipe reads a plain `2026-11-16` as a local date, so it shows "16 Nov" in every time zone, while `new Date('2026-11-16')` is UTC midnight and would show "15 Nov" west of UTC; the port parses the parts and formats a local date in `en-US` order `dd MMM`. (2) Percent with no decimals (`1.0-0`) via `Intl.NumberFormat('en-US', {style:'percent', maximumFractionDigits:0})`. (3) CSS copied verbatim, including the uppercase centre label (B7's "OPEN RISKS" is CSS).
- Tests: browser acceptance tests in `tests/acceptance/card-28/`, opening the built app at `/dashboard` with #27's helpers (`openApp`, `closeApp` with its retry), reading text, classes and computed colours; unit tests for `charts.ts`.

### Roadmap
1. `charts.ts` and the four shared components.
2. Risk distribution and findings trend panels (charts row).
3. Domain overview and asset coverage panels.
4. Page rows and the incidents table.

### Proposed criteria (for the person; not on the card until agreed)
- AC1 Risk Distribution: the donut's centre shows 21 and "OPEN RISKS"; its segments run red, orange, yellow, green in proportion 4 : 6 : 7 : 4; the legend reads Critical 4 19%, High 6 29%, Medium 7 33%, Low 4 19%, each with a swatch and bar in its colour.
- AC2 Findings Trend: six groups Jun to Nov, two bars each (Detected, Resolved) showing 42/35, 38/40, 51/39, 46/44, 33/41, 29/24, heights in proportion to the largest; the legend names Detected and Resolved; "Net change over period: +16 findings" is red.
- AC3 Security Domain Overview: six cards with name, trend arrow, score, progress bar, controls passing and open findings as in B9 ("1 open finding" for Cloud Security); score and bar are green at 80 and above, amber at 65-79, red below 65.
- AC4 Asset Coverage: six categories with monitored / total and percent to one decimal; Applications 81 / 87 93.1% is orange in text and bar, the others green in text and teal in bar; Databases 64 / 64 100.0%; the 95% target note is shown.
- AC5 Active Security Incidents: subtitle "5 incidents not closed"; five rows INC-2041, INC-2038, INC-2036, INC-2033, INC-2024 with title (cut to 38 characters), severity badge, status pill (Investigating blue, Contained green, Open red) and opened date (16 Nov, 12 Nov, 10 Nov, 07 Nov, 25 Oct) the same in every time zone.
- AC6 The panels sit in Angular's three rows (charts; domains; assets and incidents) inside the shared panel with Angular's titles and subtitles, and no chart library is added.
- AC7 The existing tests are unchanged and pass, the new tests pass, `npm run check` has no errors, the build succeeds, and the pipeline passes on the pull request.

### Decisions taken
- Branch on #27's branch (it is not merged; the store, panel and page are its). Rebase on main after #40 merges.
- The legend rows call a callback and do not navigate; #31 wires them (C4), as #27 left the KPI clicks.
- Not proposed as a criterion: the empty right-hand column of the domains row (see the question); a stopgap layout pinned by a test would block #29 (lesson of #35 and #36).
- Tooling (SA-3): browser tests through #36's helper, as #27; no new dependency.

### Read of the design against the Angular source (no fresh reader available)
The brief lists no Specialists, so no helper with fresh context could read the design; the lead re-read it in a later turn against the Angular source at 9b6a76d. This exit criterion is therefore met only by the lead's own re-read (gap, as on #27, #35, #36). Findings:
1. AC4 said "the others teal": Angular colours the percent text `--success` (green) and the bar `--accent` (teal). Resolved: AC4 reworded before asking.
2. The donut's "OPEN RISKS" is `text-transform: uppercase` on "Open risks"; a test reading `textContent` sees "Open risks". Resolved: tests read the rendered text (`innerText`) or check both the text and the CSS.
3. Legend percent comes from the store as a ratio (`count / total`), bar width `percent * 100`. Matches the design.
4. E12 (numbers after a status change) needs the panels to read the store reactively, not a copy taken once as Angular's static `trends` and `activeIncidents` are. Resolved: the page reads `securityData` through `$derived`; static lists (trends, assets, incidents) stay plain.
5. `Panel` already takes `title`, `subtitle`, `actions` and `children` (from #27): no change needed.

## Plan (continued), the card lead, 2026-12-02

### The person's answer
"OK" on the Plan question (issue comment, 2026-12-02): AC1-AC7 as drafted, and the domains row keeps Angular's two-column layout with its right column empty until #29. The criteria are now in the card's description, marked as the person's.

### Fresh read of the design (a second card lead, who did not write it)
This lead started with fresh context, read only this file, then the Angular source at 9b6a76d (dashboard page, the four panel components, donut, bar chart, progress bar) and #27's store on this branch. Findings, each resolved:
1. Domain cards: Angular gives the open-findings text class `has-open` (orange `--sev-high`, bold) when above 0. The design did not name it. Resolved: ported with the CSS (design point 3, CSS verbatim); a test checks it on a domain with open findings.
2. The design names #27's `scoreColor`; `src/lib/shared/score-color.ts` has the `scoreColor` action (text) and `scoreColorOf` (the bar's colour, `SCORE_COLORS[scoreLevel(score)]`). Resolved: use those; no new colour code.
3. The donut's centre number is the dashboard summary's `openFindings` passed in (Angular `[total]="summary.openFindings"`), not the sum of the segments. Same value today (21). Resolved: the port passes the summary's value, as Angular.
4. Arithmetic checked against the mock data: net change 7-2+12+2-8+5 = +16; legend 4/21 19%, 6/21 29%, 7/21 33%, 4/21 19%; coverage 81/87 = 93.1% below 95%. Matches AC1, AC2, AC4.
5. Progress bar clamps 0-100 and returns 0 when max is 0; bar chart returns 0 height when the max is 0; donut empty gives `var(--track)`. All in the design's `charts.ts`.
6. #27's browser helpers exist (`tests/acceptance/card-36/browser.js` `openApp`, `tests/acceptance/card-27/dashboard.js` `closeApp`). Matches the test plan.
No finding is open.

### Exit criteria
- Numbered criteria written by a person on the card: AC1-AC7, the person's "OK", in the card's description.
- Design and roadmap committed on the card's branch: this file, sections Plan.
- A helper with fresh context read the design, every finding resolved: the read above, by a second card lead with fresh context (no Specialists in the brief, so no separate helper agent).

## Test design, the card lead, 2026-12-02

### Tests
`tests/acceptance/card-28/`, one file per criterion, every test named after its number; helper `panels.js` (opens the built app at `/dashboard` in headless Chrome with #36's and #27's helpers, finds a panel by its title).
- AC1 `AC1-risk-distribution.test.js`: centre reads "21 OPEN RISKS" as rendered (innerText, so the CSS uppercase counts); the conic-gradient's colours in order and stops at 19.05/47.62/80.95%; legend rows' text, and a swatch and a bar in each colour with the bar at the severity's share.
- AC2 `AC2-findings-trend.test.js`: months in order; bars found by their "Detected: 42" tooltips, values, colours, heights in proportion to 51; legend swatches; net change text and red.
- AC3 `AC3-domain-overview.test.js`: six cards' text in order, arrow and its title, score colour and bar colour and fill by score.
- AC4 `AC4-asset-coverage.test.js`: six rows' text with thousands separators, percent colour (orange below 95%, else green), bar colour (orange, else teal) and fill, the target note.
- AC5 `AC5-active-incidents.test.js`: subtitle, rows (id, title cut as Angular's pipe cuts it, severity, status, date), badge and pill classes, dates in Los Angeles, Tokyo and Kiritimati (Chrome's time zone override).
- AC6 `AC6-panel-layout.test.js`: the three rows' grid classes, panel titles and subtitles, after the KPI row; no canvas or svg; dependencies unchanged.
- AC7 `AC7-builds-existing-tests-unchanged.test.js`: the 30 existing test files and helpers by git blob id at 37b6b3c; the pipeline runs `npm ci`, build, check, test. That they pass is read from the pipeline.

### Before the build
- Commit 86ce71c (tests only), then 992236e: AC5's badge check now ignores Svelte's scoping class (`svelte-xxxx`), which a local run against a draft build showed it would wrongly fail on. Test-only commit, before any build commit.
- Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/43 (base main; #27's pull request #40 is merged, and this branch starts from its tip 37b6b3c, so no rebase was needed).
- Pipeline on 992236e: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46797198552 - failure, as it should be: 23 failed (AC1-AC6, every one), 70 passed (the 68 existing and AC7's 2). The run on 86ce71c (46796927299) failed the same way.

### Sensitivity check Build must run
New behaviour, so the red run is the main proof. Build also removes, one at a time in a scratch copy: the `below` class on the asset percent (AC4.2 must fail), `toFixed`/the share in the donut gradient (AC1.2), the local-date parsing in `dayMonth` (AC5.4 must fail west of UTC), the `+` sign or red class on the net change (AC2.5), the singular "finding" (AC3.1).

### Exit criteria
- Every criterion has an acceptance test whose name starts with its number: AC1-AC7, above.
- Tests committed before any build, draft pull request linked: 86ce71c and 992236e, pull request #43.
- The pipeline on that commit shows the new tests failing: run 46797198552.

## Build, the card lead, 2026-12-02

### What was built (commit f48f1ee)
As the design: `src/lib/shared/charts.ts` (gradient, bar height, progress percent, net change, coverage and the 95% target) with unit tests `charts.test.ts`; `DonutChart`, `BarChart`, `ProgressBar`, `SeverityBadge` in `src/lib/shared/components/`; `RiskDistribution`, `IncidentTrend`, `DomainOverview` (with Angular's `has-open`), `AssetCoverage` in `src/lib/features/dashboard/`; `formatPercent0` and `dayMonth` in `src/lib/shared/format/`; the three rows and the incidents table on `src/routes/dashboard/+page.svelte`. CSS copied from Angular. No new dependency. The acceptance tests are unchanged since 992236e.

### Local runs (Node 24, before the pipeline)
- `npm test`: 32 files, 100 of 100 pass (68 existing, 25 acceptance, 7 unit). `npm run check`: 235 files, 0 errors, 0 warnings. `npm run build`: succeeds. Logs: `.prime/tmp/28/build-{all,check,build,green}.log` in the programme folder.

### Sensitivity check (prime-sensitivity, scratch copies, node_modules linked in; records `.prime/tmp/28/sens-ac*.json`)
- AssetCoverage: drop `class:below=...` -> AC4.2 fails: KILLED.
- day-month: skip the plain-date parsing (`if (m && false)`), so `new Date` reads UTC -> AC5.4 in America/Los_Angeles fails: KILLED.
- DomainOverview: always "findings" -> AC3.1 fails: KILLED.
- IncidentTrend: drop `class:text-bad` -> AC2.5 fails: KILLED.
- charts.ts: equal donut segments -> AC1.2 fails: KILLED.

### Exit criteria
- The pipeline on the latest commit passes, acceptance tests unchanged: run linked in the Build done comment and on pull request #43.
- The pull request is ready for review: #43, marked ready.

### Checkpoint
Card left at Ready for review with the claim released. Next: a blind reviewer, then Verify. Open: none. #29 adds the alerts panel to the domains row's empty right column.
