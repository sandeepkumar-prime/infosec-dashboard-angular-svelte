# Card #33: CSV export

## Assess (the card lead, 2026-12-03)

Verdict: proceed. A small, additive change: one pure service and one button on `/reports`; no dependency, framework or runtime change, nothing removed. (`prime:change-readiness`'s script was not run: it needs Python 3.12 and cannot run unattended here, see the programme's usage notes P-21; the verdict is the lead's own reading of the change.)

### Where the change lands (change map)

- Application folder: the repository root (SvelteKit, Node 24). Branch `card/33-csv-export` from main `c5f0239` (cards #29 toasts and #30 table, which this card depends on, are both merged).
- New: `src/lib/core/services/csv-export.ts` - port of Angular `src/app/core/services/csv-export.service.ts`: `CSV_COLUMNS`, `escape` (RFC 4180), `toCsv` (header + rows, joined with `\r\n`, no trailing line break, no BOM), `buildFileName(date = new Date())` (`security-findings-` + UTC `YYYY-MM-DD` + `.csv`), `download(findings)` (Blob `text/csv;charset=utf-8;`, a temporary `<a download>` clicked, URL revoked; returns the file name).
- New: unit tests porting `csv-export.service.spec.ts` (3 tests: header and rows, escaping, file name).
- Changed: `src/routes/reports/+page.svelte` - the `⭳ Export CSV` button (`btn btn-primary`) in the page header, as Angular `reports.component.html:6`, and `exportCsv()`: no rows - `notifications.show('No findings to export', 'error')`; else download the current `rows` (already filtered and sorted by `applyQuery`) and `notifications.show('Exported N findings to <file>', 'success')` (Angular `reports.component.ts:107-114`). The page's header comment that says the button comes with its own card is updated.
- Reused as is: `notifications` store and `Toast.svelte` (#29), `applyQuery`/`rows` (#30, #31), `.btn`/`.btn-primary` in `src/app.css`.
- Entry point: `/reports` page. Acceptance tests for the button run in headless Chrome via `tests/acceptance/card-36/browser.js`; a download can be captured with CDP `Browser.setDownloadBehavior` into a scratch folder.
- No existing test mentions the export button or the page header, so none should change.

### Commands and baseline

- `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest), as `.prime/facts.md` "Build and test". Clone at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/work` (path without `#`: Vite and Vitest fail on a `#` path).
- Baseline on main `c5f0239`, Node 24: `npm test` - 62 files, **224 of 224 tests pass** (107.8 s). Log: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/baseline-test.log` in the programme folder.

### Reference gates (Angular, read only, head `9b6a76d`)

Recorded in `.prime/facts.md`: Karma + Jasmine in Chrome, `*.spec.ts` (`karma.conf.js`); TypeScript not `strict` but `noImplicitReturns`, `noFallthroughCasesInSwitch`, Angular full template type check (`tsconfig.json`), run by `build:prod`; linting none; coverage thresholds none.

### Side-by-side (prime:evidence)

What it compares: for each filter x sort, the CSV the Angular app would write (Angular `FindingQueryService.apply` + `CsvExportService.toCsv` over Angular's mock data) against the CSV of the rows the Svelte `/reports` page feeds (Svelte `applyQuery` over Svelte's mock data) written with the same Angular writer. The Svelte app has no writer yet, so this proves the rows, their order and every exported field agree; the writer itself is a verbatim port checked by the 3 ported unit tests and the acceptance tests in Build.

- Inputs: 120 (6 filters - none (F1), Critical (F4), search `zzz` (F5), search `a`, status Open, overdue only - x 10 columns x 2 directions).
- Differences: **0**. Row counts at the default sort: 30, 5, 0, 29, 15, 4 on both sides.
- F2/F3 checked in the reference output: header `ID,Title,Severity,Status,Domain,Asset,Owner,CVSS,Discovered On,Due Date`, row `F-1001,Remote code execution in Apache Struts,Critical,Open,Application Security,web-app-07,Priya Sharma,9.8,2026-10-28,2026-11-11`.
- F6: no mock finding has a comma, quote or line break, so the quoting path is only reached by the unit test (`escape`); the full export has 0 quoted rows.
- Sensitivity: the same run with one Svelte finding's owner changed to `Priya, Sharma` gives 100 differences (every input with F-1001 in its rows), so the comparison sees a one-field change.
- Script and output (programme folder): `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/sbs/` - `sbs.test.ts`, `vitest.config.js`, `angular-core-stub.js` (stubs `@angular/core`'s `Injectable` only), `sbs-result.txt`, `f1-old.csv`. Run: `npm exec --prefix <work> -- vitest run --root <sbs> --config <sbs>/vitest.config.js`.

### Slice

One slice a person can try: open `/reports`, click Export CSV, open the file; filter to nothing and see the red toast. About 120 lines of source and tests, well under the 400-line limit; one pull request. No split.

### Decisions for Plan (each with the proposed default)

1. File name date: Angular uses the machine's real clock (`new Date()`), not the fixed reference date 2026-11-18, and takes the UTC day (`toISOString`), so east of UTC just after midnight the name carries yesterday's date. Default: as Angular (real clock, UTC day).
2. File contents: no byte-order mark, `\r\n` between lines and none after the last, CVSS with one decimal, dates as stored (`YYYY-MM-DD`). Default: as Angular, byte for byte.
3. Toast texts: `Exported N findings to security-findings-<today>.csv` (green) and `No findings to export` (red, no download). Default: as Angular, word for word.
4. Button: label `⭳ Export CSV`, primary style, right of the page title, always enabled (an empty result gives the red toast rather than a disabled button). Default: as Angular.

## Checkpoint (the card lead, 2026-12-03)

- Learned: see Assess above; the change is the port of one Angular service and one button, rows already match the reference (0 of 120 differences).
- Decided: one slice; base is main `c5f0239`; clone at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/work` on `card/33-csv-export`.
- Open: Plan is full (card #32, limit 1), so the card waits in Ready to plan; the claim is released so another lead can take it.
- Next step: when Plan has room, move the card to Plan and ask one question: the four "Decisions for Plan" above folded into the as-Angular default, the numbered criteria (F1-F6, the 3 ported unit tests, `npm run check` and the build as the reference's type check, existing tests unchanged and passing), and the consequence mark (default `contained`: browser-only download of mock data, no data, security, money or other teams' code).

### Notes and risks

- Open pull requests #53 (card #46) and #60 (card #49) change the shared browser helper; if they merge first, this card's tests use the new helper. Per the pin cascade seen before (usage note P-46), this card's "existing tests unchanged" test should pin test files only, not shared helpers.

## Plan, the card lead, 2026-12-03

Plan had room (no card in Plan); the card was claimed and moved Ready to plan -> Plan by hand with `gh` (no move script into a working stage). Branch `card/33-csv-export`, clone `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/work` (the brief's `#` worktree in the programme folder was not used: no remote there, and Vite fails on `#` paths).

### Proposed criteria (drafts; the person's answer decides them)

Not yet the person's. They become the criteria only on the person's answer, and are then copied word for word onto the card's description.

- AC1 On `/reports` with no filters, clicking "⭳ Export CSV" downloads `security-findings-<today>.csv` (today: the UTC day of the machine's clock) holding the header and 30 rows in the table's current order, and a green toast says "Exported 30 findings to security-findings-<today>.csv" (F1).
- AC2 The file's first line is `ID,Title,Severity,Status,Domain,Asset,Owner,CVSS,Discovered On,Due Date`, the F-1001 row is `F-1001,Remote code execution in Apache Struts,Critical,Open,Application Security,web-app-07,Priya Sharma,9.8,2026-10-28,2026-11-11`, lines end with CR LF with none after the last, and there is no byte-order mark (F2, F3).
- AC3 With Severity = Critical the file holds the 5 Critical rows only; after a click on a column header the file's rows follow the table's new order (F4).
- AC4 With search `zzz`, clicking Export CSV downloads nothing and shows a red toast "No findings to export" (F5).
- AC5 The Angular service's three unit tests have Svelte counterparts that pass: header plus one row per finding, commas and quotes escaped per RFC 4180, and the dated file name (F6).
- AC6 The button reads "⭳ Export CSV", has the primary button style, sits at the right of the page title, and is always enabled.
- AC7 The app builds and type-checks (`npm run check`, standing for the reference's type check in `tsconfig.json`, run by `build:prod`); the existing tests are unchanged and pass, and the new tests pass, in the pipeline on Node 24.

Reference gates (`.prime/facts.md`): test runner Karma/Jasmine (`karma.conf.js`) - carried over as Vitest, the programme's runner, by AC5; type checking (`tsconfig.json`) - AC7; linting - none in the reference, not carried over; coverage thresholds - none in the reference (`karma.conf.js`), not carried over.

Consequence (proposed, to be confirmed): contained - a browser-only download of mock data; no stored data, security, money or other teams' code.

### Design

A verbatim port of Angular `CsvExportService` as pure functions, and one button on `/reports`.

- `src/lib/core/services/csv-export.ts`: `CSV_COLUMNS`, `escape`, `toCsv`, `buildFileName(date = new Date())`, `download(findings)`, the same bodies as Angular `csv-export.service.ts` (no class: the programme keeps logic in services and pure functions, as `finding-query.ts` does). `download` builds the Blob (`text/csv;charset=utf-8;`), clicks a temporary `<a download>`, revokes the URL and returns the file name.
- `src/routes/reports/+page.svelte`: in `.page-header`, after the title block, `<button type="button" class="btn btn-primary" onclick={exportCsv}>⭳ Export CSV</button>`; `exportCsv()` as Angular `reports.component.ts:107-114`: no rows -> `notifications.show('No findings to export', 'error')` and return; else `const name = download(rows)` and `notifications.show(\`Exported ${rows.length} findings to ${name}\`, 'success')`. `rows` is the page's existing `$derived(applyQuery(...))`, so the export is exactly what the table shows. The header comment's "The Export CSV button ... come with their own cards" is updated. `.page-header` already lays its children out with space between (check in Build against `app.css`; add nothing if it already places the button right).
- Nothing else changes: the toast store and `Toast.svelte` (#29), `applyQuery` (#30, #31) and `.btn-primary` are used as they are.

### Roadmap

Test design (tests committed before any build):
1. `tests/acceptance/card-33/` with one file per criterion, names starting `AC1-` ... `AC7-`, and a helper `export.js` that reuses `card-36/browser.js` (`openApp`, `Page.send`) unchanged. A download is captured with CDP `Browser.setDownloadBehavior` (`behavior: 'allowAndName'` or `allow`, `downloadPath` in an `mkdtemp` folder, `eventsEnabled: true`), waiting for the file to appear; probe first whether the page-target socket accepts the Browser domain, and fall back to the deprecated `Page.setDownloadBehavior` if not. The file is read as bytes, so AC2's CR LF and no-BOM checks see the real file.
2. "Today" in AC1: the test takes the UTC date just before and just after the click and accepts either, so a run across midnight UTC does not fail.
3. AC4 waits a fixed short time after the click and asserts the download folder is empty and the red toast shows.
4. AC5: `src/lib/core/services/csv-export.test.ts`, the three Angular specs ported one to one (mock data from `../data/mock-security-data`).
5. AC7: the pin of existing tests pins test files only (`tests/acceptance/**/*.test.*` and `src/**/*.test.ts` as on main), not shared helpers (P-46), plus the build and `npm run check`.
6. Check the new browser tests against the Angular reference app as well where they can run there (the reference build in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-34/angular-ref`), so a test that cannot pass even on Angular is found before Build (lesson of card #32, usage note P-64). If it cannot be run, say so in the card file.
7. Red run: locally and in the pipeline on the test commit, the new tests fail because the button and module are missing; open the draft pull request.

Build:
8. Add `csv-export.ts`; run AC5.
9. Add the button and `exportCsv()` to `/reports`, update the header comment; run AC1-AC4, AC6.
10. `npm run build`, `npm run check`, `npm test`; push; the pipeline on the latest commit passes with the acceptance tests unchanged; mark the pull request ready.

### Decisions taken (the lead's own, SA-3)

- Pure functions rather than a class: matches `finding-query.ts` and the local rule "business logic in services and pure functions".
- Download captured via CDP into a temporary folder rather than by stubbing `URL.createObjectURL` in the page: it proves a file is really written, with its bytes.
- Merge order: card #32 (drawer) also edits `src/routes/reports/+page.svelte`. Whichever merges second rebases its branch by merging main (no history rewrite); the edits touch different parts of the page (header vs. table).

### Fresh read of the design

No Specialists in the brief, so no helper with fresh context could be started (usage note P-26). The lead re-read this section against the criteria and the Angular sources in a later turn. Findings, each resolved:

1. The Angular button has `type="button"` (`reports.component.html:6`); the design left it out. Resolved: the Svelte button is `<button type="button" class="btn btn-primary" onclick={exportCsv}>⭳ Export CSV</button>`.
2. AC6's "at the right of the page title": `.page-header` in `src/app.css:48-55` is `display: flex; justify-content: space-between`, so a second child sits at the right with no new CSS. Resolved: no style change.
3. AC5's mock data import: the Svelte file is `src/lib/core/data/mock-security-data.ts` (imported as `../data/mock-security-data`, as `security-data.ts` does). Resolved: the ported spec imports it that way.
4. `download` revokes the object URL right after `click()`, as Angular does; a browser could in principle cancel the download. Kept as Angular (behaviour to keep); roadmap step 6 runs the download test on the Angular app too, so a capture problem shows on both sides before Build.
5. `rows` is a Svelte `$derived` array whose items are reactive proxies; `toCsv` only reads fields, so the bytes are the same. Resolved: no copy needed; AC2 checks the bytes.
6. Every proposed criterion maps to a test (AC1-AC6) or the pipeline and the diff (AC7); none depends on an open answer, and AC7 counts no tests. No finding open.

### Where Plan stands

- Design, roadmap and fresh read: committed on `card/33-csv-export`.
- Open: the person's answer on the Plan question (the four as-Angular choices of Assess, criteria AC1-AC7 as drafted above, consequence `contained`). The card is parked in Plan, labelled `blocked`, and its Owning agent cleared so the next run can take it (usage note P-59).
- Next step on the answer: copy the criteria word for word onto the card's description, write the `Consequence:` line here, commit, `prime-done` Plan -> Ready for test design, then Test design from roadmap step 1.

### Plan close-out (the card lead, 2026-12-03)

- The person answered "OK" (all defaults): CSV export behaves exactly as the Angular app (file name from the machine's clock, UTC day; bytes with no BOM, CR LF, none after the last line; toast texts; always-enabled button); criteria AC1-AC7 as drafted; consequence contained, one verifier.
- AC1-AC7 copied word for word onto the card's description, with the line `Consequence: contained`.

Consequence: contained

Exit criteria:
- Numbered criteria written by a person are on the card: AC1-AC7, agreed by the person's answer, on the card's description.
- The design and roadmap are committed on the card's branch: sections Design and Roadmap above.
- A helper with fresh context read the design: not possible (no specialists can be started from this run, usage note P-26); the lead's own later re-read is recorded under "Fresh read of the design", every finding resolved. Gap recorded here and in the done comment.
- Main `d41b506` (card #46's helper change to `tests/acceptance/card-36/browser.js`, which this card's tests reuse) merged into the branch before Test design; no conflict.

## Test design, the card lead, 2026-12-03

Tests in `tests/acceptance/card-33/`, written before any build, on main `d41b506` merged into the branch:

| Criterion | Test file | Cases |
|---|---|---|
| AC1 | `AC1-export-all-rows.test.js` | AC1.1 file name (UTC day before or after the click) and 30 rows in table order; AC1.2 green toast naming count and file |
| AC2 | `AC2-file-bytes.test.js` | AC2.1 header; AC2.2 F-1001 row; AC2.3 CR LF, no bare LF, none after the last line; AC2.4 no byte-order mark (first bytes `ID,`) |
| AC3 | `AC3-filter-and-sort-followed.test.js` | AC3.1 Critical gives F-1001..F-1005; AC3.2 CVSS header click, file follows the table; AC3.3 Critical plus Due Date click |
| AC4 | `AC4-nothing-to-export.test.js` | AC4.1 search `zzz`: red toast, no .csv after 2 s |
| AC5 | `AC5-ported-csv-export-specs.test.js` | AC5.1-AC5.3, the three Angular specs with the same expected values |
| AC6 | `AC6-export-button.test.js` | AC6.1 text, `type="button"`, `btn btn-primary`, navy on white; AC6.2 in the page header, right of the title, at the header's right edge; AC6.3 enabled with all rows, a filter, and no rows |
| AC7 | `AC7-builds-existing-tests-unchanged.test.js` | AC7.1 the 67 existing test files pinned (blob ids on `d41b506`, test files only, no helpers, per usage note P-46); AC7.2 the pipeline runs `npm ci`, build, `npm run check`, `npm test` on Node 24 (`.nvmrc`); AC7.3 a test file per AC1-AC6. Build and type-check pass is read from the pipeline |

Helper `export.js` reuses cards #29, #30, #31 and #36's helpers unchanged. Downloads are captured with CDP `Browser.setDownloadBehavior` (accepted on the page socket; `Page.setDownloadBehavior` as fallback) into a fresh temporary folder, and read as bytes.

### Runs

- Red run on Svelte (test commit, locally, Node 24): 16 failed, 3 passed (AC7.1-AC7.3) of 19. Each failure is the missing button (`a "⭳ Export CSV" button in the page header`) or the missing module `src/lib/core/services/csv-export.ts`; none is a setup error. Log: programme folder `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/plan/red-run.json`.
- Same browser tests against the Angular reference (`CARD33_APP_DIR` set to the reference build `.prime/tmp/32-verifier-1/angular/dist/securescope-360`): **13 of 13 pass** (AC1-AC4, AC6). So every browser test can pass on the app being copied, and fails on Svelte only for the missing feature (lesson of card #32, usage note P-64). Log: `.../plan/angular-run.json`. This doubles as the sensitivity check: the same tests tell the reference (has the feature) from the Svelte app (has not).
- AC5 was not run on Angular: it is the Angular spec itself, ported line for line.

### Found while checking against Angular

- In one Angular run, headless Chrome put a stray `downloads.html` (a growing `downloads.html (1).crdownload`, 10 MB after 2 s) into the download folder during AC3.3, beside the right CSV and the right toast. It is not the export's file and its source is unknown (not the page's `<a download>`, whose file and toast were correct). The helper therefore counts only `.csv` files; AC1 still checks the one CSV's exact name, and AC4 checks no CSV is written. To watch in Build: whether it shows on Svelte too.

### Decisions (the lead's own)

- AC5's ported specs live in `tests/acceptance/card-33/` (named `AC5-...`), as card #30's ported specs do, so the test name starts with the criterion number; the roadmap's `src/lib/core/services/csv-export.test.ts` is not used.
- AC3.2 uses the CVSS header (changes the order of all 30 rows); AC3.3 adds a filter plus a sort.

### Exit criteria

- Every criterion has an acceptance test whose name starts with its number: the table above.
- Tests committed before any build, draft pull request linked: see the done comment and the commit below.
- Pipeline on that commit shows the new tests failing: see "Pipeline on the test commit" below.

### Pipeline on the test commit

- Commit `dde842f`, draft pull request https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/63, run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47159104867: failed as expected. 6 test files failed, 65 passed (71); the 16 failed tests are exactly card #33's AC1-AC6 cases, each for the missing button (10, plus 3 more on the button's absence) or the missing `csv-export.ts` (3). AC7 and every existing test passed.

## Build, the card lead, 2026-12-03

Commit `eab7d0a`: `src/lib/core/services/csv-export.ts` (Angular `CsvExportService` as pure functions, same bodies, revoke right after the click as Angular) and, in `src/routes/reports/+page.svelte`, the `<button type="button" class="btn btn-primary">⭳ Export CSV</button>` in `.page-header` and `exportCsv()` as Angular `reports.component.ts:107-114`; the header comment updated. No CSS change (`.page-header` is already flex, space-between).

### Proof

- Pipeline on `eab7d0a`: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47159998419 - success: build, `svelte-check found 0 errors and 0 warnings`, 71 of 71 test files, **249 of 249 tests** (224 at baseline + 6 card #46 tests from main + 19 new). Log: programme folder `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/plan/pipeline-green.log`.
- Acceptance tests unchanged since the test commit: `git diff dde842f eab7d0a -- tests` is empty.
- Locally on the same source, Node 24: card #33's 19 of 19 pass (`plan/green-run.json`); `npm run check` 0 errors; `npm run build` done. Full local suite 244 of 246: two unrelated browser tests timed out under load (card #27 AC6.2 hover, card #31 AC3.4 page load); both pass when rerun alone (`plan/rerun-two.json`), and both pass in the pipeline. The known slow-machine timing risk, not this change.
- Side-by-side with the Svelte writer now in place (`sbs/sbs2.test.ts`, `sbs/sbs2-result.txt`): Angular `apply` + `toCsv` against Svelte `applyQuery` + Svelte `toCsv`, 120 filter x sort inputs, **0 differences**; sensitivity (one owner changed to `Priya, Sharma`) gives 100.
- Browser tests on the Angular reference: 13 of 13 (Test design above).

| Criterion | Proof |
|---|---|
| AC1 | AC1.1, AC1.2 pass in run 47159998419 |
| AC2 | AC2.1-AC2.4 pass |
| AC3 | AC3.1-AC3.3 pass |
| AC4 | AC4.1 passes |
| AC5 | AC5.1-AC5.3 pass |
| AC6 | AC6.1-AC6.3 pass |
| AC7 | the run itself (build, check, all tests on Node 24 via `.nvmrc`) and AC7.1-AC7.3 |

### Notes

- The stray `downloads.html` seen once against Angular did not show in the Svelte runs (the helper would have ignored it anyway; AC1 checks there is exactly one CSV).
- Card #32 also edits `src/routes/reports/+page.svelte`; whichever merges second merges main into its branch.
- The brief's worktree path (with `#`, in the programme folder) was not used: that repository has no remote and Vite fails on `#` paths; the clone `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-33/work` was used, as in Assess.
