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
