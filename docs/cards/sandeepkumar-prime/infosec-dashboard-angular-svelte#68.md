# Card #68: Make main's pipeline pass again (card #32's reload test AC6.4)

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68
Branch: `card/68-reload-test-main-green`, made from main 58e01c8.
Issue record: #67 (the person's answer: OK to this fix card).

## Assess, the card lead, 2026-12-04

### Where the application sits and how it is tested
- Repository root is the app (SvelteKit, Node 24). Commands as in `.prime/facts.md` "Build and test": `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest).
- Baseline on main 58e01c8, this machine (macOS, Node 24.22.3): 300 of 300 tests pass, 82 of 83 files; the 83rd file (card-32 AC5) failed only its `afterAll` (Chrome close over the 10 s hook timeout, a local machine effect already known, not this card). AC6.4 passed locally.
- Pipeline: `.github/workflows/ci.yml`, one job `build-and-test` (Install, Build, Type-check, Test).

### Change map
- The failing test: `tests/acceptance/card-32/AC6-submit-and-effects.test.js`, AC6.4, lines 131-134 (the reload and its wait). Its helpers: `tests/acceptance/card-36/browser.js` (`Page.send`, `Page.waitFor`, `goto`), `tests/acceptance/card-27/dashboard.js` (`readCard`), `tests/acceptance/card-32/drawer.js` (`markWindow`, `sameWindow`, `openAt`).
- No other test reloads the page (`grep Page.reload|location.reload` finds only AC6.4).
- App code: none needs to change (see the cause below).

### Cause, from evidence: the test reads before the reloaded Dashboard is drawn; the app keeps its data
1. Main's merge commit 58e01c8 has the same tree as #32's branch head 6dc0ab0 (`git diff 6dc0ab0 58e01c8` is empty). So the code is the same where it passed and where it failed: the failure is timing, not a merge effect of #49 or #33.
2. AC6.4 is intermittent, not "always red on main". Runs that hold main 58e01c8: AC6.4 failed in 47358217422 (main) and 47364292297 (#34, c39001b); it passed in 47360825129 and 47361668703 (#52), 47365423040 (#34), 47370420671, 47371082916, 47372827033 (#55, other tests failed there).
3. In the main failure, line 135 (`sameWindow` is null: the page is the new document) passed and line 136 read no Critical card: the reloaded page existed but had not drawn yet.
4. The mechanism: the DevTools call `Page.reload` answers when the reload is started, before the new page replaces the old one. AC6.4 then waits for `readyState === 'complete'` and 7 `.stat-card`s, which the OLD page (the Dashboard of AC6.3) already satisfies. The wait ends at once; by the next read the new page is there but empty.
5. Probe (`infosec-dashboard-angular-svelte#68/reload-probe.test.js`, outputs `out1.json`, `out2.json` beside this file; it replays AC6.0-AC6.3's session, then AC6.4's own reload, wait and read, and then samples the page every 20 ms; Chrome's CPU throttling stands in for a slow CI runner):
   - Run 1, 5 rounds each at CPU rate 1, 4, 8, 16: rate 1 passed 5 of 5 (wait 142-160 ms); rates 4, 8, 16 failed 15 of 15 exactly as CI did (wait met in 9-49 ms, marker null, Critical null).
   - Run 2, the wait made to report which page met it: every early read was met by the old page ("same document"), including 1 of 3 at rate 1; each passing read was met by the new page.
   - In all 29 rounds the reloaded Dashboard then showed Critical 4 and Resolved 6, 80-370 ms after the reload. The app does not lose data on reload; the mock data comes back every time.
6. Conclusion: test timing is at fault. By the card, only how AC6.4 waits may change, with the person's word; its expected values stay.

### Change readiness
`change-readiness`'s `change.py` could not run here (SyntaxError under this machine's Python 3.9; logged in `prime-usage-issues.md`). My judgement instead: proceed with review. The change is test-only (one wait in one test, or one helper method), no app code; the probe above is a check that tells the old wait from a correct one (fails 15 of 15 when throttled vs. the new page met).

