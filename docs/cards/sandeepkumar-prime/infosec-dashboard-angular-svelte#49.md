# Card #49: Stop browser tests failing when the test server answers after its files are deleted

## Assess, the card lead, 2026-12-03

Branch `card/49-test-server-late-requests`, cut from card #46's head 0fa1273 (PR #53, Ready for review, pipeline run 47030151946 green). The card builds on #42 (merged) and #46 (not merged yet) and rewrites the same `openApp()` in `tests/acceptance/card-36/browser.js` that #46 changes, so it starts from #46 to avoid a conflict. If #46 changes in Review or Verify, this branch is rebased on it; once #46 merges, on main.

### Application and its test command
- Folder: the repository root (SvelteKit app, Node 24 per `.nvmrc`).
- Tests: `npm ci`, then `npm test` (vitest run, 55 files). The pipeline (`.github/workflows/ci.yml`) runs `npm ci`, `npm run build`, `npm run check`, `npm test`.
- The browser tests need Chrome (`CHROME_PATH` or the usual places).

### Tests passing before the change
- Local, Node 24.22.3, at 0fa1273: run 1, 179 tests passed, 53 of 55 files; 2 files (card-30 AC1, AC2) failed with a 10 s hook timeout in `beforeAll` (a slow build or Chrome start on a loaded Mac, not this card's fault). Run 2: 55 of 55 files, 179 of 179 tests, 128 s. Logs: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/test-before.log`, `test-before-2.log`.
- Pipeline on the base commit: run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47030151946, 179 of 179 (card #46's Build comment).

### Change map
- `tests/acceptance/kit-build.js`, `serve(dir)` (lines 45-56): plain `http.createServer`; `close()` calls `server.close()` without waiting and without closing kept-alive connections; the handler calls `existsSync` then `readFileSync` with no error handling, so a request arriving after the folder is removed throws ENOENT (falls back to `index.html`, which is also gone) as an uncaught exception in the test worker.
- `tests/acceptance/card-36/browser.js`, `openApp()` `close()` (end of file): order today is `server.close()`, `removeCopy(copy)`, then `await browser.close()`. Chrome is still running when the copy is deleted, so a late request (a module fetch, a favicon) reaches the server after its files are gone. This ordering is the cause the card describes.
- Callers: every browser test via `openApp()` (cards 27, 28, 29, 30, 36, 42, 46: 36 files, through `card-27/dashboard.js`, `card-28/panels.js`, `card-29/alerts.js`, `card-30/reports.js`). Other users of `kit-build.js` (`buildInCopy`, `removeCopy`): `AC1-sveltekit-static-spa.test.js`, `AC4-minimal-app.test.js`; they do not serve.
- Likely shape of the fix (for Plan to decide): stop Chrome first, then stop the server and wait for it to close (with open connections ended), then remove the copy; optionally make the handler answer 404 rather than throw when a file is missing.

### Pins (for Plan)
Both files are pinned by content hash in the "existing tests unchanged" tests of cards 27 (AC8), 28 (AC7), 29 (AC6), 30 (AC6), 36 (AC8), 42 (AC4) and 46 (AC2). Any change to either file fails those pins. Standing answer SA-2 says existing tests stay unchanged; the person has allowed pin refreshes card by card (#27, #28, #29, #42, #46). Card #52 (in Ready) would end this. Plan has to ask the person: refresh the pins once more, or wait for #52. This goes in Plan's one question with the criteria, not here.

### Slicing
One slice: one test-kit fix a person can try by running `npm test` (and the pipeline) and seeing the browser tests close cleanly; about two files of change plus tests. No split needed.

### Exit criteria
- Branch exists and is linked from the card: `card/49-test-server-late-requests`, pushed; linked in the Assess comment.
- Application folder and test command on the card: above, and in the comment.
- Tests passing before the change: above (179 of 179 locally on run 2 and in the pipeline).
- One slice: yes, above.

### Decisions taken
- Worked in a clone of the Svelte repository at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/work`, not the brief's worktree: the brief's code repository is the programme folder (no app), and Vite cannot load test files from a path containing `#` (all 55 files failed "Cannot find module" there). Branch named by the local rule `card/<n>-<slug>`.
- Based on card #46's head rather than main (see top).

## Plan, the card lead, 2026-12-03

### Criteria (the person's, answer "OK" of 2026-12-03 to the Plan question; copied word for word onto the card's description)
- AC1 on closing, Chrome exits first, then the test server stops taking requests and finishes open ones, and only then is the build copy deleted.
- AC2 a request for a missing file gets an error response and never fails the run.
- AC3 existing tests unchanged and pass, new tests pass, pipeline Test step at most 94 s (78 s today).
- Exception taken (item 2, default): only the pin lines for `kit-build.js` and `card-36/browser.js` in cards 27, 28, 29, 30, 36, 42 and 46, and the pin files that follow them, may update. Not waiting for #52.

The longer draft wording below was the lead's draft; the criteria above are the ones that count.

### Draft criteria (superseded by the answer above)
- AC1 When a browser test closes the app, Chrome has exited first, then the test web server has stopped taking requests and finished every open one, and only then is the built copy deleted.
- AC2 A request the test web server cannot answer from its files (for example a file deleted underneath it) gets an error response and never fails the test run.
- AC3 The existing tests' expected results are unchanged and pass (only the pin lines allowed in the question's item 2 change), the new tests pass, and the pipeline's Test step on the pull request takes at most 94 s (card #46's head took 78 s, run 47030151946; 20% margin).

### Design
1. `serve(dir)` in `tests/acceptance/kit-build.js`: `close()` returns a promise. It calls `server.close()` (stops taking new connections), then `server.closeIdleConnections()` so kept-alive sockets Chrome holds do not keep it open, and resolves on the server's `close` event, which Node fires only after every open request has finished. A safety timer (5 s) calls `closeAllConnections()` so a stuck socket cannot hang a test; existing callers that ignore the promise keep working.
2. The request handler wraps its file read in try/catch: a missing or unreadable file answers 404 (or 500) instead of throwing, so a request racing a deletion can never become an uncaught exception in the test worker (AC2).
3. `openApp().close()` in `tests/acceptance/card-36/browser.js`: new order `await browser.close()` (Chrome and its helpers gone, profile removed), then `await server.close()`, then `removeCopy(copy)`; the last two run in a `finally`, so a failed Chrome close still stops the server and removes the copy, and its error is rethrown (F4). The error path in `openApp` (Chrome failed to start) also awaits `server.close()` before `removeCopy`.
4. No change to any test's expected results; no new dependency.

### Roadmap
1. Test design: `tests/acceptance/card-49/` with AC1 tests (ordering through `openApp`: a request held open across `close()` completes, the copy exists until the server has closed, port refuses afterwards; and `serve().close()` waits for an in-flight request and kept-alive sockets), AC2 tests (request after the folder is removed gets an error status; no uncaught exception), AC3 test (existing-tests-unchanged pin test in the style of card #46's AC2, plus the step-time check recorded from the pipeline). Commit, open the draft PR, see them fail on the pipeline.
2. Build: change `serve()` (steps 1-2), then `openApp()` (step 3); refresh only the pin lines the person allows; run locally, push, pipeline green.
3. Sensitivity: revert step 3's order alone and show AC1 fails; revert step 2 alone and show AC2 fails.

### Fresh reader
No Specialists in the brief, so no fresh reader was available; the lead re-read the design against AC1-AC3 in a later turn. Findings:
- F1: `server.close()` alone waits for kept-alive sockets indefinitely (Node keeps them until timeout); resolved by `closeIdleConnections()` plus the 5 s safety timer (design 1).
- F2: Chrome closing first means no late request can come from this session; AC2 still guards other callers and races. Kept.
- F3: AC3's time limit depends on runner noise; 20% over 78 s is the default, the person may change it.

Second read, by a fresh card lead (new context, read the design, the answer and both files at 0fa1273), 2026-12-03. Each finding resolved in the design:
- F4: with Chrome closed first, a `browser.close()` that rejects (Chrome's group not gone within 30 s) would skip the server close and copy removal, leaking both and keeping the worker alive. Resolved: `openApp().close()` closes the server and removes the copy in a `finally` after `await browser.close()`, then rethrows Chrome's error. Card #42's AC1.2 is unaffected (it checks only Chrome's pid and profile).
- F5: card #46's AC1 test calls `server?.close()` without awaiting. Resolved: the new `close()` promise never rejects (an already-closed server resolves at once), so no unhandled rejection can fail a run; non-awaiting callers behave as today.
- F6: `decodeURIComponent` on a malformed path throws today, outside any handler. Resolved: the whole handler body sits in the try/catch of design 2; a bad path answers 400, a missing or unreadable file (including `index.html` gone) 404. The single-page-app fallback is kept for a missing file while `index.html` exists, so expected results do not change.
- F7: AC3's time limit: the 5 s safety timer must not run on every close. Resolved: `closeIdleConnections()` normally ends the close in milliseconds; the timer is cleared on `close` and `unref()`ed.
- F8: `closeIdleConnections`/`closeAllConnections` need Node 18.2 or later; the app runs on Node 24 (`.nvmrc`, local rule). No action.
- F9: the error path in `openApp` (Chrome failed to start) has no Chrome, so `await server.close()` then `removeCopy` is right; kept as design 3.
No finding left open.

### Plan exit criteria
- Numbered criteria written by a person on the card: AC1-AC3 above, on the card's description (answer "OK", 2026-12-03).
- Design and roadmap committed on the card's branch: this section.
- Fresh reader: no Specialists in the brief, so no separate helper could be started; a new card lead with fresh context re-read the design (F4-F9), every finding resolved above.

### Decisions taken
- Worked again in the clone at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/work`, not the brief's worktree (same reasons as Assess: the programme folder has no remote and no app; `#` in a path breaks Vite).
- Pins: SA-2 says existing tests stay unchanged; the person has allowed pin refreshes for cards #27, #28, #29, #42 and #46 one card at a time, so this is asked, not assumed (question item 2).

## Test design, the card lead, 2026-12-03

Tests in `tests/acceptance/card-49/` (helpers `site.js`, `serve-child.js`; no new dependency):

| Criterion | Test | Fails before the fix because |
|---|---|---|
| AC1 | `AC1-close-order.test.js` AC1.1 Chrome has exited before the server is told to stop; AC1.2 the server has finished open requests and closed (its `close` event) before the build copy is deleted; AC1.3 the copy is gone once `close()` settles. Observes through a wrapped `node:fs` `rmSync` and `http.Server.prototype.close`, with `process.kill(pid, 0)` for Chrome | Today's order is server close, copy deleted, then Chrome: AC1.1 and AC1.2 fail (events recorded in the failure message) |
| AC1 | `AC1-server-close-waits-for-open-requests.test.js` AC1.1 `close()` does not settle while a half-sent request is open, and the request is still answered 200; AC1.2 a new connection is refused once closing; AC1.3 a kept-alive idle connection does not hold `close()` up (under 2 s) | Today's `close()` returns the server object, not a promise, so it "settles" at once: AC1.1 fails |
| AC2 | `AC2-missing-file-error-response.test.js` AC2.1 whole build folder deleted, AC2.2 file and `index.html` missing: the answer is an error status (400 or above) and the server process is still running with nothing on stderr. The server runs in a child process so the exception it throws today cannot fail this run | Today the handler throws ENOENT: the child dies and the request gets no response (UND_ERR_SOCKET) |
| AC3 | `AC3-existing-tests-unchanged.test.js` AC3.1 every existing test file, helper and the test configuration has its blob id at 0fa1273, except the two helpers and the seven pin files, which may differ only by the ids of the changed helpers and pin files (the person's exception); AC3.2 the server still serves an existing file with its type and `index.html` for any other path | Passes before (kept behaviour); the pins' sensitivity is shown in Build by editing one pinned file |
| AC3 | Pipeline: all tests pass, Test step at most 94 s | Read from the pipeline run on the pull request in Build |

Local run on the unfixed code (Node 24, `npx vitest run tests/acceptance/card-49`): 6 failed, 4 passed, as in the table (`.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/td-card49-before.log`, `td-card49-before-2.log`). All 8 existing pin test files still pass with the new files added (`td-pins.log`, 17 of 17).

Correction before any build commit (second test commit): a trial of the fix, kept out of the branch, showed two test faults, fixed in the tests only: (1) `site.js` read a chunked answer's body raw (`17\r\n...`), now joins the chunks; (2) AC3.1's "only ids differ" check put ids back to recorded values, which cannot match card #42's pin of card #27's file (recorded there as a substituted id). AC3.1 now blanks the id on each pin line naming a helper or a pin file and compares with the same blanking at 0fa1273 (card #42's `HELPERS` and card #46's `BROWSER` are not blanked); whether each new id is right is the pin file's own test. Rerun on the unfixed code: 5 failed (AC1.1 and AC1.2 order, AC1.1 server close, AC2.1, AC2.2), 5 passed (`td-card49-before-3.log`). With the trial fix and the pins followed: 25 of 25 in the 8 pin test files and card 49 (`build-pins-card49-2.log`).

Decisions:
- AC2 is tested in a child process: in a vitest worker the uncaught exception would fail the whole run rather than one test.
- No test for the error path of `openApp` (Chrome fails to start): forcing it needs a fake Chrome and a long start timeout; covered by design and review, noted as a gap.

### Test design exit criteria
- Every criterion has a test whose name starts with its number: AC1 (two files), AC2, AC3 above; AC3's pipeline time is read in Build.
- Tests committed before any build: b2a2a50, corrected in b6053b4; no fix commit yet. Draft PR https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/60, linked in the done comment.
- Pipeline shows the new tests failing: run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47035700599 on b2a2a50: 5 failed (exactly card 49's AC1-close-order AC1.1, AC1.2; AC1-server-close AC1.1; AC2.1; AC2.2), 184 passed, 59 files (`run-47035700599.log` in the scratch folder). Run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47036192595 on b6053b4 (the corrected tests): the same 5 failed, 184 passed (`run-47036192595.log`).

## Build, the card lead, 2026-12-03

Fix commit 36ffed5 (the checkpoint's patch, unchanged): `kit-build.js` `serve()` (handler in try/catch, 400 for a bad path, 404 for a missing file; `close()` a promise that never rejects: `server.close`, `closeIdleConnections`, 5 s `closeAllConnections` timer, `unref`ed), `card-36/browser.js` `openApp().close()` (`await browser.close()`, then in `finally` `await server.close()` and `removeCopy`; the start-failure path awaits `server.close()`), and only the allowed pin lines in cards 27, 28, 29, 30, 36, 42, 46 (`follow-pins.mjs`: nothing left to change). Acceptance tests in `tests/acceptance/card-49` unchanged since b6053b4 (`git diff --stat b6053b4 HEAD -- tests/acceptance/card-49` empty).

### Proof
- Pipeline on 36ffed5: run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47051455640, success; 59 of 59 files, 189 of 189 tests; Test step 06:37:41 to 06:39:09, 88 s (AC3 limit 94 s). Log `run-47051455640.log` in the scratch folder.
- Local: pin test files and card 49, 11 files, 25 of 25 (`build-pins-final.log`). Full suite locally: 189 of 189 tests passed in run 2 (`build-full-2.log`), with 2 files failing an `afterAll` 10 s hook timeout; run 1 had 1 test timeout and 1 hook timeout (`build-full-1.log`), and those files pass when run alone (`build-rerun-2files.log`). See "Local hook timeouts" below.
- Sensitivity (each alone, restored after):
  - Old close order back in `openApp().close()`: AC1-close-order AC1.1 and AC1.2 fail (`sens-order.log`, 2 failed, 8 passed).
  - Handler try/catch removed: AC2.1 and AC2.2 fail (`sens-handler.log`).
  - A line appended to `card-27/dashboard.js` (not an allowed file): AC3.1 fails naming that file (`sens-pins.log`).

### Local hook timeouts (not caused by this card)
Timed each part of `close()` over a full local run (temporary instrumentation, not committed; `build-timing.log`): server close 0-1 ms, copy removal 0.2-1.2 s, Chrome's close 0.3-16.4 s. The slow part is Chrome's group exit under load, unchanged by this card (it was already awaited in the same hook before). The browser tests' `afterAll` hooks use vitest's default 10 s while Chrome's stop wait is 30 s (card #42), so a loaded Mac can time out there; the pipeline does not. Raised as a risk comment on the card.

### AC3's Test step time (not settled by the runs)
Same code, three pipeline runs: 88 s (run 47051455640 on 36ffed5), 139 s and 106 s (run 47051767141 attempts 1 and 2 on 7bcacb8, which adds only this file). All 189 of 189 passed each time. For scale, without the fix: 84 s and 120 s (runs 47036192595, 47036454671); card #46's head: 78 s and 97 s (runs 47030151946, 47029826686). The 139 s run lost about 35 s in its first wave of browser files (start-up), not in closing; locally the server close the fix adds takes 0-1 ms. So the runner varies from 78 s to 139 s with or without the fix, and the 94 s limit held on 1 of 3 runs of the fixed code. A fourth run, 47052594670 on 65f7193: 116 s, 189 of 189. The limit held on 1 of 4 runs of the fixed code, so the card is parked in Build with one question to the person (criteria: raise AC3's limit to 140 s, default, or keep 94 s and run base and fix side by side first). PR #60 is already marked ready. The lead does not change the criterion.

### Build exit criteria
- Pipeline on the latest commit passes, acceptance tests unchanged: run 47051767141 on 7bcacb8, success, attempts 1 and 2 (and run 47051455640 on the fix commit 36ffed5). AC3's 94 s time: see above.
- Pull request ready for review: PR #60 marked ready.

### Decisions taken
- Worked again in the clone at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/work`, not the brief's `#49/work` worktree of the programme folder (no remote, no app; `#` breaks Vite).
- PR #60 targets main and still shows card #46's commits until PR #53 merges; then this branch is rebased on main.
- Gap kept from Test design: no test for `openApp`'s Chrome-failed-to-start path.

## Build (after the person's answer), the card lead, 2026-12-03

The person answered "OK" (2026-12-03 12:05Z) to the Build question: AC3's Test step limit is raised to 140 s and the card goes to review. The card's description now says so. No code changed after 49e886a; this section is the only change in the final commit.

### Build exit criteria, on the final commit
- Pipeline on the latest commit passes, acceptance tests unchanged: the run on this section's commit is linked in the done comment (the Test step time is read there against 140 s). Before it, run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47053001876 on 49e886a: success, Test step 06:49:45 to 06:51:14, 89 s. Fixed-code runs so far: 88, 139, 106, 116, 89 s, all within 140 s. `tests/acceptance/card-49` unchanged since b6053b4.
- Pull request ready for review: PR #60, not a draft.
- Gaps kept: no test for `openApp`'s Chrome-failed-to-start path; PR #60 still shows card #46's commits until PR #53 merges (then rebase on main). Local `afterAll` hook timeouts are risk #61, not this card's.
- Worked in a fresh clone at `.prime/tmp/#49/work` (the programme folder has no remote); no tests were run from it, so the `#` in the path did not matter.

### Parked again: card #31's pins (main moved)
The pipeline on 57be9e1 (run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47104182512, a pull-request run on the merge with main) failed: 67 of 68 files passed; the one failure is card #31's `AC8.1 the existing test files are unchanged` (`tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js:77`). Card #31 (PR #59, merged to main as c5f0239 after this card's last green run) pins the blob ids of every earlier test file, including the pin files of cards 27, 28, 29, 30, 36 and 42 that this card's exception lets update. Its own pin lines are outside the exception, and SA-2 keeps existing tests unchanged, so the lead does not touch them. Log: `.prime/tmp/#49/run-47104182512-failed.log` in the programme folder. Card #46 (PR #53, same exception pattern) will meet the same check once rebased.
Question to the person: extend the exception to card #31's six pin lines for those files (default), or wait for card #52 (pins that stop following helper fixes), now in Ready.

## Build (after the person's answer on card #31's pins), the card lead, 2026-12-03

The person answered "OK" (2026-12-03 12:32Z): extend the exception to card #31's six pin lines for the pin files of cards 27, 28, 29, 30, 36 and 42, bring the branch up to main and send to review.
- Merged main c5f0239 (card #31) into the branch (merge commit, no force push; clean). Then `follow-pins-2.mjs` (the earlier script with card #31's pin file added to the plain pin files) changed exactly those six lines in `tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js` and nothing else (commit 9e7058e). No code change.
- Not merged: card #46's newer commits (6d8a982..9568453, its send-back and its own answer on card #31). They change card #46's pin file and card #30's pin file beyond pin lines, so this card's AC3.1, which compares with 0fa1273 (card #46's head when this card began), would fail on them; a trial merge showed exactly those two files. The acceptance tests stay unchanged, so the branch follows main only, as the answer said. When card #46 merges, this branch meets its changes and AC3.1's baseline: noted for the person (see "Gaps").
- Local, Node 24: pin tests and card 49, 12 files, 27 of 27 (`build3-pins.log`); full suite 237 of 237 tests, 3 files failing the known local `afterAll` 10 s hook timeout (risk #61; `build3-full.log`). Logs in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/`.
- Pipeline on 9e7058e: linked in the done comment; the Test step is read there against AC3's 140 s.

### Gaps
- Card #46 (PR #53) and this card both change `card-36/browser.js` pins; whichever merges second needs the other's pin lines followed, and this card's AC3.1 baseline (0fa1273) does not hold once card #46's later commits land. Card #52 would end this.
- Kept: no test for `openApp`'s Chrome-failed-to-start path.

## Build (after Verify's send-back: PR #60 conflicted with main), the card lead, 2026-12-03

Tess and Scully sent the card back: card #46 (PR #53) merged to main as d41b506 after this card's last green run, and PR #60 conflicted in card #31's and card #46's pin files. Both verifiers said Build can resolve it within the person's exceptions; no question asked.
- Merged origin/main d41b506 (merge commit 485dcc8, no force push). The two conflicted files were taken as on main, then `follow-pins-2.mjs` set the allowed pin lines: card #31's six pin-file lines, and in card #46's AC2 the PINS ids (27, 28, 29, 42, 30, 31) and the EXISTING lines for `kit-build.js` and card #36's pin file. Card #46's BROWSER stays at main's id, as its test substitutes it.
- Check: every changed line in the pin files of cards 27, 28, 29, 30, 31, 36, 42 and 46 against main d41b506 is an id-only pin line naming `kit-build.js`, `card-36/browser.js` or a pin file (72 of 72 lines; `pins-vs-main.diff` in the scratch clone folder).
- Card #49 AC3: recorded ids re-derived on main d41b506 (Scully's finding: the 0fa1273 baseline no longer matched main), now 76 files, card #31's tests and `finding-query.test.ts` included, and card #31's pin file added to PIN_FILES. The assertions are unchanged. The title and comment now say 140 s (the person's answer at 12:05Z), as Scully noted.
- Local, Node 24: 9 pin test files, 19 of 19; build OK; full suite 68 files, 240 of 240 in 141 s (`test-full.log` in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#49/`, programme folder). Not proof: the pipeline run is linked in the done comment.

## Build (after Verify's send-back: card #33's pins), the card lead, 2026-12-04

Verify sent the card back (Tess: card #33, merged to main as 05c4111 after this card's last green run, pins the 8 pin files this card updates, so its AC7.1 fails on the merge). The person answered "OK": extend the exception to card #33's pin lines in the 8 files.
- Merged origin/main 05c4111 (merge commit, clean, no force push).
- `tests/acceptance/card-33/AC7-builds-existing-tests-unchanged.test.js`: exactly 8 lines changed, the EXISTING ids of the pin files of cards 27, 28, 29, 30, 31, 36, 42 and 46, set to their blob ids on this branch. Nothing else in the file changed.
- No code change; card #49's acceptance tests unchanged since e0fcd7a. Decision: card #49's AC3 recorded ids were not re-derived on 05c4111. AC3.1 checks only the files recorded on d41b506, which still hold; card #33's files are not in it, and the only change to them is the 8 pin lines the person allowed (checked by the diff above).
- Local, Node 24: full suite 75 files, 259 of 259 in 169 s (`build4-test.log` in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/`). Not proof: the pipeline run is linked in the done comment.

## Checkpoint, the card lead, 2026-12-03 (context past half its budget; superseded by Build above)
- Where: Test design done; card moved to Ready to build and released. Next: Build.
- Clone: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/work` on `card/49-test-server-late-requests` (not the brief's `#` worktree).
- The fix is ready as a patch, tried locally, not committed: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/build-fix.patch` (`git -C <clone> apply <patch>`). It holds `kit-build.js` (`serve`: try/catch, 400/404, `close()` promise with `closeIdleConnections`, 5 s `closeAllConnections` timer, never rejects, idempotent), `card-36/browser.js` (`openApp().close()`: `await browser.close()` then, in `finally`, `await server.close()` and `removeCopy`; error path awaits `server.close()`), and the pin lines of cards 27, 28, 29, 30, 36, 42, 46 following the new ids.
- Pins: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-49/scripts/follow-pins.mjs <clone>` recomputes every allowed pin line after any change to either helper (follows each pin test's own comparison; idempotent). Rerun it after any edit to the helpers, then run `vitest run existing-tests-unchanged tests/acceptance/card-49`.
- With the patch: 25 of 25 in the 8 pin test files and card 49 locally. Full suite not yet run with the fix.
- Build to do: apply the patch, run the full suite, commit, push; pipeline green with Test step at most 94 s (AC3); sensitivity: revert the order in `openApp().close()` alone (AC1 fails), remove the handler's try/catch alone (AC2 fails), edit one pinned file (AC3.1 fails); mark PR #60 ready; move to Ready for review with `--release`. PR #60 targets main and shows card #46's commits until #53 merges.
