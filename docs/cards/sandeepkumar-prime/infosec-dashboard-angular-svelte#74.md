# Card #74: Make main's pipeline pass again (refresh the pin list after #52 and #68 merged)

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/74
Branch: `card/74-refresh-pins-after-52-68`, made from main eb178de.
Main's red run: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47476683760

## Assess, the card lead, 2026-12-05

### Where the application sits and how it is tested
- Repository root is the app; commands as in `.prime/facts.md` "Build and test": `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest). The pin list is rewritten by `npm run pins:refresh` (`scripts/refresh-pins.mjs`, card #52).
- Baseline on main eb178de, this machine (macOS, Node 24.22.3): build and type-check pass; tests 335 of 340 pass, 89 of 92 files. The 5 failures are exactly main's red run's:
  - card #52 AC1.2 (3 test files not on the list: `tests/acceptance/card-68/AC1-`, `AC2-`, `AC3-`), AC1.3 and AC1.5 (`tests/acceptance/card-32/AC6-submit-and-effects.test.js` differs from its listed id), AC3.3 (the same, seen through every pin test);
  - card #68 AC3.1 (11 files differ from main 58e01c8: the 11 earlier "existing tests unchanged" files card #52 rewrote to read the list).

### Change map
- `tests/acceptance/pins.json`: data only; rewritten by `npm run pins:refresh`.
- `tests/acceptance/card-68/AC3-app-and-other-tests-unchanged.test.js`: its recorded ids (the `RECORDED` table), and the baseline commit named in its comment and test title. Nothing else in it.
- The 11 files whose recorded ids move: `tests/acceptance/card-{27/AC8,28/AC7,29/AC6,30/AC6,31/AC8,32/AC7,33/AC7,36/AC8}-builds-existing-tests-unchanged.test.js`, `card-42/AC4-`, `card-46/AC2-`, `card-49/AC3-existing-tests-unchanged.test.js`. They are read, not changed.
- No app code (`src/` other than unit tests is untouched), no other test file, no helper, no configuration.

### Cause
`main` does not require a branch to be up to date before merging. PR #65 (card #52) merged at 14646cc with a list of every test file's id; PR #70 (card #68) was green on a main before 14646cc and merged as eb178de (parents 14646cc and b8c3fd1). It added 3 test files and changed card #32's AC6 file (one wait line, agreed on card #68) without the list, and its AC3.1 still holds the ids of main 58e01c8, from before card #52 rewrote 11 pin tests.

### What the change would really do
- No behaviour of the app changes, so no side-by-side run of old and new is needed: the diff touches no file under `src/` and no file the app build reads. Proof will be the diff against main and the pipeline.
- Change readiness, decided here without the full skill run (SA-3: the agent decides the tool): **proceed with review**. Two data edits to tests' recorded ids; the risk is a refresh that hides a real test change, which the review and the diff against main (only `pins.json` and the one table changing) guard.
- Card #68's new baseline: the main it merged onto, 14646cc. For the 98 entries of its table (84 test files, plus helpers, ci.yml and vite.config.js), ids at 14646cc and at eb178de are the same (#70 changed only the AC6 file, which the table leaves out, and added files not in it).
- Under SA-5 the refresh is allowed: it follows the test files as they are on main; this card changes no test itself. The refresh and main's commit are recorded here at each merge of main.

### Slice
One slice (`prime:slicing`): two data files, one pull request, well under a day.

### For Plan (the person's criteria), proposed defaults
1. AC1: `tests/acceptance/pins.json` is the output of `npm run pins:refresh` on the branch merged with the latest main; card #52's AC1 and AC3 tests pass.
2. AC2: card #68's AC3.1 compares with the main it merged onto (14646cc): only the ids of the entries it already has change, and the commit named in it; no entries added or removed. It passes.
3. AC3: no app code, no test logic, no expected value and no other test file changes: the pull request's diff against main is `pins.json`, that one table and its baseline text, and this card file. The full suite and the pipeline pass on the pull request, merged with the latest main.

## Plan, the card lead, 2026-12-05

### Proposed criteria (the person decides; the agreed text replaces this)
- AC1: `tests/acceptance/pins.json` lists every test file with its id as on the branch merged with the latest main, written by card #52's `npm run pins:refresh`; card #52's tests pass.
- AC2: card #68's AC3.1 compares with the main it merged onto (14646cc) instead of 58e01c8: only the ids of the files it already lists, and the commit it names, change; it passes.
- AC3: no app code, no test logic, no expected value and no other test file changes (the pull request's diff against main shows only `pins.json`, card #68's recorded ids and baseline text, and this card file); build, type-check and the full test suite pass in the pipeline on the pull request, merged with the latest main.

Reference gates (`.prime/facts.md`): Karma test runner, TypeScript type checking via the build, no linting, no coverage threshold. None is touched by this card; the Svelte app's own build and `npm run check` stay in the pipeline (AC3).

### Design
Two data edits, nothing else:
1. In `tests/acceptance/card-68/AC3-app-and-other-tests-unchanged.test.js`, set each `RECORDED` id to the file's git blob id on main (14646cc; same as eb178de for these files), and name 14646cc instead of 58e01c8 in the comment and the AC3.1 title. Computed by a one-off script, not by hand. No entry added or removed (the default of the question's item 2).
2. Run `npm run pins:refresh` after step 1 (the AC3 file's own id changes with step 1, and the list must hold it).
3. Merge the latest main into the branch; if main moved, redo 1 and 2 against it (SA-5), and record main's commit here.
4. Run build, type-check and the full suite; push; the pipeline on the pull request must pass.

### Tests (Test design)
Exempt from new tests, decided here (SA-3): the acceptance tests for AC1 and AC2 already exist and are red on main (card #52's AC1.2, AC1.3, AC1.5, AC3.3; card #68's AC3.1; red run 47476683760). AC3 is checked from the pull request's diff and pipeline. A new test file would itself have to join the pin list, the very burden this card clears.

### Roadmap
1. Card #68's table and baseline text (one commit). 2. Pin list refresh (one commit). 3. Merge latest main, redo if needed, full suite, pull request ready.

### The person's answer
"OK" to all three defaults: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/74#issuecomment-7432656677. The criteria AC1 to AC3 are copied onto the card's description; card #68's table changes only the ids it already lists.

Consequence: contained (two test data files; no app code, data, security, money or other team's code)

### Fresh read of the design (Archie, fresh context), and how each finding is resolved
Archie applied both edits to a throwaway copy: 13 lines change in card #68's file (11 ids, the comment, the title), the refresh adds 3 entries and changes 2, and card #52's folder and card #68's AC3 file then pass (7 files, 37 tests). Order (table, then refresh) confirmed; the exemption from new tests judged sound.
1. The table has 98 entries, not 89: corrected in Assess above. The conclusion holds (all 98 equal at 14646cc and eb178de).
2. If main moves before this merges and changes a file in card #68's table (open PR #69 changes `card-42/AC2-profile-removal-retried.test.js`), AC2's fixed baseline 14646cc and SA-5 would pull apart. Resolved: at each merge of main into this branch, if any table file differs from 14646cc, stop and ask the person rather than reinterpret AC2. Today main is still eb178de.
3. Main can go red again the same way: open PRs #69, #72, #73 change `pins.json`, and main does not require a branch to be up to date. Not this card's to fix; each of them must merge main and refresh after this card merges. Risk flag for Pim: the up-to-date rule on main is the administrator's call (already in the usage log as P-94).
4. Card #68's table still pins helpers, ci.yml and vite.config.js, against card #52's "a helper change touches no pin". Out of scope (the person chose ids only); a possible follow-up card for the person.
5. The refresh reads whatever is on disk: run it only on a clean `git status`. Added to the roadmap.
Noted: the refresh also takes in card #68's change to card #32's AC6 file, which card #68's own criteria allowed.

## Test design, the card lead, 2026-12-05

Exempt from new tests (decided in Plan; the fresh reader judged it sound). Each criterion's test already exists and was committed before this build:
- AC1: card #52's `tests/acceptance/card-52/AC1-one-list-of-test-file-ids.test.js` (AC1.1 to AC1.5) and `AC3-helper-change-touches-no-pin.test.js` (AC3.3), with the rest of card #52's folder.
- AC2: card #68's `tests/acceptance/card-68/AC3-app-and-other-tests-unchanged.test.js` (AC3.1).
- AC3: the pull request's diff against main, and the full suite in the pipeline.

Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/75.
Red run on the pull request's first commit 1f8f053 (merged with main eb178de by the pipeline): https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47484423846. 3 test files failed, 89 passed: card #52's AC1.2, AC1.3, AC1.5 and AC3.3, and card #68's AC3.1, the same 5 as main's red run 47476683760.

## Build, the card lead, 2026-12-05

Main is still eb178de (fetched before each step), so the branch already holds it and the refresh is against it (SA-5: refresh recorded here with main's commit).
1. b699b01: card #68's AC3.1 table set to each file's git blob id at 14646cc (computed by a one-off script with `git rev-parse 14646cc:<path>`, not by hand), and 14646cc named instead of 58e01c8 in its comment and title. 11 ids changed (the 11 pin tests card #52 rewrote); no entry added or removed. Card #68's own table and the files it lists are unchanged on main between 14646cc and eb178de.
2. 6f740ee: `npm run pins:refresh` on a clean tree: 3 entries added (card #68's three test files), 2 ids changed (card #32's AC6 file, as changed by card #68 with the person's agreement there; card #68's AC3 file, after step 1).

### Exit criteria
- The pipeline on the latest code commit passes: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47490584831 (6f740ee, merged with main eb178de): build, type-check, 92 of 92 test files. The same tests failed on the first commit: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47484423846. The final card file commit's run is linked on the card.
- Acceptance tests unchanged: no test logic is touched. AC1: card #52's AC1 and AC3 pass (and the whole card-52 folder). AC2: card #68's AC3.1 passes. AC3: `git diff --stat origin/main` shows only `tests/acceptance/pins.json` (7 lines), card #68's AC3 file (13 lines: 11 ids, comment, title) and this card file.
- Local full suite on this machine (macOS, Node 24.22.3): build and type-check pass; 339 of 340 tests. The one failure, card #27's AC7.1, hit its 10 s `beforeEach` hook timeout during the full parallel run (a dynamic import under load, a local machine effect like the one card #68 recorded). Run alone it passes, 8 of 8, and it passes in the pipeline.
- Sensitivity check: the acceptance tests are the ones that were red without this change (runs above), and they turn green with it. Nothing more to mutate: the change is data.
- Pull request #75 marked ready for review.

### Gaps and notes
- If main moves before the merge and changes a file in card #68's table, AC2's fixed 14646cc baseline and SA-5 pull apart: ask the person (the fresh reader's finding 2).
- Open PRs #69, #72 and #73 also change `pins.json`; each needs to merge main and refresh after this card merges.