### Side-by-side
Not needed for behaviour: no app change is proposed. The probe shows the Svelte app restores Critical 4, Resolved 6 on reload, as MIGRATION_VALIDATION E13 expects of Angular.

### Slice
One slice: one wait in one test (or one helper), under 30 lines with its new test, a person can try it by running the suite. No split.

### Things to know for Plan and Build
- SA-2 forbids changing existing tests; the card itself says only the wait may change, with the person's word. That word is the question's item 2.
- Card #52's branch pins this test file's blob (494ce57). Whichever of #52 and #68 merges second refreshes that pin under SA-5.
- `goto()` in `card-36/browser.js` waits for `readyState === 'complete'` after `Page.navigate`; it has not failed in any run seen, so it is left alone.

### Decisions a person will need (Plan's question, with my defaults)
1. Criteria (default):
   - AC1 AC6.4 waits for the reloaded page (the pre-reload page gone, the Dashboard drawn) before it reads; its expected values are unchanged: Critical 4, Resolved 6, donut 21 OPEN RISKS; F-1001 Open, "Overdue by 7 days", one history entry; table row Open.
   - AC2 A new test replays AC6.4's reload under slowed CPU (Chrome throttling 4x and 8x, 5 rounds each) and shows the reloaded Dashboard read is Critical 4 and Resolved 6 every round; the same replay with the old wait reads too early.
   - AC3 No app code changes; every other existing test file is unchanged and passes; the pipeline passes on the pull request and on main after the merge.
