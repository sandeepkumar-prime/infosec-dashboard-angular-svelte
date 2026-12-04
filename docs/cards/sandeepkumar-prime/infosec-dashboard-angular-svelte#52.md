# Card #52: Stop helper fixes rewriting every earlier card's test pins

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/52
Branch: `card/52-test-pins-one-list` (begins at card #46's head 9568453, since the card builds on #46).
Risk: #51 (the person's answer 2026-12-02: mitigate with one small fix card after #46).

## Assess, the card lead, 2026-12-03

### Where the work is

- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte (the brief named the programme folder, which holds no app; the Svelte repository is cloned at `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-52/work`, without `#` because Vite cannot load tests from a `#` path).
- Application folder: the repository root (SvelteKit, Node 24, `.nvmrc`).
- Test command: `npm test` (`vitest run`). The pipeline (`.github/workflows/ci.yml`, job `build-and-test`) runs `npm ci`, `npm run build`, `npm run check`, `npm test`.

### Tests before the change

- Pipeline on card #46's head 9568453, run 47108067662 (success): 64 of 64 test files, **230 of 230 tests passed**.
- Local run on the same commit (macOS, log `.prime/tmp/.../-52/test-before.log`): 230 of 230 tests passed; 4 files reported an `afterAll` hook timeout of 10 s in `closeApp` (card-28 AC3, card-29 AC5, card-30 AC2, card-31 AC7). These are the known local close timeouts that card #49 works on; the pipeline does not show them. Not this card's.

### Change map

The change lands only in test files under `tests/acceptance/`; no app code.

Pin files ("existing tests unchanged" tests), each listing git blob ids of earlier files and hashing them:

| Pin file | Pin lines | Pins helpers | Pins earlier pin files |
|---|---|---|---|
| `card-27/AC8-builds-existing-tests-unchanged.test.js` | 19 | browser.js | - |
| `card-28/AC7-...` | 30 | browser.js, dashboard.js | card-27 |
| `card-29/AC6-...` | 37 | browser.js and others | card-27, 28 |
| `card-30/AC6-...` | 47 | browser.js and others | card-27, 28, 29 |
| `card-31/AC8-...` | 55 | no (test files only) | card-27, 28, 29, 30, 42 |
| `card-36/AC8-...` | 9 | - | - |
| `card-42/AC4-existing-tests-unchanged.test.js` | 30 | browser.js as before #42 | card-27, 28, 29 |
| `card-46/AC2-existing-tests-unchanged.test.js` | 74 | browser.js (with "followed" id logic) | all of the above |

Why a helper fix spreads: a pin file that pins `browser.js` must change when the helper changes; that changes the pin file's own id, so every later pin file that pins it must change too (card #46's AC2 replays this chain with a "followed ids" map). Card #31's pins avoid helpers but still pin the earlier pin files, so they move too.

Shared helpers in the chain: `card-36/browser.js`, `card-27/dashboard.js`, `card-28/panels.js`, `card-29/alerts.js`, `card-30/reports.js`, `card-31/filters.js`, `kit-build.js`, `workflow.js`.

Entry points: each pin file is a plain vitest test; `blobId` (sha1 of `blob <len>\0<content>`) is copied into each.

### Other cards in flight that touch the same files

- Card #49 (`card/49-test-server-late-requests`, PR #60, parked in Build): changes `browser.js` and `kit-build.js` and rewrites the pin lines in cards #27 to #31, #42 and #46, and adds its own pin file `card-49/AC3-existing-tests-unchanged.test.js`.
- Card #32 (`card/32-finding-detail-drawer`, PR #62): adds `card-32/AC7-builds-existing-tests-unchanged.test.js`.
- Whichever of #49, #32 and #52 merges later has to follow the other's pins. Plan should propose the order (default: #52 after #46 and #49, so it takes in the last known helper fix; #32 and later cards then pin through the new one list).

### Is it one slice

Yes. One thing a person can try: make a throwaway change to a shared helper and see that no earlier card's test file has to change, while a change to an earlier card's test file still fails a test. Size: about 9 pin files and one new shared list or check; well within one context budget (`prime:slicing`: one behaviour, testable, no app change).

### Standing answers

