# Card #35: Move the Svelte app onto SvelteKit

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/35 (first slice of #26, which is closed as replaced)
Branch: `card/35-sveltekit` (local rule `card/<n>-<slug>`), made from main at f9aa47c.
Programme facts: `/Users/sandeep.kumar/Prime/infosec-programme/.prime/facts.md` (not restated here).

## Assess (carried over from #26)

Assess was done on #26 for both slices: `docs/cards/sandeepkumar-prime/infosec-dashboard-angular-svelte#26.md` on branch `card/26-app-shell` (side-by-side, size, change map for this slice). In short:
- Application folder: the repository root. Test command: `npm test` (also `npm ci`, `npm run build`, `npm run check`).
- Before the change: 16 of 16 tests pass on main f9aa47c; pipeline green: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46619628857
- One slice a person can try: yes, the split was agreed by the person's "OK" on #26.
- Worktree: `/Users/sandeep.kumar/Prime/infosec-programme/.prime/tmp/35/work` (Vite and Vitest fail in a path containing `#`, so not the brief's scratch path).

## Plan, the card lead, 2026-12-01

### Criteria (the person's, on the card, from the answer on #26)
- AC1 the app builds with SvelteKit as a static single-page app
- AC2 opening / shows the app name and organisation as today
- AC3 the pipeline passes on Node 24, existing tests unchanged (bar item 2) and new tests pass

Item 2: card #2's tests AC4.1 (root `index.html`) and AC4.5 (build output folder) may be amended, those two only, in one commit saying why. No new question was needed in this Plan: the person answered criteria, split and exception on #26.

### Design
Today: plain Vite SPA (`index.html` -> `src/main.ts` mounts `src/App.svelte`: `<h1>` app name, `<p>` organisation, tab title "SecureScope 360").
After: the same page served by SvelteKit's router.
- Dependencies: `@sveltejs/kit` 3.x and `@sveltejs/adapter-static` 4.x, added with `npm install -D` (their peers, vite ^8, svelte ^5.57, vite-plugin-svelte ^7, typescript ^6, Node >=22.17, match what the repository already has; no `--legacy-peer-deps`).
- `svelte.config.js`: `adapter-static` with `fallback: 'index.html'` (SPA: one HTML shell that boots the client router for any path; output folder `build/`).
- `src/routes/+layout.ts`: `export const ssr = false; export const prerender = false;` (client-only, as the Angular app).
- `src/routes/+page.svelte`: the markup of `App.svelte` unchanged, importing `$lib/core/config/app-config`.
- `src/app.html`: the shell of today's `index.html` (lang, charset, viewport, title "SecureScope 360") with `%sveltekit.head%` / `%sveltekit.body%`.
- `vite.config.js`: `sveltekit()` replaces `svelte()`; the `test` block is kept as is.
- `package.json` scripts: `build` stays `vite build` and `test` stays `vitest run` (card #2's AC2.3 reads them); add `prepare: svelte-kit sync` so `.svelte-kit/tsconfig.json` exists after `npm ci`; `check` becomes `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --threshold error`.
- `tsconfig.json`: `extends: ./.svelte-kit/tsconfig.json`, keeping strict options; `tests/**/*.js` stays included (if `include` is overridden, the generated entries are listed again so `$lib` and ambient types still resolve).
- Removed: `index.html`, `src/main.ts`, `src/App.svelte`. `.gitignore` gains `.svelte-kit/` and `build/`.
- The pipeline file is not changed: `npm ci`, build, check, test still apply.
- README: commands and output folder.

### Tests (for Test design; names start with the criterion number)
- AC1: package has `@sveltejs/kit` and `@sveltejs/adapter-static`; `svelte.config.js` uses adapter-static with a fallback; the root layout sets `ssr = false`; a build (child process `vite build`) writes `build/index.html` and a JS bundle under `build/`.
- AC2: serve `build/` with an SPA fallback and load `/` in headless Chrome (`--dump-dom`; Chrome is on `ubuntu-latest` and this machine, as #26's side-by-side used): tab title "SecureScope 360", `<h1>` "SecureScope 360", `<p>` "Northwind Global Services". A fast second test renders `src/routes/+page.svelte` with `svelte/server` and checks the same two texts.
- AC3: proved by the pipeline on the pull request and by the diff: `git diff main -- tests src/lib` shows only AC4.1 and AC4.5 changed among existing tests.
- Card #2's AC4.1 amended: expects `src/app.html` instead of a root `index.html` (still "a Svelte app built with Vite"). AC4.5 amended: runs the SvelteKit build as a child process (an in-process `build()` with the SvelteKit plugin inside Vitest shares plugin state and writes `.svelte-kit/`) and expects `index.html` and a script bundle in the adapter's output folder. One commit, message saying why (the person's item 2).

### Roadmap
1. Test design: commit the amended AC4.1/AC4.5 (own commit, saying why), then the new AC1/AC2 tests; open the draft pull request; pipeline red on the new and amended tests.
2. Build, one commit (halfway the build is broken, so steps 2 to 4 land together): `npm install -D @sveltejs/kit @sveltejs/adapter-static`; scripts `prepare` and `check`.
3. Same commit: `svelte.config.js`, `vite.config.js`, `tsconfig.json`, `.gitignore`.
4. Same commit: `src/app.html`, `src/routes/+layout.ts`, `src/routes/+page.svelte`; remove `index.html`, `src/main.ts`, `src/App.svelte`.
5. Run `npm ci`, `npm run build`, `npm run check`, `npm test` in the worktree (path without `#`); README; push; pipeline green on Node 24.

About 80 lines of source and build change plus the lock file: inside the slice limit.

### Decisions taken (SA-3: the lead decides tools)
- adapter-static, `ssr = false`, `prerender = false`, fallback `index.html`: the Angular app is client-only; `index.html` as the fallback name keeps a familiar output and is safe because nothing is prerendered.
- `npm install -D` (the package manager's own command) rather than `npx sv create` into a fresh folder: the repository already exists; there is no codemod for Vite-to-SvelteKit.
- AC2 in a real browser: with `ssr = false` the built HTML has no text, so only a rendered page proves "opening /" shows it.
- No Playwright: headless Chrome is already on the runner; one fewer dependency.

### Fresh reader
No specialists are listed in this lead's brief, so no fresh-context helper could be started (Plan exit criterion 3 cannot be met as written). As `stage-plan.md` directs, the lead re-read the design against the criteria in a later turn. Findings and how each is resolved:
1. `+page.svelte` in `src/routes` would be picked up by Vitest's include? No: include is `*.{test,spec}.{js,ts}` only. Resolved, nothing to do.
2. `npm run check` on a fresh clone fails if `.svelte-kit/` is missing: resolved by `prepare` (runs on `npm ci`) and `svelte-kit sync` in `check`.
3. AC2's Chrome test could be flaky or missing locally: the test must fail, not skip, when Chrome is absent, so a missing browser never reads as a pass; Chrome path from `CHROME_PATH` or the usual locations.
4. AC4.5 and AC1 both build into `build/` and may run in parallel under Vitest: give each its own output folder (adapter `pages`/`assets` read from an environment variable in `svelte.config.js`, default `build`), or run AC1's build check against one shared build in `beforeAll` per file. Test design picks one and records it.
5. AC3 "existing tests unchanged": `src/lib/core/config/app-config.test.ts` and card #2's AC1, AC2, AC3, AC5 files must be byte-identical to main; the reviewer checks with `git diff main --stat -- tests src`.
6. Title: today's title lives in `index.html`; it moves to `src/app.html` unchanged, so AC2's title check holds without a `<svelte:head>`.

## Test design, the card lead, 2026-12-01

### What was committed (before any build)
- 54e6b89: new tests `tests/acceptance/AC1-sveltekit-static-spa.test.js` (AC1.1 to AC1.4), `tests/acceptance/AC2-root-shows-app-name.test.js` (AC2.1, AC2.2) and helper `tests/acceptance/kit-build.js` (build in a temporary copy, static server with fallback, headless Chrome).
- 1249ade: card #2's AC4.1 and AC4.5 amended, alone in one commit whose message says why (the person's item 2). AC4.1 expects `src/app.html`; AC4.5 runs the app's build in a copy and reads `build/`. The now unused imports of AC4's file were left as they were, to keep the diff to the two tests.
- Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/37

### Criterion to test
| Criterion | Proof |
|---|---|
| AC1 | AC1.1 to AC1.4 |
| AC2 | AC2.1 (headless Chrome on the served build), AC2.2 (`svelte/server` render of the `/` route) |
| AC3 | Observed, not a test: the pipeline on the pull request's latest commit passes on Node 24 (the workflow's `.nvmrc`, guarded by card #2's AC2.1), and `git diff main --stat -- tests src/lib` shows among existing tests only `AC4-minimal-app.test.js` changed, by 1249ade |

Finding 4 of Plan's re-read resolved: each test file builds in its own temporary copy (node_modules linked), so parallel files never share `.svelte-kit/` or `build/`; no test hook in `svelte.config.js`.

### Pipeline on the test commit (red, as expected)
Run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46637538842 on 1249ade: failure, 8 failed and 14 passed of 22. Failing: AC1.1 to AC1.4, AC2.1, AC2.2, AC4.1, AC4.5, each for the expected reason (no `@sveltejs/kit`, no adapter, no `src/routes/`, no `build/` folder, no `src/app.html`). Every other existing test passes. Local run the same (`.prime/tmp/35/test-red2.log`).

### Kept behaviour and the sensitivity check Build must run
AC2 is behaviour kept from today. Before the build the browser check was run by hand against today's plain-Vite output (`.prime/tmp/35/probe-today.mjs`): it read title "SecureScope 360", `<h1>SecureScope 360</h1>`, `<p>Northwind Global Services</p>`, so the check sees the page it guards. Build must then run `prime-sensitivity` (or by hand in a copy): remove the `<p>{config.organization}</p>` line from `src/routes/+page.svelte`; AC2.1 and AC2.2 must both fail. And set `ssr = true` in `src/routes/+layout.ts`; AC1.3 and AC1.4 must fail.

### Note for Build
AC2.1 has not yet run Chrome on the runner (it failed earlier, at setup). The helper looks for `/usr/bin/google-chrome` (present on `ubuntu-latest`) and fails, never skips, when no browser is found; set `CHROME_PATH` in the workflow only if the runner's Chrome is elsewhere.

## Build, the card lead, 2026-12-01

### What was built
Commit 6ee26c1, one commit as the roadmap says (halfway the build is broken): `@sveltejs/kit` ^2.70.4 and `@sveltejs/adapter-static` ^3.0.11 (`npm install -D`); `svelte.config.js` with adapter-static, fallback `index.html`; `vite.config.js` uses `sveltekit()`, test block unchanged; `src/routes/+layout.ts` (`ssr = false`, `prerender = false`); `src/routes/+page.svelte` (App.svelte's markup, `$lib` import); `index.html` became `src/app.html`; `src/main.ts` removed; `tsconfig.json` extends `.svelte-kit/tsconfig.json` (its generated include already covers `src` and `tests`); `prepare` and `check` run `svelte-kit sync`; `.gitignore` gains `build/` and `.svelte-kit/`; README commands. Pipeline file unchanged.

### Decision: SvelteKit 2, not 3 (SA-3)
SvelteKit 3.4.1 was installed first. It refuses to start while `svelte.config.js` exists (error `config_file_unsupported`: configuration moves into `sveltekit({...})` in the Vite config). The acceptance test AC1.2, committed in Test design, reads `svelte.config.js`, and Build must leave the acceptance tests unchanged. SvelteKit 2.70.4 supports Vite 8, vite-plugin-svelte 7, Svelte 5 and TypeScript 6, so it was chosen; the acceptance tests are unchanged. The cost: a later move to SvelteKit 3 (config into `vite.config.js`, adapter-static 4, AC1.2 to read the new place). Raised as a risk comment on the card. Test design's error: AC1.2 pins where the config lives, an implementation detail.

### Exit criteria
- Pipeline on the latest commit passes, acceptance tests unchanged: run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46638306905 on 6ee26c1, success, Node 24.22.3, 6 test files passed (22 tests locally, `.prime/tmp/35/test-green.log`); AC2.1 ran Chrome on the runner (2 s). `git diff --stat 1249ade 6ee26c1 -- tests` is empty. The run on this card file's commit is linked from the done comment.
- AC3, existing tests: `git diff --stat origin/main 1249ade -- tests src/lib` shows, among files on main, only `AC4-minimal-app.test.js` changed (the person's item 2); the rest are the new AC1/AC2 files and their helper.
- Pull request ready for review: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/37

### Sensitivity checks (`prime-sensitivity`, records beside this file)
- AC2: remove `<p>{config.organization}</p>` from `+page.svelte`: KILLED, AC2.1 and AC2.2 fail (2 of 2). Record `infosec-dashboard-angular-svelte#35-sensitivity-ac2.json`.
- AC1: set `ssr = true` in `+layout.ts`: KILLED, AC1.3 fails. AC1.4 still passes: with `prerender = false` the fallback shell has no page text either way, so AC1.4 guards the static output, not the rendering switch (Test design's note expected both; corrected here). Record `infosec-dashboard-angular-svelte#35-sensitivity-ac1.json`.
- The test command links the worktree's `node_modules` into the copy (the copy has none).

## Verify, two verifiers, Recorder, 2026-12-01

Head 6bd6456c947e593e657feeb03b4f23465e9f3c5e. Combined verdict: NEEDS_PERSON.

**Tess (opus): NEEDS_PERSON, AC1-AC3 hold: green on head 6bd6456 (Node 24, 22/22), red run linked, only AC4.1/AC4.5 amended, 5 mutants killed. Side-by-side: every path except / (including /index.html) now shows "404 Not Found", where main showed the title page. No answer accepts this. Category needed, default intended.**

**Scully (sonnet): ACCEPT, CI green on head 6bd6456 (Node 24). Local fresh clone: build, check, 22/22 tests pass (main 16/16). Only AC4.1 and AC4.5 amended, as item 2 allows. Two mutants (adapter fallback removed, organisation removed) were each caught by tests.**

Tess found: difference G1, any path other than `/` (including `/index.html`) shows "404 Not Found" instead of the title page; 24 of 42 comparisons; stricter; caused by the change; not accepted by any answer. Proposed category: intended (routes arrive with card #36). Note: a bookmark to `/index.html` would break; alternative is to route it to the title page.

Evidence: green run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46638503014 ; red run https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46637698817 (8 of 22 failed). Full tables: Tess's verdict in the programme scratch folder (verifier-1/verdict.md). Scully's verdict file was not found in the scratch folder; her line is taken from the run script.

## Verify, two verifiers, Recorder, 2026-12-01 (second round, head db38e46)

Combined verdict: ACCEPT. The person accepted the 404 on paths other than / (answer to the earlier question).

**Tess (opus): ACCEPT, AC1-AC3 hold. Pipeline green on head db38e46 on Node 24, 22/22; red run 46637698817 linked. Only card 2's AC4.1/AC4.5 amended, in one commit. Side-by-side 88 inputs: the only difference is a 404 on paths other than /, which the person accepted. Six mutants killed; prerender=true set aside as equivalent.**

**Scully (sonnet): ACCEPT, CI green on head db38e46 (Node 24). Fresh clone: build, check, 22/22 tests pass. Two mutants (fallback removed, organisation removed) were caught. The title at / matches main. The 404 on other paths was accepted by the person's OK.**

Verdict files: .prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte#35/verifier-1/verdict.md and verifier-2/verdict.md in the programme folder.
