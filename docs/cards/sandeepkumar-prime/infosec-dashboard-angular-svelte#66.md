# Card #66: Line the finding drawer's header up with the Angular app's (1 px higher in Svelte)

## Assess, the card lead, 2026-12-04

### Where the work is
- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte, branch `card/66-drawer-header-align` from main at 58e01c8.
- Worktree: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-66/work` in the programme folder (a clone; no `#` in the path, see facts). Card #34's harness checked out beside it in `../sbs34` (origin/card/34-side-by-side-acceptance-run at c63dc78), `node_modules` linked from `work`.
- Application folder: the repository root. Node 24.22.3 (local). Commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (as in `.prime/facts.md`).
- Pipeline: `.github/workflows/ci.yml`. Last main run on 58e01c8: failure, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47358217422 (card #32's AC6.4 timing flake, being fixed on card #68; not this card's to fix).

### Tests before the change (58e01c8, local)
- `npm run build` and `npm run check`: pass, 0 errors.
- `npm test`: 83 files, 300 tests passed in the full run; 4 browser files (card-29 AC5, card-31 AC7, card-32 AC5 and AC6) hit vitest's 10 s hook timeout while many Chromes started at once. Rerun alone: 4 files, 25 of 25 pass. So **325 of 325 tests pass**, with the 4 files needing a rerun on this loaded machine. Card #32's AC6.4 passed here.

### Reference (read only)
Angular repository working copy `~/Prime/infosec-dashboard-angular` at 9b6a76d, its build `dist/securescope-360`. Its gates are in `.prime/facts.md` already. Scenario E1 of `docs/MIGRATION_VALIDATION.md`: click F-1001 on `/reports?severity=Critical`; the drawer opens over a dimmed backdrop, row highlighted.

### Cause
The drawer's markup and CSS are the same in both apps. The difference is Angular's component host elements. In Angular the badge row holds `<app-severity-badge>` and `<app-status-badge>`, unstyled elements (display inline, made block as flex items) that wrap the badge. Each host is a block holding one line: the line box has the parent's 14 px font strut, so the host is 18 px tall (17.5 px for the status) and the badge sits on the baseline 1 px lower inside it. In Svelte the `<span class="badge">` and `<span class="status">` are the flex items themselves, so the row is 17 px. The row is 1 px shorter, so the header border and the whole drawer body sit 1 px higher.

Measured in headless Chrome at 1440 px (`#66-evidence/probe.mjs`):

| | header height | badge row (top, height) | badge top | status top |
|---|---|---|---|---|
| Angular | 104 | 69, 18 | 70 | 71.75 |
| Svelte main | 103 | 69, 17 | 69 | 70 |
| Svelte with host spans (prototype) | 104 | 69, 18 | 70 | 71.75 |

### Side-by-side
- Main 58e01c8, `SBS_ONLY=E1,E6` with card #34's `side-by-side/run.mjs`: E1 differs, **2.02%** of pixels (CI saw 1.84%; fonts differ by machine), E6 passes.
- Prototype (`#66-evidence/prototype.diff`: each shared badge component wraps its markup in a plain `<span class="host">`, like Angular's host): full run, **71 of 71 scenarios pass**, 24 of 24 ported unit tests; E1 now 0.010%. Largest other screenshot difference: C4 0.171% (under the 0.5% limit). Reports in the scratch folder, not kept.
- The prototype was reverted; nothing is built yet (tests come first).

### Change readiness
`change.py` could not run (this machine's Python 3.9; already logged as Prime issue P-89). Judged by hand: **proceed with review**. The change is two lines of markup in `src/lib/shared/components/{SeverityBadge,StatusBadge}.svelte`; the badges are used in the drawer (header and history), the findings table, recent alerts and the dashboard's incident table. In table cells an inline wrapper changes nothing; where a badge is a flex item it now matches Angular's host. The full side-by-side run would notice a break on every page (it did not see one). No CSS selector in `src` or `tests` uses a child or sibling combinator on `.badge` or `.status`.

### Change map
- `src/lib/shared/components/SeverityBadge.svelte`, `StatusBadge.svelte`: wrap in a host span.
- Seen in: `src/lib/features/reports/FindingDetail.svelte` (header, history), `FindingsTable.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/routes/dashboard/+page.svelte`.
- Entry points: `/reports/F-1001?severity=Critical` (E1), `/reports`, `/dashboard`.
- Tests: new acceptance tests under `tests/acceptance/card-66/`, with the shared Chrome helpers (`tests/acceptance/card-36/browser.js`, `kit-build.js`). Main's CI has no Angular build, so a pipeline test checks the Svelte geometry against the Angular values recorded above; the pixel proof is card #34's side-by-side run.

### Is it one slice
Yes: one visible fix a person can try (open F-1001, compare), two lines of source, a day at most. No split.

### For Plan (the person's)
- The numbered criteria. Proposed defaults are in Plan's question.

## Plan, the card lead, 2026-12-04

### Design
Give the two shared badge components the wrapper Angular gives them. `SeverityBadge.svelte` and `StatusBadge.svelte` each wrap their markup in one plain `<span class="badge-host">` with no styles: an inline element that, as a flex item, becomes a block holding one line, exactly as Angular's `<app-severity-badge>` and `<app-status-badge>` hosts do. The badge's own classes, text and styles stay as they are. Nothing in the drawer's CSS changes. The class carries no CSS; it only names what the span stands for, for readers and tests.

Why there and not a CSS nudge in the drawer: the cause is the missing host element, and it sits under every badge (drawer header and history, findings table, recent alerts, dashboard incidents). Fixing it once in the shared components keeps the Angular structure (a local rule) and makes every badge lay out as Angular's does; a 1 px margin in the drawer would hide the cause and break when fonts or sizes change. The prototype moved no other scenario (71 of 71).

### Roadmap
1. Test design: acceptance tests in `tests/acceptance/card-66/`, named by criterion, committed before any change; the draft pull request; the pipeline shows them failing on the old markup.
2. Build: the two one-line wraps in `src/lib/shared/components/`. Pipeline green.
3. Proof of the side-by-side criteria: card #34's `side-by-side/run.mjs` run in full against this branch's build, locally and on GitHub (a draft proof pull request that puts this branch on top of card #34's branch, so card #34's Side-by-side workflow runs; never merged), with the report summary kept under `#66-evidence/`.
4. Sensitivity: remove the wrapper from one component at a time; the geometry test must fail each time.

### Proposed criteria (the person's to decide)
- AC1 With the finding drawer open on F-1001 at 1440 px (scenario E1), card #34's side-by-side run (its branch at c63dc78) finds at most 0.5% of the screenshot's pixels differ from the Angular app's.
- AC2 With the drawer open on F-1001 at 1440 px, the header's badge row, each badge's place in it and the header's height are the same as when each badge sits in its own unstyled wrapper element, as Angular's host elements do; a test checks this in the pipeline (no fixed pixel values, because the pipeline's fonts differ).
- AC3 Nothing else changes: every other scenario of card #34's full side-by-side run (c63dc78) passes, as it does on main.
- AC4 The existing tests are unchanged and pass (standing answer 2), the new tests pass, and `npm run build` and `npm run check` (type checking, the counterpart of the reference's `npm run build:prod` with `tsconfig.json`) pass, in the pipeline. The reference has no lint and no coverage threshold (`package.json`, `karma.conf.js`), so none is added.

### Fresh read of the design (Archie, 2026-12-04) and how each finding is resolved
1. Fixed pixel values in AC2 would likely fail in the pipeline (other fonts on ubuntu). Resolved: AC2 now compares the real header with the same badges each put in an unstyled wrapper, in the same browser, so it holds with any font; the values measured here stay as evidence only.
2. The sensitivity step would not catch a missing status wrapper if AC2 checked only row and header height. Resolved: AC2 checks each badge's place in the row too (the status badge sits 1.75 px lower in Angular's layout, 0 in today's Svelte).
3. AC1 and AC3 rest on card #34's unmerged harness. Resolved: the criteria name its commit, c63dc78.
4. "As it does on main" rested on no full main run. Resolved: card #34's pipeline run on c63dc78, which holds main 58e01c8, ran all 71 scenarios: 70 pass, E1 alone differs (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47365423089). A local full run on main hung after scenario C1 (Chrome stopped answering, overnight) and was stopped; the pipeline run stands as the main baseline.
5. The design names the class `badge-host`; the prototype used `host`. Noted: the evidence comes from the prototype, which differs only in the class name (no styles on either).

Proposed consequence mark: contained (layout markup in two display components; no data, security, money or other teams' code).

## Checkpoint, the card lead, 2026-12-05
- Learned: cause and fix as in Assess; prototype passes 71 of 71 locally.
- Decided: shared badge wrapper (`badge-host`), criteria AC1 to AC4 proposed, design read fresh and findings resolved above.
- Open: the person's answer to Plan's question (criteria and consequence mark).
- Next: copy the answered criteria onto the card description word for word, write the `Consequence:` line, finish Plan; then Test design (tests in `tests/acceptance/card-66/`, AC2 as a same-browser comparison with unstyled wrappers), Build, proof run of card #34's harness at c63dc78.

## Plan closed, the card lead, 2026-12-05
- The person's answer: "OK" (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/66#issuecomment-7429136211): AC1 to AC4 as written above, consequence contained. Criteria copied word for word onto the card's description with the `Consequence:` line.
- The base branch merged into the card's branch at 259e66e (its 14646cc, card #52 merged: one pin list `tests/acceptance/pins.json`, `npm run pins:refresh`). No conflict. This card had no pins of its own yet, so SA-5 needed no refresh; its pin test is written from 14646cc's list, and the list is refreshed with `npm run pins:refresh` only to add this card's new test files.

## Test design, the card lead, 2026-12-05

### Tests (commit ecd68d7, before any build; draft pull request https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/72)
| Criterion | How it is shown |
|---|---|
| AC1 | Observed, not a test in this repository: main's CI has no Angular build. Card #34's `side-by-side/run.mjs` at c63dc78, scenario E1, run on this branch's build. In the pipeline: a draft proof pull request whose branch is card #34's c63dc78 with this card's branch merged in, so card #34's Side-by-side workflow runs it (never merged). Locally: `SBS_ONLY=E1`. |
| AC2 | `tests/acceptance/card-66/AC2-drawer-badges-laid-out-as-with-wrappers.test.js` (AC2.1 to AC2.3). In headless Chrome at 1440 px on `/reports/F-1001?severity=Critical` it reads the header's height, the badge row's top and height, and each item's and badge's top and height; then, in the same page, replaces each badge's item with an unstyled `<app-severity-badge>` / `<app-status-badge>` holding a clone of the badge alone (Angular's hosts) and reads again. Each value must agree within 0.05 px. No fixed pixel values. |
| AC3 | Observed: the same proof run of card #34's Side-by-side workflow, all 71 scenarios; every one other than E1 passes, as on main (run 47365423089 on c63dc78). |
| AC4 | `tests/acceptance/card-66/AC4-builds-existing-tests-unchanged.test.js`: AC4.1 every test file on main 14646cc unchanged against `tests/acceptance/pins.json` (card #52's one list); AC4.2 the pipeline runs `npm ci`, build, check, `npm test`. That they pass is read from CI on the pull request. `pins.json` refreshed with `npm run pins:refresh`, which only added the two new files. |

### Red before the build (local, ecd68d7)
- AC2.1 passes; AC2.2 fails: `headerHeight: 103 (Svelte) vs 104 (with wrappers)`; AC2.3 fails: `severity height: 17 (Svelte) vs 18 (with wrappers)`.
- AC4.1, AC4.2 and card #52's tests pass (8 files, 39 of 41, the 2 failures AC2's).
- Pipeline on ecd68d7: red as intended, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47476226703 : 90 of 91 test files pass; only card-66 AC2.2 (`headerHeight: 102 (Svelte) vs 103 (with wrappers)`) and AC2.3 (`severity height: 16 (Svelte) vs 17`) fail. The pipeline's fonts give 1 px less than this machine on both sides, so the same-page comparison holds where fixed values would not. Card #32's AC6.4 flake did not show.

### Sensitivity check for Build
1. Remove the wrapper from `StatusBadge.svelte` only: AC2.3 must fail on the status item (seen in a throwaway try at Test design: `status top: 70.5 (Svelte) vs 69.25 (with wrappers)`).
2. Remove the wrapper from `SeverityBadge.svelte` only: AC2.2 or AC2.3 must fail.
Both in a scratch copy; the tests pass with both wrappers (seen in the same throwaway try: 5 of 5).

## Build, the card lead, 2026-12-05

### Change (be92f3c)
`SeverityBadge.svelte` and `StatusBadge.svelte` wrap their badge in an unstyled `<span class="badge-host">` (no CSS), as designed; a two-line comment in each says why. Tests and pins unchanged since ecd68d7.

### Proof
| Criterion | Test or observation | Run | Result |
|---|---|---|---|
| AC1 | Card #34's side-by-side run (c63dc78), E1, on this branch via proof draft PR https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/73 (never merged) | https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47476637843 (step "Side-by-side run", artifact `side-by-side-report`) | E1 pass, 0.00% of pixels differ (main: 1.84%) |
| AC2 | `card-66/AC2-...` AC2.1 to AC2.3 | CI https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47476598740 | pass (red on ecd68d7: run 47476226703) |
| AC3 | Same side-by-side run, all scenarios | run 47476637843 | 71 of 71 pass, 24 of 24 ported tests; largest other difference A7 0.26% (limit 0.5%) |
| AC4 | `card-66/AC4-...` AC4.1, AC4.2; build, check, every test | CI run 47476598740 | pass: build, type-check, 91 of 91 test files |

The proof run's job is red only on card #34's own "existing tests unchanged" test (AC7, 9 files): its pins predate card #52's change to earlier cards' pin tests, now on main. That is card #34's to refresh under SA-5 at its next merge of main, not this card's; the side-by-side step itself passed.

Local, be92f3c: `npm run build` and `npm run check` pass (0 errors, 0 warnings); `npm test` 340 of 340 (88 files in the full run, 3 browser files, card-31 AC3/AC4 and card-32 AC5, timed out under this machine's load and passed when rerun alone, 22 of 22). Card #32's AC6.4 flake did not show, locally or in CI.

### Sensitivity check (scratch worktree of be92f3c, removed after)
1. Wrapper removed from `SeverityBadge.svelte` only: AC2.2 fails (`headerHeight: 103.5 vs 104`), AC2.3 fails (`severity top: 69.25 vs 69`).
2. Wrapper removed from `StatusBadge.svelte` only: AC2.3 fails (`status top: 70.5 vs 69.25`).
Both wrappers in place: 3 of 3 AC2 tests pass.

### Main moved again: parked in Build (2026-12-05)
- CI on 76666f3 (the card file commit) failed, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47477321216 : pull-request CI tests the branch merged with main, and main had moved to eb178de (card #68, PR #70, merged after card #52). Main itself is red there (run 47476683760), for reasons outside this card: #68 merged without #52's pin list, and card #68's AC3.1 still compares 11 earlier pin tests with main 58e01c8. Card #74 (in Next) is written to fix exactly this.
- Done here, SA-5: main eb178de merged in (9ed04d3, no conflict); `npm run pins:refresh` makes `pins.json` follow main's test files (card #32's AC6 id, card #68's three files) plus this card's two (32c44e8). Locally card #52's tests and this card's AC4 then pass.
- Not done: card #68's AC3.1 still fails (11 files). Its ids are written in card #68's own test file, an existing test this card must not change (AC4, SA-2); SA-5 covers a card's own recorded pins. So Build's exit (pipeline passes on the latest commit) cannot hold until #74 is merged, or the person lets this card change that baseline.
- Proof run 2 on the proof branch with 76666f3 (ecb09bb): Side-by-side step again 71 of 71, run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47477324307.

## Checkpoint, the card lead, 2026-12-05
- Learned: the fix works: CI green on be92f3c (before main moved), side-by-side 71 of 71 with E1 at 0.00% in the pipeline, sensitivity checks fail as they should.
- Decided: pins.json refreshed to main eb178de under SA-5; card #68's own test left alone.
- Open: the person's answer on how to get past main's red pins (question on the card).
- Next (done below): when #74 is merged (default), merge main into the branch, `npm run pins:refresh` (SA-5) if the list differs, push; read CI on the latest commit; merge the branch into `proof/66-on-34-c63dc78` and read its Side-by-side step; rerun AC2 and AC4 locally on the final commit; `gh pr ready 72`; `prime-done --stage Build --to "Ready for review" --release`. Close proof PR #73 only after Verify.

## Build closed, the card lead, 2026-12-05
- The person's answer to the parking question: "OK" (default: wait for card #74). PR #75 (card #74) merged to main; main merged into the branch at 60d1965, no conflict. `pins.json` differs from 32c44e8 by one line, main's own refresh; AC4.1 passes on it, so no further SA-5 refresh was needed. The acceptance tests in `tests/acceptance/card-66/` are unchanged since ecd68d7.

| Criterion | Test or observation | Run (60d1965, or proof branch 66512a7 = 60d1965 on card #34's c63dc78) | Result |
|---|---|---|---|
| AC1 | Card #34's side-by-side run, E1 | Side-by-side https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47501617063 (proof PR #73, never merged) | E1 pass |
| AC2 | `card-66/AC2-...` AC2.1 to AC2.3 | CI https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47500699576 ; local 60d1965 | pass; local 5 of 5 card-66 tests |
| AC3 | Same side-by-side run, all scenarios | run 47501617063 | 71 of 71 scenarios, 24 of 24 ported tests |
| AC4 | `card-66/AC4-...`; build, type-check, every test | CI run 47500699576 | pass: build, svelte-check 0 errors 0 warnings, 94 of 94 files, 345 of 345 tests |

- The proof run's job is red only on card #34's own AC7 (9 earlier pin tests), as in proof run 1: card #34's pins predate card #52; card #34's to refresh. The side-by-side step passed.
- Local full `npm test` on 60d1965 (machine loaded): 10 browser files timed out (Chrome start-up under load, card #46's AC1 among them); the pipeline ran all 94 files green on the same commit.
- Proof PR #73 stays open until Verify.
