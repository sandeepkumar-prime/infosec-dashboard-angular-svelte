# Card #30: Findings register table and sorting

## Assess, the card lead, 2026-12-02

### Where the work is
- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte (the brief named the programme folder as the code repository; it has no remote and holds no app, so the Svelte repository is used, as on #26 to #29, #35, #36 and #42).
- Branch: `card/30-findings-register-table` (local rule `card/<n>-<slug>`), from main at dbc0897. The dependency #27 is merged (pull request #40), and so is #28 (pull request #43), so main is the base.
- Worktree: `.prime/tmp/30/work` in the programme folder (a clone; Vite and Vitest fail in a path with `#`, so not the brief's `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#30/work`). The brief's worktree was made in the programme repository, then removed with its empty branch.
- Application folder: the repository root. Node 24 (v24.22.3 here).
- Test commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest; `src/**/*.{test,spec}.{js,ts}` and `tests/**`).
- Pipeline: `.github/workflows/ci.yml` (pull requests and main). Last main run on dbc0897: success, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46845322094

### Tests before the change (dbc0897, Node v24.22.3, local)
- `npm test`: 32 files, **100 of 100 pass**. First run also reported one unhandled error (exit 1) from the shared static test server in `tests/acceptance/kit-build.js` reading `build/index.html` after the build copy was removed (raised from `card-36/AC5-tab-titles.test.js`); the second run was clean, 100 of 100, exit 0. Not this card's code; raised as a risk on the card.
- `npm run check`: 236 files, 0 errors, 0 warnings.
- `npm run build`: succeeds.
- Logs: `.prime/tmp/30/{npm-ci,build-baseline,check-baseline,test-baseline,test-baseline-2}.log` in the programme folder.

### Reference (read only)
Angular repository at 9b6a76d (`.prime/tmp/30/angular`). Scenarios in `docs/MIGRATION_VALIDATION.md`:
- D1 `/reports` shows "Showing 30 of 30 findings"; default sort Severity ▼, ties by ID: first F-1001, last F-1030.
- D2 columns ID, Finding (title, then "asset · owner"), Severity badge, Status, Domain, CVSS (1 decimal), Discovered and Due Date (`dd MMM yyyy`); left border coloured by severity.
- D3 F-1001, F-1006, F-1013, F-1020 overdue (red date, "Overdue" tag); F-1017 (due 18 Nov 2026) not overdue.
- D17 CVSS ▲: F-1028 (2.4), F-1030 (2.7). D18 CVSS again ▼: F-1001 (9.8), F-1005 (9.4), F-1002 (9.1).
- D19 Finding ▲: F-1029 "Cookie missing Secure flag", then F-1011; last F-1008 "Weak TLS…".
- D20 Due Date ▲: F-1014, F-1018, F-1004. D21 ID twice: first F-1030.
- Unit tests to port: `core/services/finding-query.service.spec.ts` (7 specs: default filter, search across id/title/asset/owner/domain, severity and status filter, overdue only, default sort, CVSS descending, `nextSort` toggling).
- Not this card: filter controls and their URL (#31, D4-D16); finding detail drawer and row select (E scenarios); CSV export button (F). The query logic for search and filters is in this card (the card says so) and is exercised by the ported unit tests only, as no control drives it yet.

### Change map
Angular source (lines) -> Svelte target:
- `core/services/finding-query.service.ts` (79) -> `src/lib/core/services/finding-query.ts`, pure functions (`matchesSearch`, `filter`, `sort`, `apply`, `nextSort`, `DEFAULT_FILTER`, `DEFAULT_SORT`), `isOverdue` from `security-data.ts`. Types `FindingFilter`, `SortColumn`, `SortState`, `SEVERITY_RANK` already exist in `security.models.ts`.
- `finding-query.service.spec.ts` (61, 7 specs) -> `src/lib/core/services/finding-query.test.ts`.
- `features/reports/components/findings-table/*` (123) -> `src/lib/features/reports/FindingsTable.svelte` (headers with ▲/▼ and `aria-sort`, rows, overdue tag, empty state).
- `shared/components/status-badge/*` (30) -> `src/lib/shared/components/StatusBadge.svelte` (new). `SeverityBadge.svelte` and `truncate` exist from #27/#28.
- `shared/directives/severity-highlight.directive.ts` (27) -> the `sev-row` class and `data-severity` attribute on the row (and the CSS for the left border, from Angular's global styles if it lives there).
- `dd MMM yyyy` date: a small formatter beside `day-month.ts` in `src/lib/shared/format/` (same local-date parsing).
- `features/reports/reports.component.{html,ts,css}` (160), only the header, result count and table part -> `src/routes/reports/+page.svelte` (replaces the placeholder). Filter, export and drawer parts stay out.
- Entry point: `/reports`.
- Tests: unit tests above; acceptance tests under `tests/acceptance/card-30/`, rendering `/reports` in Chrome with the card-36/card-27 helpers, and clicking headers.

### Is it one slice (INVEST)
- Independent: on #27 only, merged.
- Negotiable: the card names what is shown, not how.
- Valuable: a person opens `/reports`, reads the register and sorts it.
- Estimable: eight scenarios and seven ported unit tests define done.
- Small: about 340 Angular lines map here, much of it verbatim CSS; about 300-350 authored Svelte lines plus tests, under the 400-line guide. Roadmap: 4 steps (query functions and ported specs; status badge and date format; table component; page wiring). One readable pull request.
- Testable: scenarios at `/reports`.

Judgement: one slice a person can try.

### Standing answers used
SA-1 (this file is not a "may change" item), SA-2 (existing tests unchanged), SA-3 (tooling is the agent's).

### Exit criteria
- Branch exists and is linked from the card: `card/30-findings-register-table`, pushed; linked in the Assess done comment.
- Application folder and test command on the card: repository root, `npm test`, in the done comment.
- Tests passing before the change: 100 of 100 on dbc0897, in the done comment.
- One slice: yes, judged above.

## Plan, the card lead, 2026-12-02

### Draft criteria (the person decides; asked on the card)
- AC1 `/reports` shows the heading "Security Reports" with its subtitle, "Showing 30 of 30 findings", and the default order Severity descending with ties by ID: first row F-1001, last row F-1030; the Severity header shows ▼ and the other headers ↕.
- AC2 Each row has, in order: ID; Finding (title cut to 48 characters, and "asset · owner" under it); severity badge; status badge; domain; CVSS to one decimal; Discovered and Due Date as `dd MMM yyyy`, the same in every time zone. The row's left border is coloured by severity.
- AC3 F-1001, F-1006, F-1013 and F-1020 show a red due date and an "Overdue" tag; F-1017 (due 18 Nov 2026) and every other row show neither.
- AC4 Clicking a header sorts by it ascending (▲) and clicking it again sorts descending (▼), and the header's `aria-sort` says so: CVSS gives F-1028, F-1030 first, then again F-1001, F-1005, F-1002; Finding gives F-1029 then F-1011 first and F-1008 last; Due Date gives F-1014, F-1018, F-1004; ID twice gives F-1030 first.
- AC5 Each of the seven Angular finding-query specs has a Svelte counterpart that passes (default filter, search across ID, title, asset, owner and domain, severity and status filter, overdue only, default sort, CVSS descending, header toggling); the table shows "No findings match the current filters." when it has no rows.
- AC6 The existing tests are unchanged and pass, the new tests pass, `npm run check` has no errors, the build succeeds, and the pipeline passes on the pull request.

### Design
- `src/lib/core/services/finding-query.ts`: pure functions ported line for line from `FindingQueryService` (`matchesSearch`, `filterFindings`, `sortFindings`, `applyQuery`, `nextSort`, `DEFAULT_FILTER`, `DEFAULT_SORT`); `isOverdue(f, config)` from `security-data.ts` replaces the injected service. Sorting keeps Angular's rule: rank for severity, number for CVSS, `localeCompare` on the string for the rest, ties by ID ascending, a new array returned.
- `src/lib/shared/format/day-month-year.ts`: `dd MMM yyyy` from a plain `yyyy-MM-dd` read as local parts, as `day-month.ts` does, so no time zone moves the day.
- `src/lib/shared/components/StatusBadge.svelte`: `<span class="status {STATUS_CLASSES[status]}"><span class="dot"></span>{status}</span>` with Angular's 13 lines of CSS.
- `src/lib/features/reports/FindingsTable.svelte`: props `findings`, `sort`, `onSortChange`; Angular's eight columns, `↕/▲/▼` indicator, `aria-sort`, `sorted` class, rows with `sev-row` and `data-severity` (global CSS already in `app.css`), `odd` class, overdue class and tag, empty-state row; Angular's 23 lines of CSS. Rows have no click handler yet (the drawer card adds selection).
- `src/routes/reports/+page.svelte`: header and subtitle, the shared `Panel`, the result count and the table; `sort` is `$state(DEFAULT_SORT)`, rows `$derived(applyQuery(securityData.findings, DEFAULT_FILTER, sort, config))`. The filter is fixed at the default until #31 adds controls and URL parameters; the Export CSV button and the drawer outlet are left to their cards.
- No new dependency, no chart or UI library.

### Roadmap
1. Query functions and the seven ported specs (`finding-query.test.ts`).
2. Date format and `StatusBadge` with unit tests.
3. `FindingsTable.svelte`.
4. Page wiring; acceptance tests AC1-AC4 under `tests/acceptance/card-30/` in Chrome (card-36 browser helper), written in Test design before steps 1-4.

### Fresh read
No Specialists in the brief, so no fresh reader was available; the lead re-read the design against the draft criteria in a later turn. Findings:
- AC4's title order depends on `localeCompare`; Chrome (acceptance) and Node (unit) both use ICU with the default locale, and Angular's expected order came from Chrome. Resolved: acceptance tests run in Chrome, as Angular's did.
- The Export CSV button sits in the page header in Angular; leaving it out changes the header until the CSV card. Asked as item 2.
- Row click does nothing until the drawer card; the cursor style stays as Angular's. Recorded, not asked (the drawer is its own card).
- Replacing the placeholder page: checked that no existing test pins its content (card-36 tests read only the tab title, sidebar and path of `/reports`), so SA-2 holds.

### Decisions taken
- Sort state lives in the page, not in the URL, as in Angular.
- Function names get a `Findings`/`Query` suffix where the bare Angular method name (`filter`, `sort`, `apply`) would shadow array methods in imports; behaviour unchanged.

### The person's answer (card comment "OK", 2026-12-02)
- Item 1: criteria AC1-AC6 as drafted above are the card's criteria (the person's).
- Item 2: the Export CSV button is left out of the page header until the CSV export card.

### Exit criteria
- Numbered criteria by a person: AC1-AC6, agreed by the person's "OK" on the card.
- Design and roadmap committed on `card/30-findings-register-table` (this file).
- Fresh-context helper: not available (no Specialists in the brief); the lead's later re-read stands in, every finding above resolved or answered. Gap recorded here and in the done comment.
