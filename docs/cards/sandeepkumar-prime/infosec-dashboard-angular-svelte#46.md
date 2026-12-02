# Card #46: Stop browser tests failing when many Chromes start at once

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/46
Risk: #44 (person's answer: mitigate with one small fix card). Builds on #42 (PR #45, open, waiting for accept).

## Assess, the card lead, 2026-12-02

### Where the work happens
- Branch: `card/46-parallel-chrome-startup`, cut from `card/42-browser-helper-chrome-exit` at 08d61e7 (card #42's head, which already holds main e735fd7 with card #29). Card #46 changes the same helper and must merge after #42, so it starts from #42's helper. When #42 merges, main is merged into this branch.
- Checkout path: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/work` (no `#` in the path: Vite and Vitest fail there, see `.prime/facts.md`).
- Application folder: the repository root (SvelteKit app, Node 24 from `.nvmrc`).
- Test command: `npm test` (Vitest, `vitest run`). Full pipeline: `npm ci`, `npm run build`, `npm run check`, `npm test` (`.github/workflows/ci.yml`, job `build-and-test`, ubuntu-latest, 15-minute timeout).

### Tests before the change
`npm test` on 08d61e7, macOS, Node 24.22.3: **43 of 43 test files, 135 of 135 tests pass**, 63 s. Card #42's last pipeline on the same commit: 135 of 135 (its Verify comment). Log kept in the scratch folder (`test-before.log`).

### Change map
- `tests/acceptance/card-36/browser.js`, `openApp()`: each call builds the app in a copy (`buildInCopy`, a full `vite build`), serves it, spawns its own headless Chrome and waits **20 s** for `DevToolsActivePort` (line 167), then 10 s for a page target. This 20 s wait is the failure the card names.
- Callers: 24 test files call `openApp()` (card-27 AC1-AC6, card-28 AC1-AC6, card-29 AC1-AC5, card-36 AC1-AC6, card-42 AC1). Vitest runs files in parallel (default workers, `vite.config.js`, project `node`), so up to one Chrome and one `vite build` per worker start together.
- `tests/acceptance/kit-build.js`: `buildInCopy`, `serve`, `chromePath`, `renderedDom` (a second, one-shot Chrome use with `--dump-dom`, 45 s timeout; used by card #35 tests).
- `vite.config.js`: test projects, `testTimeout: 60000`. Places a concurrency limit could live (Vitest `maxWorkers`/`fileParallelism`), at a cost in pipeline time.
- Entry point to try it: `npm test` locally and the pipeline on the pull request; the flake shows only under load (pipeline run 46797870987, attempt 1 failed on Chrome start-up, the rerun passed).

### Constraint the plan must settle
`browser.js` and `kit-build.js` are pinned by git blob id in the "existing tests unchanged" tests of cards #27 (AC8), #28 (AC7), #29 (AC6), #36 (AC8, `kit-build.js`) and #42 (AC4). Standing answer SA-2: existing tests stay unchanged. Changing `browser.js` therefore breaks four pins, as it did on card #42, where the person allowed exactly those pins to follow (answer of 2026-12-02). A fix that leaves both helpers untouched (for example only `vite.config.js`, or a new module the helper does not import) avoids the pins but is harder to keep fast. Plan asks the person which, with a default, together with the criteria.

Related: risk #48 (the shared test server answers after its files are deleted) is in the same `close()` path; it is not this card's work.

### Exit criteria
- Branch exists and is linked from the card: pushed to origin, linked in the Assess done comment.
- Application folder and test command on the card: above, and in the done comment.
- Tests passing before the change: 135 of 135, above.
- One slice a person can try: yes. One helper (and possibly the test configuration), well under the slice size limits in `.prime/facts.md`; a person tries it by running `npm test` or the pipeline and seeing no Chrome start-up failures, with the same test count and about the same duration.

### Decisions taken
- Branch from card #42's head rather than main, because the card builds on #42's helper and must merge after it.
- Checkout path without `#`, as the standing fact says; the brief's scratch folder name contains `#`.

### The failure, reproduced from the record
`gh run view 46797870987 --attempt 1 --log-failed`: card-28 AC2 and AC3 (and others) fail with `Error: Timed out waiting for Chrome` at 02:50:24, about 70 s into `npm test` on ubuntu-latest (2 CPUs). The rerun (attempt 2) passed. Locally (macOS, more cores) the flake did not show in one run.

### Gaps
- None for Assess. Reproducing the flake on demand (for the red run in Test design) needs load; Plan decides how (for example running the browser files with more workers than CPUs, or a lowered start-up wait in a test-only copy).

## Plan, the card lead, 2026-12-02 (waiting on the person's criteria)

### Proposed criteria (the person's to write or accept)
- AC1 No browser test fails because Chrome is slow to start: a load test that starts more browser sessions at once than the machine has CPUs (at least as many as the 24 browser test files) sees every one reach a page, on the pipeline's runner.
- AC2 Every existing test keeps its expected results: the same test files and tests as before the change all pass (135 of 135 on 08d61e7), none edited apart from the pins in item 2 of the question.
- AC3 The pipeline stays about as fast: the full pipeline run on the card's last commit takes at most 30 s longer than card #42's green run 46885412553 on 08d61e7 (92 s).

### Question items (asked on the card)
1. The criteria above. Default: as written.
2. The pins: changing `tests/acceptance/card-36/browser.js` breaks the blob-id pins in cards #27 AC8, #28 AC7, #29 AC6 and #42 AC4 (SA-2 says existing tests stay unchanged). Choices: (a) allow exactly those pins of `browser.js` to follow, as the person allowed on card #42; (b) leave both helpers untouched and limit parallel browser files from `vite.config.js` only, likely slower and against AC3. Default (a).
