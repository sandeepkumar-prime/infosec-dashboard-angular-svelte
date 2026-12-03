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
