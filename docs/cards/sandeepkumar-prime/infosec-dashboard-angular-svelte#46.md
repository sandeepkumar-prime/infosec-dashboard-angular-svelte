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

## Plan (continued), the card lead, 2026-12-02

### The person's answer
"OK" (comment of 2026-12-02 16:03 on the card) to both items. So:
- Criteria, copied onto the card's description word for word from the question: **AC1** a load test starting more browser sessions than CPUs (at least 24) sees every one reach a page on the pipeline runner; **AC2** all 135 existing tests pass unchanged; **AC3** the pipeline takes at most 30 s longer than today's 92 s. The fuller wording drafted above is how this file reads them.
- Pins: exactly the pins of `browser.js` in cards #27 AC8, #28 AC7, #29 AC6 and #42 AC4 may follow the changed helper. Nothing else in an existing test changes.

### Base brought up to date
Card #42 merged (PR #45, 16:01). `origin/main` (32f746b) merged into the branch (f262d8d, a merge, no rewrite); the only difference from #42's head 08d61e7 is this card file, so the 135-test baseline stands.

### Design
Cause: `openApp()` spawns Chrome and gives it 20 s to write `DevToolsActivePort`, while other workers run `vite build` and their own Chromes on a 4-CPU runner. The 20 s clock includes time spent queuing for CPU behind everyone else.
Fix, all inside `tests/acceptance/card-36/browser.js` (no new dependency, `kit-build.js` untouched):
1. **A start-up gate across workers.** Vitest runs files in separate worker processes, so the gate is on disk: slots are folders made with `mkdirSync` (atomic) under `tmpdir()/securescope-chrome-slots/`, at most `availableParallelism()` of them; each holds the owner's pid, and a slot whose pid is dead is taken over (a killed run cannot wedge the next). A Chrome start-up holds a slot from spawn until its page target answers, then releases it, so only start-up is serialised, not the tests. Waiting for a slot does not count against the start-up time.
2. **A start-up time that measures Chrome, with one retry.** Once Chrome holds a slot it has 30 s to answer (was 20 s, which included queuing). On a timeout the helper stops that Chrome with `stopChrome(..., { group })`, removes its profile with `removeProfile` (card #42's retries kept, so #42 AC2.2 still holds), and starts once more with a fresh profile. A second failure throws, naming both attempts. Worst case about 70 s of start-up, inside the callers' 180 s `beforeAll`.
3. **A `launchChrome()` export** that does gate, spawn, wait and retry and returns `{ page, pid, profile, close }`. `openApp()` calls it after building and serving, so its behaviour and return shape are unchanged (card #42 AC1 reads `pid` and `profile`). The load test calls `launchChrome()` directly, so it can start 24+ sessions without 24 `vite build`s.

Rejected: one shared Chrome for all files (a fault in one test's page leaks into others, and card #42's per-session close checks no longer mean anything); limiting Vitest's workers in `vite.config.js` (slower for every test, likely beyond AC3, and leaves the 20 s wait as fragile as now); only raising the timeout (no bound on how many start at once, so the load test can still fail as more cards add browser files).

### Tests (Test design writes them; listed here so the roadmap is checkable)
- `tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js`: starts `max(24, 2 x CPUs)` `launchChrome()` sessions at once while CPU-burning worker threads (one per CPU) run, recreating the pipeline's load; each session must navigate to a page served by `serve()` and read its title; all closed afterwards and their profiles gone. Fails before the change (no `launchChrome`), and Build runs a sensitivity check (gate removed and the old 20 s, no-retry wait put back) to show it can fail for the right reason.
- `AC2-existing-tests-unchanged.test.js`: pins every existing test file and helper by blob id on main 32f746b, with `browser.js`'s pins in the four named files allowed to follow its new id (normalised as card #42 AC4 does). That all pass is read from the pipeline's full run.
- AC3 is read from the pipeline: the run's duration on the card's last commit against 92 s (run 46885412553), recorded in this file. Not a test, since a test cannot time its own pipeline.

### Roadmap (Build)
1. Add the slot gate (acquire, release, stale-pid take-over) in `browser.js`.
2. Move spawn, wait and close into `launchChrome()` with the 30 s wait and one retry; `openApp()` calls it.
3. Update the four pins of `browser.js` (#27 AC8, #28 AC7, #29 AC6, #42 AC4) to its new blob id, nothing else; check whether #28 AC7 and #29 AC6 also pin an earlier pin file whose id moves with it, and follow only those ids (same answer, as on card #42).
4. Run `npm test` locally (135 + new tests), then the pipeline; record duration against AC3.
5. Sensitivity check for AC1 on the runner; record the result.

### Decisions taken
- Gate size `availableParallelism()`: Chrome start-up is CPU-bound, more at once only queue each other; at 4 CPUs and about 1 to 3 s a start, 24 sessions cost about 12 s in the load test, inside AC3's 30 s.
- 30 s per attempt and one retry, rather than a long single wait: a Chrome that hangs at start is killed and replaced rather than waited on.
- Card #42's `close()` order (stop Chrome, wait for its group, then remove the profile) is kept as is.
- Open pull request #50 (card #30) may pin `browser.js` too; whichever merges second follows the pin, under the same answer. Already the subject of risk #51.

### Fresh reader
The brief lists no Specialists, so no fresh-context helper could be started (see `prime-usage-issues.md` P-26 in the programme folder). The design was re-read against the criteria in a later turn by the card lead; findings below.

### Findings from the re-read
1. **Card #42 AC2.2 reads `browser.js`'s source** and fails on any `rmSync(`/`rm(` call without `maxRetries`. Resolved: releasing a slot uses `rmSync(slot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })`; roadmap step 1 says so.
2. **The pin cascade is wider than "the pins of `browser.js`".** #28 AC7 pins #27 AC8's file (f04812a...), and #29 AC6 pins both #27 AC8's and #28 AC7's files (and `browser.js`). Changing the `browser.js` id inside #27 AC8 moves #27 AC8's own id, and so on down. #42 AC4 needs no edit: it normalises `browser.js`'s current id back to main's before comparing, and its AC4.2 reads #27's pin against the live file. Resolved: Build updates, in #27 AC8, #28 AC7 and #29 AC6 only, the ids that change solely because the `browser.js` id changed, and AC2's test checks that each of those files differs from main only by those ids. This is the same following the person allowed on card #42 (where three files followed); taken as covered by item 2's "as on card #42", and said in the done comment.
3. **A slot taken but not yet stamped.** Between `mkdirSync(slot)` and writing the pid file, another worker could see a slot with no pid and take it over. Resolved: a slot with no pid file counts as live for 5 s after its folder's mtime.
4. **Slots must be released on every path**, including the retry and a throw from `stopChrome`. Resolved: acquire/release in `try/finally` inside `launchChrome()`.
5. **The load test's CPU burners slow other test files that run beside it** (their `vite build`s), which could push them past their timeouts or AC3. Resolved for the plan: burners run only until every session reached its page (not for the test's life), are terminated in `afterAll`, and Build measures AC3 with them; if AC3 fails, halve the burners (one per two CPUs) and record that.
6. **AC1's red run before the build only shows the missing export**, not the flake. Accepted as Test design's red, with Build's sensitivity check (old wait and no gate in a copy) as the proof that AC1 can catch the real failure; if the old helper passes AC1 on the runner even so, that is recorded as a gap, not hidden.
7. **Open PR #50 (card #30)** adds browser files and pins; nothing to do here beyond the decision above.

### Exit criteria
- Numbered criteria written by a person are on the card: AC1 to AC3, the person's "OK" to the drafted criteria, copied onto the card's description.
- The design and roadmap are committed on the card's branch: this section, commit linked in the done comment.
- A helper with fresh context read the design: not available (no Specialists in the brief); the lead's own later re-read stands in, seven findings above, each resolved. Gap recorded.
