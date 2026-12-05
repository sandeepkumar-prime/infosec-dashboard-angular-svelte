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
- Card #68's new baseline: the main it merged onto, 14646cc. For the 89 files of its table, ids at 14646cc and at eb178de are the same (#70 changed only the AC6 file, which the table leaves out, and added files not in it).
- Under SA-5 the refresh is allowed: it follows the test files as they are on main; this card changes no test itself. The refresh and main's commit are recorded here at each merge of main.

### Slice
One slice (`prime:slicing`): two data files, one pull request, well under a day.

### For Plan (the person's criteria), proposed defaults
1. AC1: `tests/acceptance/pins.json` is the output of `npm run pins:refresh` on the branch merged with the latest main; card #52's AC1 and AC3 tests pass.
2. AC2: card #68's AC3.1 compares with the main it merged onto (14646cc): only the ids of the entries it already has change, and the commit named in it; no entries added or removed. It passes.
3. AC3: no app code, no test logic, no expected value and no other test file changes: the pull request's diff against main is `pins.json`, that one table and its baseline text, and this card file. The full suite and the pipeline pass on the pull request, merged with the latest main.
