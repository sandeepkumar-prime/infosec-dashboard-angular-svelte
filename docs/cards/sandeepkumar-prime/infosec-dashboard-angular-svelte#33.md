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
