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