2. How the wait changes (the person's word the card asks for): (a) default: change AC6.4's wait line in the test file; (b) leave the test file as it is and make the shared browser helper's reload wait for the new page; (c) other.
3. Consequence: contained (test code only; no data, security, money or other teams' code).

## Plan, the card lead, 2026-12-04

Asked the person one batched question (criteria, how AC6.4's wait changes, consequence mark), with defaults as in Assess's "Decisions a person will need": https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68#issuecomment-7417420643. The card is parked in Plan, labelled blocked, claim kept. Next step after the answer: copy the criteria onto the card word for word, write the design and roadmap here, have a fresh reader check it, then Test design (AC2's throttled replay first, red on the old wait).

## Plan (closed), the card lead, 2026-12-04

The person answered "OK" (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68#issuecomment-7417420643): the three default criteria, the wait changes in AC6.4's own wait line (item 2 (a)), consequence contained. The criteria are copied word for word into the card's description.

Consequence: contained (test code only: one wait line in one test, new tests beside it; no app code, data, security, money or other teams' code)

### Design
- **AC6.4's wait line** (`tests/acceptance/card-32/AC6-submit-and-effects.test.js`, the `waitFor` right after `Page.reload`) becomes one line that holds only on the reloaded page, drawn: the pre-reload marker is gone (`window.__card32 === undefined`, the marker AC6.0 set and `sameWindow` reads), `readyState === 'complete'`, at least 7 `.stat-card`s, the Critical Risks card shows a value, and at least 5 `.panel`s (AC6.4 also reads the donut). Timeout stays 10 s, `.catch` stays, so a page that never draws still fails on the expected values. No other line of the file changes.
- **AC1 test** (`tests/acceptance/card-68/AC1-ac64-waits-for-reloaded-page.test.js`, static): (1) the AC6 file, with the one wait line after `Page.reload` blanked, has the blob id that main 58e01c8's file has blanked the same way, so the expected values and every other line are unchanged; (2) that wait line names the old-page marker and the drawn Dashboard (stat cards with the Critical value).
- **AC2 test** (`tests/acceptance/card-68/AC2-reload-on-slowed-cpu.test.js`, browser): one Chrome via `card-32/drawer.js` `openApp`. Each round replays AC6.0-AC6.3's session at normal speed (resolve F-1001, close the drawer, sidebar to the Dashboard: Critical 3), sets Chrome CPU throttling, reloads, waits, reads Critical and Resolved. The wait is AC6.4's own line, read from the AC6 file at run time (so the test proves the line the pipeline runs, not a copy). Rates 4 and 8, 5 rounds each: every round must read Critical 4, Resolved 6. Control in the same test: the old wait (main's line, kept as a literal) replayed the same way at 4x and 8x, 5 rounds each, must read too early (not Critical 4 / Resolved 6 on the reloaded page) in at least one round; Assess saw it do so in 15 of 15. Throttling reset to 1 at the end and before each session.
- **AC3 test** (`tests/acceptance/card-68/AC3-app-and-other-tests-unchanged.test.js`): blob ids of every tracked file on main 58e01c8 outside `docs/`, except the AC6 file (guarded by AC1), recorded; each must match. That covers app code (`src/`), every other test and helper, and the build and pipeline configuration. "Passing" and "pipeline green on the pull request" are read from the pipeline run on the PR (card file); "on main after merge" is Release's check.
- No change to `browser.js` or any helper (the person chose (a)).

### Roadmap
1. Test design: write AC1, AC2, AC3 tests; commit; open the draft PR; the pipeline shows AC1 and AC2 red (AC2: the AC6.4 line still the old wait), AC3 green (a guard, already true before the build).
2. Build: change the one wait line; run the suite locally and AC2 several times; push; pipeline green.
3. Sensitivity: put the old wait back in a copy and show AC1 and AC2 fail; record it.
4. Ready for review.

### Decisions I took (SA-3)
- AC2 reads AC6.4's wait from the file, not a shared constant: the person chose to change only the wait line, so an import line in the AC6 file would be a second change.
- AC3 pins all tracked files outside `docs/` rather than only tests: AC3 also says no app code changes, and the pipeline checks out one commit, so recorded ids are used, not a diff (as cards #42 to #49 did). If main moves, the pins follow main at the merge under SA-5, recorded here with main's commit.
- Card #52's branch pins the AC6 file's blob (494ce57); whichever of #52 and #68 merges second refreshes that pin (SA-5).

### Fresh read of the design (Archie, a specialist with fresh context), and how each finding is resolved
1. Must fix: AC3 pinning `src/` app code would turn #68's AC3 red on main as soon as any app card merges, the failure this card exists to end. **Resolved:** AC3's test pins only the existing tests and helpers (`tests/`, the unit tests in `src/`), `vite.config.js` and `ci.yml`, as cards #27 to #49 did. "No app code changes" is shown by the pull request's diff against main, recorded at Build.
2. Should fix: the control ("old wait reads too early at least once in 10 rounds") rests on a macOS probe; a fast Linux runner could pass all rounds. **Resolved:** the control stops at its first early read and also tries 16x (up to 15 rounds).
3. Should fix: a round proves something only if the page carried AC6.1's marker before the reload. **Resolved:** each reload records `marked` (the marker read just before `Page.reload`); AC2.1 requires `marked: true` in every round, and the control counts only marked rounds. Each round already starts with a fresh load (`openAt`, a full `Page.navigate`).
4. Should fix: a read during the page swap can throw. **Resolved:** a read that throws counts as null (too early).
5. Should fix: run time. **Resolved:** each AC2 test has a 600 s timeout. The Test step's time is checked on the pull request's run against main's (#49's 140 s bound is #49's criterion, not this card's; recorded at Build).
6. Note: the wait might wrap. **Resolved:** AC1 and AC2 take the wait as the lines between `Page.reload` and the first `expect`.
7. Note: the new wait line is sound and within the person's choice (a). No action.
8. Note: #52's pin and AC1's blanked-file pin both break if a later card edits the AC6 file. **Answered:** SA-5 covers it; the pin refresh and main's commit go here when it happens.

Plan's exit criteria: criteria written by a person are on the card (description, copied from the answer); design and roadmap committed here; a fresh reader's findings all resolved or answered above.

## Test design, the card lead, 2026-12-04

Tests committed on their own, before any build: d63478b (`tests/acceptance/card-68/`). Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/70

| Criterion | Test | Red run on d63478b (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47383990067) |
|---|---|---|
| AC1 | `AC1-ac64-waits-for-reloaded-page.test.js`: AC1.1 the AC6 file with AC6.4's wait blanked equals main 58e01c8's (expected values unchanged); AC1.2 the wait needs the marker gone and the drawn Critical card | AC1.1 passes (nothing else changed), AC1.2 fails (old wait) |
| AC2 | `AC2-reload-on-slowed-cpu.test.js`: AC2.1 AC6.4's own wait (read from the file), 4x and 8x, 5 rounds each, every round marked before the reload and Critical 4 / Resolved 6 after; AC2.2 control, the old wait reads too early (stops at the first early read; 4x, 8x, 16x) | AC2.1 fails (Critical and Resolved null after the old wait); AC2.2 passes (the old wait read too early on the Linux runner too) |
| AC3 | `AC3-app-and-other-tests-unchanged.test.js`: 98 pinned files (every existing test and helper, `vite.config.js`, `ci.yml`) as on main 58e01c8; plus, at Build, the pull request's diff (no `src/` app code) and the pipeline runs | AC3.1 passes: a guard, already true before the build. Exempt from "red first": it guards what must not change |

Local run first (macOS, Node 24): the same 2 failed and 3 passed.
In the red run AC6.4 itself passed (it is intermittent, as Assess found); that is why AC2 exists.
Test step in this run: 148 s (17:10:11 to 17:12:39 UTC); the AC2 file took 43 s.

Sensitivity check for Build: put the old wait back in AC6.4 (a copy) and run AC1 and AC2: AC1.2 and AC2.1 must fail. Also make the new wait omit the marker check (`window.__card32 === undefined`): AC1.2 must fail.

## Build, the card lead, 2026-12-04

The change, 1e5ca90: AC6.4's one wait line (`tests/acceptance/card-32/AC6-submit-and-effects.test.js`, after `Page.reload`) now waits for `window.__card32 === undefined` (the pre-reload page gone), `readyState === 'complete'`, at least 7 stat cards, at least 5 panels, and a value on the Critical Risks card. Timeout and `.catch` as before; every other line of the file unchanged (AC1.1). No acceptance test changed after d63478b.

Main has not moved since the branch was made (58e01c8), so no pin refresh was needed (SA-5).

### Exit criteria
- The pipeline on the latest commit passes, the acceptance tests unchanged: run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47385696281 on 1e5ca90, 86 of 86 test files; AC1.1, AC1.2, AC2.1 (34 s), AC2.2, AC3.1 and AC6.4 pass. The card-file commit after it is rerun by the pipeline too (linked in the done comment).
- The pull request is ready for review: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/70

### Per criterion
| Criterion | Proof |
|---|---|
| AC1 | AC1.1 and AC1.2 pass in run 47385696281; AC6.4 passes there with its expected values unchanged |
| AC2 | AC2.1 passes in run 47385696281 (every round marked before the reload, Critical 4 / Resolved 6 after); AC2.2 control passes (the old wait read too early) |
| AC3 | `git diff --stat origin/main` outside `docs/`: only the AC6 file (1 line) and the new `tests/acceptance/card-68/` files; no file under `src/`. AC3.1 passes (98 pinned files unchanged). All 86 test files pass on the PR. "Pipeline green on main after merge" is Release's check after the person merges |

Test step time: 148 s on 1e5ca90, against 145 s on main's run 47358217422 (the AC2 file adds about 41 s, run beside the others).

### Sensitivity check (scratch copies, outside the repository)
1. AC6.4's wait put back to main's line: AC1.2 and AC2.1 fail (AC2.1: Critical and Resolved null after the reload); AC1.1 and AC2.2 pass.
2. The new wait without the marker check: AC1.2 fails.
So the tests tell the fix from the old wait and from a weaker one.

### Local run (macOS, Node 24) on 1e5ca90's tree
The card's four files: 10 of 10 pass. Full `npm test`: 304 of 305; the one failure was card #27's AC6.1 hover lift ("expected 0 to be less than 0" on Critical Risks), a file this card does not touch; it passed when run alone and passes in the pipeline. A hover-timing flake under this machine's load, not this card's.

## Build again after Verify's send-back, the card lead, 2026-12-05

### What Verify found
PR #70 (head b8c3fd1) was merged into main at eb178de while its head was 16 commits behind main: card #52 (one pin list, `tests/acceptance/pins.json`, and every earlier pin test rewritten to read it) had merged in between, and PR #70's only green run was on the older base. Main eb178de, run 47476683760: 5 failures, all pins, none in the reload fix (AC6.4, AC1, AC2 pass there):
- card #52 AC1.2, AC1.5: card #68's three test files are not on `pins.json`;
- card #52 AC1.3, AC3.3: `pins.json` still holds card #32 AC6's id from before card #68's approved wait-line change;
- card #68 AC3.1: its recorded ids are main 58e01c8's, and card #52 rewrote 11 pin tests since.

### The change (e8c0c2b, on a branch made from main eb178de; PR #70 is merged, so this is a follow-up PR)
Pins only, as standing answer SA-5 allows; no test logic, no app code:
1. `npm run pins:refresh`: `pins.json` gains card #68's three test files, and card #32 AC6's id moves from 494ce57 (main 58e01c8 and 14646cc) to c518b69 (b8c3fd1, card #68's approved edit). No other entry changed.
2. Card #68 AC3.1's recorded ids follow main eb178de by the same rule as at 58e01c8 (every file under `tests/` and every `*.test.*` under `src/`, plus `ci.yml` and `vite.config.js`, less card #32's AC6 file, card #68's own files and `pins.json`). Checked: the rule run on 58e01c8 gives the old list byte for byte. On eb178de it refreshes the 11 pin tests card #52 rewrote and adds card #52's six tests, `card-52/files.js` and `pins.js`. The base named in the test's comment and title moved from 58e01c8 to eb178de with the ids. Scripts: scratch folder `scripts/recorded.mjs`, `scripts/splice.mjs` (outside the repository).

Main's commit recorded for SA-5: eb178de.

### Local run (macOS, Node 24) on e8c0c2b's tree
Full `npm test`: 340 of 340 tests pass; 3 files report the known end-of-file Chrome close timeout (`afterAll(closeApp)`, 10 s; risk record of the "afterAll timeout", not this card's). Those three files with cards #52 and #68's tests, rerun: 12 of 12 files, 58 of 58 tests pass.
Note: the scratch folder's path holds a `#`, and Vite cannot load any test from such a path (92 of 92 files "Cannot find module"); the run used a worktree at `.prime/tmp/card-68-run`.

### For the person
PR #70 was merged while main was red and its head was behind main; its green run did not prove the merged result. This follow-up PR is 0 behind main eb178de; if main moves before the merge, the pins need refreshing again (SA-5).

### Checkpoint: card #74 already does this fix, with the person's own criteria
After opening draft PR #76 I found card #74 ("refresh the pin list after #52 and #68 merged"): the same pin refresh, with criteria the person agreed (its AC2: card #68's AC3.1 moves to 14646cc, ids only, no entries added or removed). PR #75 is built and reviewed, green merged with main eb178de (run 47490937055), not yet merged. My AC3.1 refresh differs (base eb178de, 8 entries added), so #75 and #76 conflict and only one can merge. Card #74's criteria are the person's; #76 is a duplicate. Card #68's remaining exit criterion ("pipeline green on main after merge") is met when the person merges #75 and main's run passes. Parked with one question; next step: once #75 is merged and main's run is green, close #76 and send #68 to Ready for review (or straight to Verify, the person's call).