- SA-2 (existing tests stay unchanged): this card must change the earlier cards' pin files once, by its nature. That is the mitigation the person chose on risk #51 (option 1); the criteria in Plan will name it so the person agrees it as part of the criteria, not as a separate exception.
- SA-1: this file does not count against the card's "may change" list.

### Exit criteria

- Branch exists and linked from the card: `card/52-test-pins-one-list`, pushed and linked in the Assess comment.
- Application folder and test command: above.
- Tests passing before the change: 230 of 230 (pipeline run 47108067662).
- One slice: yes, above.

## Checkpoint, the card lead, 2026-12-03

- Where: Assess done; the card waits in Ready to plan because Plan is full (card #33 is there, limit 1). The claim is released so the next run can start a lead when Plan has room.
- Learned: the spread comes from pin files pinning helpers and pinning earlier pin files (chain). Card #31's pins already skip helpers but still pin the earlier pin files.
- Decisions: branch begins at card #46's head; clone path without `#`.
- Open: merge order with cards #49 and #32 (both change or add pin files).
- Next step (Plan): propose numbered criteria and a design, for example one list of pinned ids (`tests/acceptance/pins.json` or similar) checked by one test, with each earlier pin file reduced to reading that list, plus behaviour checks for the shared helpers; a refresh step that rewrites only that list. Ask the person one question: the criteria, and the merge order (default: after #46 and #49).

## Plan, the card lead, 2026-12-04

Branch brought up to main 05c4111 (cards #46 and #33 merged) by a merge commit. Main now has 10 pin files: cards #27, #28, #29, #30, #31, #33, #36, #42, #46 (two of them, #31 and #33, already skip helpers but pin the earlier pin files, which do pin helpers, so they still move).

Evidence that the cost is real and current: card #49's branch (`card/49-test-server-late-requests`, in Ready for review) changes `card-36/browser.js` and `kit-build.js` and so rewrites 8 earlier pin files (`git diff --stat 9568453 origin/card/49-test-server-late-requests -- tests/acceptance`).

### Criteria (drafted here; agreed by the person 2026-12-04, now on the card)

- AC1 One list, `tests/acceptance/pins.json`, holds the git blob id of every test file in the repository (`*.test.*` files and the two `.sh` acceptance scripts) and of no shared helper. One test fails, naming the file, when a listed file is missing or differs from its id, or when a test file is not on the list.
- AC2 Each earlier card's "existing tests unchanged" test (cards #27, #28, #29, #30, #31, #33, #36, #42, #46, and any other on main when this card merges) checks the same test files as before, less the shared helpers, against that list instead of ids written in itself. Its other checks stay as they are. This is the one change to earlier cards' tests this card makes (the person's option 1 on risk #51); no other existing test file changes.
- AC3 A change to a shared test helper changes no test file and not the list: a test fails if the list or any card's pin test names a shared helper, and a throwaway edit to `tests/acceptance/card-36/browser.js` leaves every pin check passing.
- AC4 One command, `npm run pins:refresh`, rewrites the list from the files on disk and changes no other file.
- AC5 The shared helpers are checked by what they do: one test fails when a shared helper no longer exports a name that a test file imports from it, and every test that uses the helpers passes.
- AC6 The app builds and type-checks; the existing tests pass and the new tests pass, in the pipeline on Node 24; the pin checks stay fast: in the pipeline's test output, this card's tests and the converted pin tests each take under 1 second.

Reference gates (`.prime/facts.md`): type checking is carried by the pipeline's `npm run check` (svelte-check, `tsconfig.json`), in AC6; linting and coverage thresholds: none in the reference, not carried over. This card adds JavaScript test files and one script only.

### Design

- `tests/acceptance/pins.json`: a flat object `{ "<path>": "<blob id>" }`, sorted by path, one line per file, so two cards that add files in different folders merge without a conflict.
- `tests/acceptance/pins.js` (a shared helper): `blobId(buf)`, `readPins()`, `testFiles()` (walks `src/` and `tests/` for `*.test.*` plus `tests/acceptance/*.sh`), `isHelper(path)` (a `.js` under `tests/acceptance` that is not a test), and `changedAgainstPins(files)` returning the files that are missing or differ. A fix to this helper itself ripples nowhere, since nothing pins it.
- Each earlier pin file: its `EXISTING` object of ids becomes an array of the same paths less the helpers, and its unchanged-files check calls `changedAgainstPins(EXISTING)`. Other subtests (pipeline steps, Node 24, own-criteria files) are left as they are. Card #46's "followed ids" logic goes, because nothing needs following.
- `scripts/refresh-pins.mjs` and `"pins:refresh"` in `package.json`: writes `pins.json` from `testFiles()`, nothing else.
- New tests in `tests/acceptance/card-52/`: AC1 (list complete and matches; a sensitivity case that alters one buffer in memory and sees the failure), AC2 (each named pin file has no 40-hex id literal and calls `changedAgainstPins`; its path set equals its path set at main 05c4111 less helpers; the expected sets are written into the AC2 test itself), AC3 (no helper in the list or in any pin file's array), AC4 (run the refresh in a temporary copy of the repository's test folders and compare: only `pins.json` differs), AC5 (static scan of named imports `import { a, b } from '<helper>'` in test files and in helpers that import other helpers, checked against the helper module's real exports), AC6 (pipeline steps and Node 24, as earlier cards do; durations read from the pipeline log's per-file times).
- Why one list and not just "stop pinning helpers": dropping helpers alone stops the helper ripple, but a later agreed change to one test file would still ripple through every later pin file. One list makes either change a one-file, one-command diff.

### Roadmap

1. Test design: write `card-52/AC1`-`AC6` tests and the empty-shaped `pins.js` contract; commit; draft pull request; pipeline red.
2. Build: add `pins.js`, `scripts/refresh-pins.mjs`, the npm script; run the refresh to make `pins.json`.
3. Convert the pin files one at a time (#27, #28, #29, #30, #31, #33, #36, #42, #46), running `npm test` after each.
4. Merge main again just before review; convert any pin file merged since (for example card #49's `card-49/AC3`), refresh the list.
5. Sensitivity by hand for the card file: edit a comment in `card-36/browser.js`, run the tests, all pass; edit one byte in an earlier test file, the AC1 test and that card's pin fail; revert both.
6. Pipeline green on the last commit; read the pin tests' per-file times from its log (AC6).

### Next step

Waiting on the person's answer to the Plan question on the card. On "OK": copy the criteria word for word onto the card's description, write the `Consequence:` line, commit, then `prime-done` Plan to Ready for test design.

### Merge order with other open cards

- Card #49 (Ready for review) rewrites 8 pin files and adds `card-49/AC3`. Default: #49 merges first, as reviewed; this card then merges main and converts `card-49/AC3` too (roadmap step 4).
- Card #32 (Ready to build) adds `card-32/AC7` and #34 (Build) may add one. Whichever of them merges after this card converts its own pin file to the list when it merges main; a one-line note on those cards when this card merges.

### Consequence

Proposed mark: contained (test files and one script only; no app code, data, security or other team's code). Confirmed line is written after the person's answer.

### Decisions taken by the card lead

- Branch updated by merging main, not rebasing, so the Assess commits stay as linked.
- JSON for the list (readable in a diff, no code); a refresh script rather than hand edits (repeatable recipe).
- SA-2: changing earlier pin files once is named inside AC2 so the person agrees it with the criteria. SA-3: tool choices above are the lead's.

### Fresh read of the design

No fresh-context helper was available: the brief lists no Specialists, so this lead cannot start one. The lead re-read the design against the draft criteria in a later turn. Gap recorded for the exit criterion "a helper with fresh context read the design"; a later lead with Specialists may run one before Test design. Findings of the re-read, each resolved:

1. AC6 first asked for the pipeline job within 15 s of main's. Main's last five runs took 1 min 40 s to 2 min 19 s, so a 15 s bound would fail on noise. Resolved: AC6 now bounds the pin checks' own per-file time (under 1 s each), which the change can actually affect.
2. The list itself is not pinned (pinning it would bring back the chain). Answered: protection is the same as today's: a test file change needs a matching `pins.json` line in the same diff, which the blind reviewer and the person see; today it needs pin-line edits, equally visible.
3. Helpers import other helpers (`card-27/dashboard.js` imports `card-36/browser.js`). Resolved: AC5's scan covers helper-to-helper imports too (design above).
4. Tests that read helper source for a card's own contract (`card-42/AC2`, `card-42/AC3`, `card-46/AC1`) are not pin tests. Answered: out of this card's scope; AC3 is about pins only.
5. If card #32, #34 or #49 merges before this card, roadmap step 4 converts its pin file; if after, it converts its own. Either order works; the default only avoids #49 redoing pin lines twice.
6. AC1 makes every new card add its tests to the list. Answered: that is the "refreshed in one step" the card asks for (one command, AC4); sorted one-line entries keep concurrent cards' merges clean.

## Plan done, the card lead, 2026-12-04

- The person's answer (card comment 2026-12-04 07:10Z): "OK", so all three defaults are theirs: AC1-AC6 as drafted, card #49 merges first, consequence contained.
- Criteria copied word for word onto the card's description (section "Acceptance criteria").
- Card #49 has since merged (main e24135c). The branch merged main again, so Test design starts with card #49's changes in: `card-49/AC3-existing-tests-unchanged.test.js` is one more pin file for AC2, and `card-49/site.js` and `card-49/serve-child.js` are two more shared helpers (no test file pins them yet; AC3 and AC5 cover them as helpers). Roadmap step 3 adds card #49 to the files converted.
- Fresh reader: still none. This lead's brief has no Specialists line either, so it cannot start a helper with fresh context. Exit criterion "a helper with fresh context read the design" is not met for a reason outside the card; the earlier lead's re-read and its six resolved findings stand above. The blind reviewer reads the design with fresh context at Review.

Consequence: contained (test files and one script only; no app code, data, security or other team's code)

## Test design, the card lead, 2026-12-04

Tests committed before any build: 6faa73d (`tests/acceptance/card-52/`, AC1-AC6 plus the card's own helper `files.js`, which finds test files and helpers apart from `pins.js` so the tests do not trust the code they check). Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/65

### Pipeline on 6faa73d: red as expected

Run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47321700328 (failure): 5 of 81 test files failed, 14 of 287 tests failed, all of them card #52's; the 273 other tests passed.

| Criterion | Test file | Before the build |
|---|---|---|
| AC1 | `AC1-one-list-of-test-file-ids.test.js` | fails: `../pins.js` missing |
| AC2 | `AC2-earlier-pin-tests-read-the-list.test.js` | AC2.1 passes (path sets recorded on main e24135c), AC2.2 and AC2.3 fail for all 10 pin tests |
| AC3 | `AC3-helper-change-touches-no-pin.test.js` | fails: `../pins.js` missing |
| AC4 | `AC4-pins-refresh-command.test.js` | both fail: no `pins:refresh`, no script |
| AC5 | `AC5-helpers-export-what-tests-import.test.js` | AC5.1 fails (card #52's tests import names from the missing `pins.js`); AC5.2, AC5.3 pass |
| AC6 | `AC6-builds-in-pipeline-on-node-24.test.js` | passes (kept behaviour: pipeline steps and Node 24) |

### The contract Build must meet (`tests/acceptance/pins.js`)

- `blobId(buf)`: git's blob id.
- `readPins()`: the parsed `tests/acceptance/pins.json`.
- `testFiles()`: every `*.test.*` under `src/` and `tests/` plus `tests/acceptance/*.sh`, repository paths with `/`, sorted; skips `node_modules`, `.git`, `.svelte-kit`, `build`, `dist`.
- `isHelper(path)`: a `.js` under `tests/acceptance/` that is not a `*.test.*`.
- `changedAgainstPins(files, { pins = readPins(), read = file => bytes from disk } = {})`: the files, in the given order, that are not on the list, cannot be read (missing), or differ from their id.
- `pins.json`: `JSON.stringify(sortedObject, null, 2) + '\n'`.
- `scripts/refresh-pins.mjs`, run as `node scripts/refresh-pins.mjs` from the repository root (and `"pins:refresh": "node scripts/refresh-pins.mjs"`), writes only that file.
- Each converted pin test: imports `changedAgainstPins` from `'../pins.js'`, calls it, names the same test files as on main e24135c (as quoted paths), names no shared helper path, and holds no 40-hex id except on a line naming `vite.config.js`.

### Decisions taken in Test design

- `vite.config.js` (pinned by cards #46 and #49) is neither a test file nor a helper, so it is not on the list (AC1 says test files); its one pin line stays in those two files under AC2's "its other checks stay as they are". A config change ripples into two files at most, and only on a config change.
- Subtests that exist only to pin a helper (card #42 AC4.2, card #46 AC2.2: "earlier cards' pins of the browser helper name the helper as it is now"; card #49's "allowed pin lines" blanking and HELPERS list) are part of the pin check that AC2 converts and AC3 forbids naming helpers; Build removes or rewrites them to the list. Card #29's AC6.3 (card #28's layout test at one id) becomes a list check of that file.
- AC2.3 applies the import, call and no-id rules to every pin test on disk, so a pin test merged later (card #32, #34) must read the list too, without editing card #52's tests; the path-set check (AC2.1) covers only the ten pin tests on main e24135c.
- "No other existing test file changes" (AC2) is observed from the diff, not tested, since a test holding those ids would bring the chain back: Build records `git diff --name-only e24135c HEAD -- src tests` (expected: the ten pin tests, `pins.js`, `pins.json`, card #52's files).
- AC5 reads helpers' exports from their source rather than importing them: importing `workflow.js` and `card-27/dashboard.js` took about 260 ms each locally, which would put AC5 near AC6's 1 s bound, and importing a helper can start work (`card-49/serve-child.js`).
- AC4 runs the refresh in a copy under `node_modules/.cache/` (ignored by git). It took 64 ms in the pipeline; on this Mac the copy's first read took about 1 s (endpoint scanning of new files), so AC6's time is read from the pipeline, as AC6 says.
- AC6's "each under 1 second" is observed from the pipeline log's per-file times (Build), not tested.

### Sensitivity checks Build must run (kept behaviour)

- AC2.1: drop one test-file path from a converted pin test; AC2.1 for that file must fail. Revert.
- AC5.1: remove an export a test imports (for example `readRows` from `card-30/reports.js`) in the working copy; AC5.1 must fail naming the importers. Revert. (AC5.3 already shows the check fails in memory.)
- AC6.1: change `.nvmrc` to 22; AC6.1 must fail. Revert.
- AC1/AC3 by hand (roadmap step 5): a comment added to `card-36/browser.js` leaves the whole suite passing; one byte changed in an earlier test file fails AC1.3 and that file's pin tests. Revert.

## Build (part), the card lead, 2026-12-04

Commit ee13a1e: `tests/acceptance/pins.js` (the contract above), `scripts/refresh-pins.mjs`, `"pins:refresh"` in `package.json`, `tests/acceptance/pins.json` (made by `npm run pins:refresh`), and the pin tests of cards #27, #28, #29, #30, #31, #33, #36 and #42 converted. Recipe: a codemod kept in the scratch folder (`.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#52/scripts/convert-pin.mjs`): `const EXISTING = { path: id }` becomes an array of paths less helpers, the blob-id filter becomes `changedAgainstPins(EXISTING)`, and unused imports go. By hand: card #29's AC6.3 now checks card #28's layout test against the list; card #42's helper-following logic and its AC4.2 (helper pin) are gone.

Local run on ee13a1e's tree (card #52's tests and every pin test): 50 of 57 pass. The 7 failures are all from cards #46 and #49, which are not yet converted (their old checks see the earlier pin files changed).

### Found in Build: a gap in the AC2 test

Cards #46 and #49 also pin `.github/workflows/ci.yml` by id (beside `vite.config.js`). Test design noted only `vite.config.js`, so card #52's AC2.2 allows an id only on a line naming `vite.config.js`; keeping the `ci.yml` pin would fail AC2.2, and dropping it would remove a check AC2 says stays. Tests are not changed without the person: asked on the card (default: widen AC2.2's allowance to the `ci.yml` line too, one-line change in the AC2 test; both files stay pinned in #46 and #49 as today).

## Checkpoint, the card lead, 2026-12-04

- Where: Build, parked on the question above; claim released at the context half-budget.
- Done: Plan (criteria on the card, consequence contained), Test design (tests 6faa73d, red run 47321700328, PR #65 draft), Build part (ee13a1e).
- Next step, after the answer: (1) if default, change AC2.2's filter in `card-52/AC2-...test.js` to allow lines naming `vite.config.js` or `.github/workflows/ci.yml`, commit on its own citing the answer; (2) convert card #46's AC2 (keep the `ci.yml` and `vite.config.js` ids; drop BROWSER, PINS, HELPER_PINS, the followed-ids logic and AC2.2; check the test paths with `changedAgainstPins`) and card #49's AC3 (drop HELPERS, PIN_FILES, FOLLOWING, KEPT, `blank`, RECORDED ids of test files; keep the two config ids and AC3.2/AC3.3); run the codemod first for the list; (3) `npm run pins:refresh`; (4) full `npm test`; (5) the sensitivity checks listed in Test design; (6) `git diff --name-only e24135c HEAD -- src tests` for AC2's "no other existing test file changes"; (7) push, read the pipeline, per-file times for AC6; (8) `gh pr ready 65`, Build section, `prime-done --release` to Ready for review.
- Lint helper for converted pin tests: scratch `scripts/lint-pins.mjs` (unused imports, id lines).

## Build, after the person's answer, the card lead, 2026-12-04

- The person's answer (card comment 2026-12-04): "allow the ci.yml id line". Commit 0e1d884 changes only AC2.2's filter in `card-52/AC2-earlier-pin-tests-read-the-list.test.js` to allow a line naming `.github/workflows/ci.yml` beside `vite.config.js`. No other change to card #52's tests since 6faa73d (`git diff --stat 6faa73d HEAD -- tests/acceptance/card-52`: that one file, 3+/2-).
- d420861: card #46's AC2 and card #49's AC3 read the list (scratch scripts `convert-46.mjs`, `convert-49.mjs`). Both keep their `vite.config.js` and `ci.yml` ids (now in a `CONFIG` map checked with `blobId` from `pins.js`); BROWSER, PINS, HELPER_PINS, the followed-ids logic, card #46's AC2.2 (helper pin), and card #49's HELPERS, PIN_FILES ids, FOLLOWING, KEPT and `blank` are gone. Card #49's AC3.2 (test server) is unchanged.
- Main moved: card #32 merged (58e01c8). 3745268 merges it and converts card #32's AC7.1 with the codemod (AC2: "any other on main when this card merges"); AC7.2 is unchanged.
- `npm run pins:refresh` after each step; `pins.json` committed.

### Proof

| Criterion | Proof |
|---|---|
| AC1-AC6 | Pipeline https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47360825129 on 3745268: success; build, type-check, 89 of 89 test files, 335 of 335 tests on Node 24 |
| AC6 time | Same run, per-file times: card #52's AC1 32 ms, AC2 25 ms, AC3 76 ms, AC4 195 ms, AC5 22 ms, AC6 24 ms; pin tests of cards #27 29, #28 18, #29 19, #30 18, #31 30, #32 24, #33 30, #36 27, #42 16, #46 9, #49 93 ms. All under 1 s |
| AC2 "no other existing test file changes" | `git diff --name-status e24135c HEAD -- src tests scripts package.json .github vite.config.js` on d420861: `package.json`, `scripts/refresh-pins.mjs`, the ten pin tests, `pins.js`, `pins.json`, card #52's files; nothing else. Card #32's pin test came in with main afterwards and is the eleventh |

Local: full suite on d420861's tree, 291 of 291 tests passed, one file failed in `afterAll` (card #28 AC3, browser close timeout under load; passed alone, 3 of 3). After the merge, 331 of 332 (card #27 AC6.2 timed out under load; passed alone, 2 of 2). Both are the known local timing risk; the pipeline ran clean.

### Sensitivity checks (each reverted after)

| Change | Result |
|---|---|
| Drop `card-36/AC2-header.test.js` from card #46's pin test | AC2.1 fails for that file (1 failed, 20 passed) |
| Unexport `readRows` in `card-30/reports.js` | AC5.1 fails naming `card-30/AC2-row-contents` and `card-30/AC3-overdue-rows` as importers |
| `.nvmrc` set to 22 | AC6.1 fails |
| Comment appended to `card-36/browser.js` | card #52's tests and every pin test pass (16 files, 57 tests) |
| One newline appended to `card-36/AC2-header.test.js` | AC1.3, AC1.5, AC3.3 fail and the pin tests of cards #27, #28, #29, #30, #31, #33, #42, #46, #49 fail (12 failed) |

Logs: scratch folder `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#52/` (`test-full*.log`, `sens-*.log`, `run-47360825129.clean.log`).
