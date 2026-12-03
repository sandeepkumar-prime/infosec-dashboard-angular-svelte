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

## Test design, the card lead, 2026-12-02

### Acceptance tests (`tests/acceptance/card-30/`)
| Criterion | Test file | Tests |
|---|---|---|
| AC1 | `AC1-count-and-default-order.test.js` (Chrome) | AC1.1 heading and subtitle; AC1.2 "Showing 30 of 30 findings", 30 rows; AC1.3 order F-1001 ... F-1030, severity then ID; AC1.4 headers, Severity ▼ "descending", others ↕ "none" |
| AC2 | `AC2-row-contents.test.js` (Chrome) | AC2.1 ID, title cut to 48, "asset · owner", domain, CVSS one decimal for all 30; AC2.2 severity and status badges with Angular's classes; AC2.3 F-1001 exactly; AC2.4 dates `dd MMM yyyy` in Los Angeles, Tokyo, Kiritimati; AC2.5 4px left border in the severity colour |
| AC3 | `AC3-overdue-rows.test.js` (Chrome) | AC3.1 exactly F-1001, F-1006, F-1013, F-1020 tagged; AC3.2 only those red with `overdue`; AC3.3 F-1017 neither |
| AC4 | `AC4-header-sorting.test.js` (Chrome, real mouse clicks) | AC4.1 CVSS ▲ F-1028, F-1030; AC4.2 CVSS ▼ F-1001, F-1005, F-1002; AC4.3 Finding F-1029, F-1011 ... F-1008; AC4.4 Due Date F-1014, F-1018, F-1004; AC4.5 ID twice F-1030 first; AC4.6 Severity (active) toggles to ▲ |
| AC5 | `AC5-ported-finding-query-specs.test.js`, `AC5-empty-state.dom.test.js` (jsdom) | AC5.1-AC5.7 the seven Angular specs, same values; AC5.8 applyQuery and a new array; AC5.10 tie-break by ID on reversed input; AC5.9 empty table message across 8 columns |
| AC6 | `AC6-builds-existing-tests-unchanged.test.js` | AC6.1 39 existing test files and helpers unchanged (blob ids at dbc0897); AC6.2 pipeline runs `npm ci`, build, check, test. The rest of AC6 is read from the pipeline on the pull request |

