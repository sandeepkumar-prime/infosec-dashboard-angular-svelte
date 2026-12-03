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

## Test design, the card lead, 2026-12-02

### Tests (in `tests/acceptance/card-46/`)
- `AC1-parallel-chrome-startup.test.js`: AC1.1 the helper exports `launchChrome`; AC1.2 `max(24, 2 x CPUs)` sessions started at once through `launchChrome()`, with busy processes (one per two CPUs) loading the machine, each open a page served by `serve()` and read its title; AC1.3 every session closes and leaves no profile.
- `AC2-existing-tests-unchanged.test.js`: AC2.1 every existing test file, shared helper, `vite.config.js` and `ci.yml` is byte for byte as on main 32f746b, apart from ids that follow the browser helper (checked in pin order: #27 AC8, #28 AC7, #29 AC6, #42 AC4, then the rest); AC2.2 the pins of `browser.js` in #27 AC8, #28 AC7 and #29 AC6 name the live helper. That all existing tests pass is read from the pipeline's full run.
- AC3 is observed, not tested: the pipeline's duration on the last commit against 92 s (run 46885412553).

### Red runs (tests committed before any build)
- 8e4c9ec (first version, PR #53 draft): run 46926789333 failed on AC1.1 to AC1.3 only ("expected undefined to be type of 'function'"), 44 other files passed, AC2 passed. Runner has 4 CPUs.
- 83d147c: AC1's load changed from worker threads to busy processes, one per two CPUs, still before any build. Reason: locally (8 CPUs) a worker-thread burner per CPU stalled the test's own event loop (no timer fired for minutes), so the test hung rather than measured. Pipeline result on 83d147c: see "Checkpoint".

### Sensitivity check Build must run
On a throwaway branch (closed after), replace `launchChrome()`'s gate and retry by the old path (spawn at once, one 20 s wait, no retry) and run the pipeline: AC1.2 should fail with "Timed out waiting for Chrome". If it passes, the load test cannot see the old failure on this runner: record that as a gap and consider more sessions or burners (a change to the test needs the person, since tests are then frozen).

### Local findings while starting the build
- With all three changes in `browser.js` (gate, `launchChrome`, bounded steps) uncommitted, local runs were unreliable: killed probe runs left 19 orphaned headless Chromes (`card36-chrome-*` profiles, parent pid 1) that this session was not allowed to kill; they load the machine. A person may want to kill them: `pkill -9 -P 1 -f "card36-chrome-"`.
- Without load, the gated `launchChrome()` started 24 sessions on 8 CPUs in 18 s (8 at a time, about 6 s a batch) and closed them in 3 s.
- Card #42 AC2.1 failed once locally under the old burners ("the stub writer started writing: expected 14 to be >= 50", a 5 s timing check): the load test can slow time-sensitive tests running beside it. Watch for it on the runner.
- Pipeline on 83d147c: **no run started** in 25 minutes (push at 16:47Z, PR closed and reopened at about 16:55Z to retrigger; `gh run list --commit` stayed empty, the last run in the repository was 16:36Z). A cause outside the card. Stand-in: the same tests locally on 83d147c (`npx vitest run tests/acceptance/card-46`): AC1.1 to AC1.3 fail ("expected undefined to be type of 'function'"), AC2.1 and AC2.2 pass; log `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/td-local-83d147c.log` in the programme folder. Build's first pipeline run will show whether Actions recovered.

### Exit criteria
- Every criterion has an acceptance test named with its number: AC1 and AC2 tests; AC3 observed from the pipeline, said above.
- Tests committed before any build, draft pull request linked: 8e4c9ec and 83d147c, PR #53 (draft). No helper change is committed.
- Pipeline shows the new tests failing: yes on 8e4c9ec (run 46926789333); on 83d147c no run started (gap above, with the local stand-in).

## Checkpoint, the card lead, 2026-12-02
The context budget passed half during Test design, so this lead stops at Ready to build and releases the card.
- **Learned:** the gated `launchChrome()` works without load (24 sessions in 18 s on 8 CPUs). The draft of the whole helper change (slot gate, `launchChrome()` with 30 s wait and one retry, every start-up step bounded: fetch with `AbortSignal.timeout(2000)`, socket open and `Page.enable`/`Runtime.enable` within 10 s, `openApp()` calling `launchChrome()`) is saved, uncommitted, as `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/browser-wip.patch` in the programme folder. Apply it with `git apply` in the clone `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/work`.
- **Decisions:** as in Plan; AC1 load from busy processes, one per two CPUs.
- **Open:** (1) whether Actions runs again (no run for 83d147c); (2) the pins: after the helper is final, set the new `browser.js` id in #27 AC8, #28 AC7, #29 AC6, then follow #27 AC8's new id into #28 AC7 and #29 AC6, and #28 AC7's into #29 AC6 (`git hash-object` each in that order); #42 AC4 needs no edit; (3) the sensitivity check above; (4) AC3 from the run's duration; (5) 19 orphaned local Chromes (see above) make local timing unreliable.
- **Next step:** Build: move the card Ready to build to Build, apply the patch, run `npx vitest run tests/acceptance/card-46 tests/acceptance/card-42`, update the pins, run `npm test`, commit, push, read the pipeline.

## Build, the card lead, 2026-12-02

### What changed (b3710bc, 8fa26ad)
- `tests/acceptance/card-36/browser.js`: the checkpoint's patch, as designed: an on-disk start-up gate of `availableParallelism()` slots (stale-pid and unstamped-slot take-over), `launchChrome()` with a 30 s wait, every start-up step bounded, one retry with a fresh profile, slots released in `finally`; `openApp()` calls it and returns the same shape. 8fa26ad: a session's `close()` now waits up to 30 s for Chrome's group (was 10 s), because in the local stand-in one of 24 sessions closing at once took longer under load (AC1.3 failed once on b3710bc). The start-up failure path keeps 10 s so start-up stays bounded.
- Pins followed, as the person allowed: `browser.js` id (now 0b40197) in #27 AC8, #28 AC7, #29 AC6; #27 AC8's new id (d66ac90) in #28 AC7 and #29 AC6; #28 AC7's new id (4c80908) in #29 AC6. #42 AC4 untouched. No other existing test changed; the card's own acceptance tests are unchanged since 83d147c (`git diff 83d147c -- tests/acceptance/card-46` is empty).

### Proof
- Red before the build: run 46930480066 on 83d147c (pipeline, also answers Test design's open item): only AC1.1 to AC1.3 fail, everything else passes.
- **Pipeline: no run started** for b3710bc or 8fa26ad. GitHub Actions has started no run in the repository since 16:59Z (pushes at about 17:20Z and 17:50Z; PR #53 closed and reopened at about 17:28Z; Actions is enabled, the repository is public). A cause outside the card. Stand-in for the pipeline, below.
- Stand-in (fresh clone, `npm ci`, `npm run build`, `npm run check`, `npm test`, macOS 8 CPUs, Node 24.22.3), logs in the programme folder's `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/`:
  - 8fa26ad (`standin-2.log`): build and check clean (0 errors); 139 of 140 tests pass. The one failure is card #27 AC7.1 (store test, `beforeEach` 10 s hook timeout on the first import).
  - Same commit without card 46's load test (`standin-noload.log`): card #27 AC7.1 fails the same way. So it is not caused by the load test or the helper (that test does not use a browser); it shows on a cold local run on this machine, which also carries about 130 orphaned Chrome processes from earlier probe runs. It passed in a warm local run of b3710bc (`build-local-3.log`: 140 of 140, 101 s) and in every earlier pipeline run.
  - Card 46 and the pin tests on 8fa26ad (`build-local-4.log`): 22 of 22.
- Sensitivity check for AC1 (throwaway branch `sens/46-old-startup`, draft PR #56, closed; no pipeline ran, so run locally, `sensitivity-local.log`): with the gate and retry removed and the old single 20 s wait put back, AC1.2 fails: 2 of 24 sessions "Timed out waiting for Chrome" (the card's failure) and 8 more stalled at start. With the fix, AC1 passes (24 of 24). AC1 can see the failure.

### Criteria
| Criterion | Test | Result |
|---|---|---|
| AC1 load test, 24+ sessions all reach a page | card-46 AC1.1-AC1.3 | pass locally (stand-in); red on runner before the build (46930480066); sensitivity shown locally. Runner pass not yet shown (no pipeline). |
| AC2 135 existing tests pass unchanged | card-46 AC2.1, AC2.2 plus the full run | pins pass; 139 of 140 in the cold stand-in, the one failure independent of this change (above); 140 of 140 warm. |
| AC3 pipeline at most 30 s over 92 s | observed | **not measurable**: no pipeline run. Local `npm test` 101 s warm on 8 CPUs, not comparable. |

### Exit criteria
- Pipeline on the latest commit passes, acceptance tests unchanged: tests unchanged, yes. Pipeline: **gap**, GitHub Actions starts no runs (outside the card); stand-in above. Review or Verify must read the pipeline once Actions runs again (closing and reopening PR #53 retriggers it, as at 16:55Z).
- Pull request ready for review: PR #53 marked ready.

### Decisions taken
- `close()` 30 s rather than 10 s (above). The rare race between two workers both taking over the same stale slot can admit one start-up too many; it cannot block, so left as is.
- Did not wait longer than about 50 minutes for Actions: the gap is outside the card and the charter says record it and go on.

## Build (after Verify's send-back), the card lead, 2026-12-03

### The send-back
Verify (2026-12-03 01:49Z): Tess sent back, Scully accepted; combined SEND_BACK. "AC1's load test is not sensitive: with the fix undone it passed on 4-CPU Linux and macOS. Make AC1's load test fail on the old start-up path."

### What changed
- Main (6b1396a, card #30 merged) merged into the branch (2c37211, a merge, no rewrite).
- 8f47e12: **AC1.4 added** to `tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js`; AC1.1 to AC1.3 are unchanged, the helper is unchanged. AC1.4 starts the same `max(24, 2 x CPUs)` sessions at once through `launchChrome()`, but Chrome is started through a small shell wrapper (via `CHROME_PATH`, which `chromePath()` already honours) that, before it becomes Chrome (`exec`, so the pid is Chrome's), sleeps 3 s for every Chrome beyond the CPU count that is starting beside it (profile exists, no `DevToolsActivePort` yet). This makes the CPU queue the pipeline showed certain instead of left to chance: with the old path (all at once, one 20 s wait) the late starters sleep 36 s or more and time out; a launcher that starts no more than the CPUs at once never sleeps. Why add rather than change AC1.2: the person's criterion is unchanged and AC1.2's real-load check still stands; a stricter test beside it is what the send-back asked for, and the Build exit criterion's "acceptance tests unchanged" is kept for AC1.1 to AC1.3 and AC2.

### Proof
| Run | Commit | AC1.2 (real load) | AC1.4 (queued Chrome) |
|---|---|---|---|
| pipeline 47019909178 | 8f47e12, the fix | pass, 38.6 s | **pass**, 10.2 s |
| pipeline 47019894864 (throwaway PR #58, closed) | 0b261f3, old start-up path: no gate, one 20 s wait, no retry | pass, 17.1 s (as Tess found) | **fail**: 14 of 24 "Timed out waiting for Chrome" |
| local, macOS 8 CPUs, loaded | fix | pass | pass (`sendback-ac1-fixed.log`) |
| local, same | old path | fail | **fail**: 10 of 24 "Timed out waiting for Chrome" (`sendback-ac1-old.log`) |

Logs in the programme folder's `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/`. So AC1 now fails on the old start-up path on the pipeline's runner, for the card's own failure message.

### Pipeline on 8f47e12 (run 47019909178)
178 of 179 tests pass, 54 of 55 files. The one failure is **card #30 AC6.1** (merged to main after this card was planned): it pins `browser.js` (e11bd51) and the three pin files that follow it (card #27 AC8, #28 AC7, #29 AC6) by blob id, so all four ids differ on this branch. The person's answer of 2026-12-02 allowed exactly the pins in four earlier cards (#27, #28, #29, #42) to follow; card #30's is a fifth, and risk #51 says each such exception is the person's until fix card #52. So it is asked, not done. Duration: 112 s from start to end (AC3: at most 92 + 30 = 122 s), `npm test` 93.7 s.

### Criteria
| Criterion | Test | Result |
|---|---|---|
| AC1 | AC1.1 to AC1.4 | pass on the runner (47019909178); AC1.4 fails on the old path on the runner (47019894864) |
| AC2 | AC2.1, AC2.2, full run | pins pass; full run 178 of 179, the one failure card #30's pins (question) |
| AC3 | observed | 112 s against 122 s allowed |

### Question asked (one item)
Card #30 AC6 pins: allow its four ids (`browser.js` and the three pin files) to follow, as for the other four cards, or not (then the card cannot merge until fix card #52 lands). Default: allow.

### Exit criteria
- Pipeline passes on the latest commit, acceptance tests unchanged: **not yet**, card #30's pins wait on the person's answer. AC1.1 to AC1.3 and AC2 unchanged; AC1.4 added at Verify's request.
- PR ready for review: PR #53 is ready (not draft).

## Build (after the person's answer on card #30's pins), the card lead, 2026-12-03

### The answer
The person replied "OK" (2026-12-03 03:29Z) to the one item: card #30's AC6 pins may follow `browser.js` and the three pin files, as for cards #27, #28, #29 and #42.

### What changed (d78d0a4)
- `tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js`: exactly four ids follow, nothing else: card #27 AC8 (d66ac90), card #28 AC7 (4c80908), card #29 AC6 (7f33ce7), `card-36/browser.js` (0b40197); the comment names the answer. No other test changed; `git diff 8f47e12 HEAD -- tests/acceptance/card-46` is empty (AC1.1 to AC1.4 and AC2 unchanged since the send-back fix).

### Proof
- Pipeline run 47029826686 on d78d0a4 (PR #53): **success**, 55 of 55 files, 179 of 179 tests, AC1.4 passes (24 sessions, 16.9 s). Job 1 min 52 s (112 s), `npm test` 95.9 s. Log in the programme folder's `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/run-47029826686.log`.
- Local: card #30 tests and card #46 AC2 pass (37 of 37).

### Criteria
| Criterion | Test | Result |
|---|---|---|
| AC1 | AC1.1 to AC1.4 | pass on the runner (47029826686); AC1.4 fails on the old path on the runner (47019894864) |
| AC2 | AC2.1, AC2.2, full run | 179 of 179 on the runner |
| AC3 | observed | 112 s against 122 s allowed |

### Exit criteria
- Pipeline passes on the latest code commit, acceptance tests unchanged: yes (47029826686). This card-file commit is checked by its own run before the move.
- PR #53 ready for review: yes (not draft).

## Build (after the blind reviewer's send-back), the card lead, 2026-12-03

### The send-back
Review (comment IC_kwDOV0iuN88AAAABt5mTTw): AC2's existing-tests list stopped at main 32f746b; card #30's test files and pin file, merged since, were unpinned, and AC2.2 did not check card #30's pin names the new helper. Asked: pin them at main 6b1396a.

### What changed (5f57e97)
- `tests/acceptance/card-46/AC2-existing-tests-unchanged.test.js` (strengthened only, at the reviewer's request; nothing removed): EXISTING adds card #30's nine test files and helper (`card-30/AC1..AC5`, `reports.js`) and `src/lib/shared/format/day-month-year.test.ts` (also new on main since 32f746b, found while checking), ids at main 6b1396a. PINS adds card #30's AC6 pin file (bfa812b on main), after the pin files it pins. AC2.2 now checks every pin that follows the helper (cards #27, #28, #29, #30; card #42's AC4 pins the pre-#42 helper and is unchanged), and that there are four.
- `tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js`: the comment lines added in d78d0a4 are taken out, so the file differs from main only in the four ids the person allowed (03:29Z answer). AC2.1 needs this: it checks the file equals main once the followed ids are put back.
- Every other id in EXISTING was checked against `git ls-tree -r 6b1396a`: unchanged.
- AC1.1 to AC1.4 and the helper: unchanged since 0fa1273.

### Sensitivity (scratch worktree on 5f57e97, removed after)
- Appending a line to `card-30/reports.js`, `day-month-year.test.ts` and card #30's pin file: AC2.1 fails naming all three.
- Card #30's pin file put back to main (pins the old helper): AC2.2 fails on card-30's pin (e11bd51 instead of 0b40197).

### Proof
- Pipeline run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47093351846 on 5f57e97: **success**, 55 of 55 files, 179 of 179 tests, AC1.4 passes (24 sessions), card-46 AC2 passes. Job 109 s (11:10:41Z to 11:12:30Z), `npm test` 90.4 s.
- Local on 5f57e97: card-46 AC2, card-30 AC6, card-42 AC4 pass (6 of 6).

### Criteria
| Criterion | Test | Result |
|---|---|---|
| AC1 | AC1.1 to AC1.4 | pass on the runner (47093351846) |
| AC2 | AC2.1, AC2.2, full run | 179 of 179 on the runner |
| AC3 | observed | 109 s against 122 s allowed |

### Exit criteria
- Pipeline passes on the latest code commit: yes (47093351846). This card-file commit gets its own run, checked before the move.
- Acceptance tests unchanged: AC1 yes; AC2 was extended at the reviewer's request (more files pinned, nothing loosened).
- PR #53 ready for review: yes.

### AC3 on the final commit: not met (correction to the exit criteria above)
Measured as the baseline was (run created to run updated; card #42's run 46885412553 = 92 s):

| Run | Commit | Seconds | `npm test` |
|---|---|---|---|
| main 47011201300 attempt 1 | 6b1396a | 94 | |
| main 47011201300 attempt 2 (11:18Z, same hour as below) | 6b1396a | 89 | 65.8 s |
| 47093351846 | 5f57e97 (code) | 114 | 90.4 s |
| 47093775585 attempt 1 | 5d176af (card file only) | 140 | 114.5 s |
| 47093775585 attempt 2 | 5d176af | 142 | |
| 47093775585 attempt 3 | 5d176af | 159 | 125.3 s |

Earlier: 0fa1273 103 s, d78d0a4 116 s. All pass (179 of 179). Limit 122 s; three samples on the final commit are 140 to 159 s (median of the four on this code 141 s).
Where the time goes (attempt 3 against main attempt 2): `card-46/AC1-parallel-chrome-startup.test.js` takes 60.7 s (24 sessions, AC1.4's injected 3 s slowdown per Chrome beyond 4), and browser files that run beside it slow down while they queue at the start-up gate (card-30 AC2-row-contents 12.2 -> 28.5 s, card-29 AC5-toasts 18.4 -> 31.5 s, card-28 AC2-findings-trend 3.8 -> 25.0 s).
The extra time is mostly the proof itself (AC1's load test), not the fix. Build cannot change the tests (charter, SA-2), so AC3 needs the person: one question asked on the card. Logs: programme folder `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/run-47093775585-a3.log`, `run-main-a2.log`.

## Build (after the person's answer on AC3), Ripley, 2026-12-03

### The answer
"OK" to AC3: the pipeline may take up to 75 s longer than main's run on the same day.

### AC3 on the latest commit: met
Run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47095616326 on 8117206: success, 135 s (11:24:25Z to 11:26:40Z). Main the same day: 47011201300 attempt 2 on 6b1396a 89 s, 47099446646 on c5f0239 120 s. 135 s is at most 46 s over either, within 75 s.

### New blocker: card #31 merged to main after that run
Main moved 6b1396a -> c5f0239 (PR #59, card #31, 11:48Z). Merging is clean (`git merge-tree` writes tree 9d0b677, no conflict), but card #31's `tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js` pins by blob id the four pin files this card changes to follow the helper:

| File | Card #31 pins | Merged tree has |
|---|---|---|
| card-27/AC8-builds-existing-tests-unchanged.test.js | f04812a | d66ac90 |
| card-28/AC7-builds-existing-tests-unchanged.test.js | ad030b0 | 4c80908 |
| card-29/AC6-builds-existing-tests-unchanged.test.js | 0582fe6 | 7f33ce7 |
| card-30/AC6-builds-existing-tests-unchanged.test.js | bfa812b | f53a7ed |

So card #31's AC8.1 fails on the merge of this PR with main, and the pipeline cannot pass on main's merge without an exception to SA-2. Card #31 does not pin `browser.js` itself, so only these four ids. This card's AC2 would also need card #31's test files pinned (the reviewer's earlier finding, applied again), which is a strengthening only.

### Question asked (one item)
Allow exactly those four ids in card #31's AC8 to follow, as allowed for cards #27 to #30; or wait for fix card #52. Default: allow.

### Next step (for the lead after the answer)
Merge origin/main; set the four ids in card #31's AC8 (nothing else in it); add card #31's test files and `filters.js` at c5f0239 to this card's AC2 EXISTING and card #31's AC8 to PINS and AC2.2; push; check the pipeline passes and AC3 against main's same-day run; move to Ready for review with `--release`.

### Exit criteria
- Pipeline passes on the latest commit: yes on its merge with 6b1396a (47095616326); would fail on merge with today's main (above).
- Acceptance tests unchanged: AC1 yes; AC2 extended only.
- PR #53 ready for review: yes (not draft).

## Build (after the person's answer on card #31's pins), Ripley, 2026-12-03

### The answer
"OK" (12:32Z): exactly the four pin-file ids in card #31's AC8 may follow, as for cards #27 to #30.

### What changed (commit 0f858ed)
- Merged origin/main c5f0239 (card #31) into the branch: clean.
- `tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js`: only the four ids changed (f04812a->d66ac90, ad030b0->4c80908, 0582fe6->7f33ce7, bfa812b->f53a7ed); 4 lines.
- This card's AC2 (extended only): card #31's AC8 added to PINS at its main id 2c861a3 (checked with the followed ids put back, so its only allowed change is those four ids); card #31's seven tests, `filters.js` and `finding-query.test.ts` added to EXISTING at main c5f0239; AC2.2 still checks the four helper pins (card #31's AC8 does not pin the helper). AC1 unchanged.

### Proof
- Pipeline run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47107490935 on 0f858ed (pull_request, merged with main c5f0239): success, 64 of 64 files, 230 of 230 tests, AC1 (4 tests, 35 s), AC2 and card #31's AC8 pass. Log: programme folder `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-46/run-47107490935.log`.
- AC3 (the person's answer: up to 75 s over main's run the same day): 162 s (12:37:43Z to 12:40:25Z); main the same day 89 s (47011201300 a2) and 120 s (47099446646, c5f0239): 73 s and 42 s over, within 75 s. Close to the limit against the faster main run.
- Sensitivity of the AC2 extension: one byte appended to `card-31/filters.js` made AC2.1 fail naming that file (`sens-ac2-31.log`), restored after.
- Local pin tests (8 files, 17 tests) passed before the push (`pins-31.log`).

### Exit criteria
- Pipeline passes on the latest commit, acceptance tests unchanged: yes (47107490935); AC1 unchanged, AC2 extended only with card #31's files.
- PR #53 ready for review: yes (not draft, mergeable).