Every criterion has a test; every test names its criterion. Helper: `reports.js` (uses card #36's browser and card #27's `closeApp`).

### Before the build
- Local, tests only (1ebcd51): card-30 node project 28 failed, 2 passed (AC6); jsdom AC5.9 failed. Every failure is the missing page, module or component (log `.prime/tmp/30/td-red.log`, `td-red-dom.log`).
- Test fix f61e9a5 (still in Test design, before any build commit): AC2.2 compared the status badge's whole class list, so Svelte's scoping class `svelte-xxxx` failed it; it now reads only `status*` classes, as AC2.2 already did for `badge*`.
- Test added 195e48d after a sensitivity check: removing the ID tie-break survived AC5.1-AC5.8 (the mock data is in ID order and the sort is stable). AC5.10 sorts reversed input; with the tie-break removed it fails (KILLED).
- Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/50

### Sensitivity checks (`prime-sensitivity`, records beside the scratch logs)
- ID tie-break removed in `finding-query.ts`: KILLED by AC5.10 (`.prime/tmp/30/sens-tiebreak.json`).
- Overdue tag removed in `FindingsTable.svelte`: KILLED by AC3.1 (`.prime/tmp/30/sens-overdue-tag.json`).

### Pipeline on the tests commit
- 195e48d, run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46879069002: failure. Test files 6 failed, 33 passed; the six failed files are exactly card-30's AC1-AC5 files (AC6 passes, as it should before the build). Runs on 1ebcd51 and f61e9a5 were cancelled by the workflow's concurrency rule when the next commit was pushed.

### Exit criteria
- Every criterion has an acceptance test whose name starts with its number: yes (table above).
- Tests committed before any build (1ebcd51, f61e9a5, 195e48d; no source change yet), draft pull request #50 linked.
- Pipeline on that commit shows the new tests failing: run 46879069002 above.

## Build, the card lead, 2026-12-02

### What was built (e49a7d3, 286 lines added in 7 files)
- `src/lib/core/services/finding-query.ts`: Angular's `FindingQueryService` as pure functions (`matchesSearch`, `filterFindings`, `sortFindings`, `applyQuery`, `nextSort`, `DEFAULT_FILTER`, `DEFAULT_SORT`); overdue via `isOverdue(f, config)`.
- `src/lib/shared/format/day-month-year.ts` (+ unit test): `dd MMM yyyy` from the date's parts, so no time zone moves the day.
- `src/lib/shared/components/StatusBadge.svelte`: Angular's status badge and CSS.
- `src/lib/features/reports/FindingsTable.svelte`: eight columns, ↕/▲/▼, `aria-sort`, `sorted`, `sev-row` with `data-severity`, odd rows, overdue class and tag, empty state; Angular's CSS less the `selected` row (drawer card).
- `src/routes/reports/+page.svelte`: header and subtitle (no Export CSV, the person's answer), panel, "Showing N of M findings", table; sort in page state, filter fixed at default until #31.

### Proof
- Acceptance tests unchanged since 195e48d (`git diff 195e48d e49a7d3 -- tests` is empty).
- Pipeline on e49a7d3: success, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46879820963 - 40 test files, 134 of 134 tests pass (100 before the card + 34 new), svelte-check 0 errors 0 warnings, build succeeds.
- Local on e49a7d3 (Node v24.22.3): build succeeds, `npm test` 134 of 134, `npm run check` 0 errors (logs `.prime/tmp/30/build-*.log`).

| Criterion | Evidence |
|---|---|
| AC1 | AC1.1-AC1.4 pass in the pipeline run above |
| AC2 | AC2.1-AC2.5 pass (dates checked in three time zones) |
| AC3 | AC3.1-AC3.3 pass; sensitivity: tag removed, AC3.1 fails |
| AC4 | AC4.1-AC4.6 pass (real mouse clicks in Chrome) |
| AC5 | AC5.1-AC5.10 pass; sensitivity: tie-break removed, AC5.10 fails |
| AC6 | AC6.1-AC6.2 pass; pipeline run green |

### Not covered, on purpose
- No side-by-side run against the Angular app on this card: the expected values are MIGRATION_VALIDATION.md's D1-D3, D17-D21 recorded from Angular; Verify runs the side-by-side.
- Rows are not clickable yet (drawer card); the filter controls are #31.

## Build after Verify's send-back, the card lead, 2026-12-02

Verify (Tess SEND_BACK, Scully ACCEPT; combined SEND_BACK) asked for: main merged and the AC6 pin updated, a fresh pipeline run; the row tooltip and the space before the Overdue tag; tests for domain search and the 18 Nov overdue day. Each is done:

| Finding | What was done | Proof |
|---|---|---|
| Green run was on old main dbc0897; AC6.1 fails on main e735fd7 | main e735fd7 merged (9ad9263). AC6.1 pins card-28's `AC6-panel-layout.test.js` at main's blob 18678ad (card #29 changed it with the person's answer) and now pins card #29's eight test files too | AC6.1 passes locally on the merged tree; pipeline below |
| Row tooltip missing | `title="<Severity> severity"` on each row (Angular's severity-highlight directive) | new AC2.6, red before the fix (adc6c50), green after (ddb2f08) |
| No space before Overdue | a space before the tag, so the cell reads "11 Nov 2026 Overdue" | new AC2.7, red before, green after |
| Search without domain survived | new AC5.11: "endpoint security" matches only the domain field | mutant (domain dropped) KILLED |
| Overdue counting the due day survived | new AC5.12: F-1017 (due 18 Nov) left out, in when due 17 Nov, out when 19 Nov | mutant (`<=`) KILLED |

Acceptance tests: the earlier card-30 tests are unchanged except AC6.1's pin list (a pin moved to main's accepted version and eight pins added; nothing loosened). AC2.6, AC2.7, AC5.11 and AC5.12 are new, in new files, committed before the fix.

Local on ddb2f08 (Node v24.22.3): `npm test` 49 files, 163 of 163; `npm run check` 0 errors 0 warnings; `npm run build` succeeds (logs `.prime/tmp/30/sendback-{red,sens,test,check,build}.log`).

Pipeline on 73fe0b8 (merged onto main e735fd7): success, run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46918528401, 163 of 163.

## Build after card #42 merged, Ripley (card lead), 2026-12-02

The person moved the card back to Ready to build before Review (answer OK, 2026-12-02): card #42 merged to main as PR #45 (32f746b) and changed the shared browser helpers and the pin lines of cards #27, #28 and #29. Asked: merge main, refresh only the pins in AC6 that #42 moved, rerun the pipeline.

| What | Done | Proof |
|---|---|---|
| Merge main | origin/main 32f746b merged (b5c3971), no conflicts | `git log` on the branch |
| Pins #42 moved | AC6.1 now pins main 32f746b's blobs of exactly the five pinned files #42 changed: `card-36/browser.js` (e11bd51), `card-27/dashboard.js` (1613f3b), `card-27/AC8-...` (f04812a), `card-28/AC7-...` (ad030b0), `card-29/AC6-...` (0582fe6). No pin added or removed; card #42's own tests are not pinned (not asked) | `git diff 73fe0b8 be26440 -- tests/acceptance/card-30 src`: only the AC6 test, 5 ids and the comment |
| Rest of card-30's tests and source | unchanged since 73fe0b8 | same diff |

Local on be26440 (Node 24): `npm test` 53 files, 173 of 173 (`.prime/tmp/30/main42-test.json`); `npm run check` 0 errors 0 warnings; `npm run build` succeeds. Card-30's own tests alone: 9 files, 36 of 36.

Flake seen: four full local runs on the branch, two green (173 of 173) and two with one failure, each in card #42's AC2.1 (`card-42/AC2-profile-removal-retried.test.js`: its stub writer, which writes for only 1 s, made 20 and 30 entries of the 50 it waits for); that file passes alone. Main 32f746b in a scratch worktree (`.prime/tmp/30/main42`): three full runs, all green (135 of 135). Card #30 adds nine test files, most of them driving Chrome, so the full run is busier and the writer more often starved. Card-30 does not touch that test or its helper; SA-2 keeps existing tests unchanged, so it is left as it is. Raised as a Risk comment on the card.

Gap, pipeline: no GitHub Actions run started for be26440, 69b4549 or an empty retrigger commit 77d9c76 (pushed 16:10-16:16 UTC; by 16:25 still none, no queued run, Actions enabled on the repository). The last pipeline run on the branch is 46918528401 on 73fe0b8 (green, 163 of 163). The exit criterion "pipeline on the latest commit passes" is therefore not shown; the reviewer or verifier should read the run on the PR head once Actions starts it.

Gap: the brief named the programme folder as code repository and asked for a worktree there; the code is the Svelte repository and Vite fails under a `#` path (facts.md), so the existing clone `.prime/tmp/30/work` was reused, as on earlier stages.
