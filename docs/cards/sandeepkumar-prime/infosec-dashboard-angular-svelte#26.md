# Card #26: App shell and navigation

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/26
Branch: `card/26-app-shell` (local rule `card/<n>-<slug>`), made from main at f9aa47c.
Programme facts: `/Users/sandeep.kumar/Prime/infosec-programme/.prime/facts.md` (not restated here).

## Assess (Ripley, card lead, 2026-12-01)

### Where the application sits
- Repository root is the application: Svelte 5 + Vite 8, Node 24 (`.nvmrc`), plain Vite SPA (`index.html`, `src/main.ts` mounts `src/App.svelte`, which shows app name and organisation only).
- Structure: `src/lib/core`, `src/lib/shared`, `src/lib/features` (the last two hold only a README).
- Pipeline: `.github/workflows/ci.yml`, job `build-and-test`: `npm ci`, `npm run build`, `npm run check`, `npm test`.

### Commands (from a clean worktree, Node 24.22.3)
- Install: `npm ci`
- Build: `npm run build` (`vite build`, output `dist/`)
- Type-check: `npm run check` (`svelte-check --threshold error`)
- Test: `npm test` (`vitest run`; includes `src/**/*.{test,spec}.{js,ts}` and `tests/**`)
- Trap: Vite and Vitest fail when the checkout path contains `#` (the card key's scratch folder): build reports "Unexpected JSX expression" in `App.svelte`, tests report "Cannot find module". The worktree is therefore at `/Users/sandeep.kumar/Prime/infosec-programme/.prime/tmp/26/work`, as card #2 used `.prime/tmp/2/work`.

### Baseline (before the change)
- Local, main f9aa47c: build passes, type-check passes, tests **16 passed of 16** in 4 files (`src/lib/core/config/app-config.test.ts`, `tests/acceptance/AC1`, `AC2`, `AC4`; `AC3` and `AC5` are shell scripts run by hand).
- Pipeline on main f9aa47c: success, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46619628857

### Change readiness
`prime:change-readiness` could not run: `change.py` is a SyntaxError on the machine's `/usr/bin/python3` (needs Python 3.12 f-strings), and running it with `python3.12` needs an approval this non-interactive run cannot get. Lead's own judgement by the skill's rules: **proceed with review**. The pipeline (build, type-check, tests) would notice a broken build; nothing tests routing or the shell yet, which is new behaviour that Test design covers with failing tests first.

### Side-by-side (Angular reference against Svelte main)
- How: Angular cloned to `.prime/tmp/26/angular`, built on Node 18 (`npm ci`, `npm run build:prod`); Svelte main built on Node 24. Both served by `.prime/tmp/26/sbs/serve.mjs` (static, SPA fallback) and rendered in headless Chrome by `.prime/tmp/26/sbs/probe.mjs` (`--dump-dom`, 8 s virtual time). Output: `.prime/tmp/26/sbs/out/` (`angular.json`, `svelte-main.json`, one DOM per path).
- Inputs: 5 paths: `/`, `/dashboard`, `/reports`, `/does-not-exist`, `/reports/does-not-exist-id`. Observed: tab title, header text, nav labels, active link.
- Result: 5 inputs, **5 differ**, one group: Svelte has no shell. Example `/reports`: Angular title "Security Reports | SecureScope 360", header "☰ ◈ SecureScope 360 Northwind Global Services Data as of 18 Nov 2026, 09:00 UTC SA Security Analyst", nav "Security Dashboard / Security Reports", active "Security Reports"; Svelte title "SecureScope 360", no header, no nav. All five are the gap this card closes (A2–A7). A8 (no full reload) and A6 (collapse) need clicks and were not probed.
- Notes for later: Angular `/` and `/does-not-exist` land on the dashboard; `/reports/<anything>` stays on Reports (the `:id` drawer route, a later card). The shell also holds `<app-toast>`, which card 6 ports.

### Size and slicing (`prime:slicing`)
Estimate from the Angular sources: shell (header 77 lines, sidebar 80, layout 30, global `styles.css` 118, routes and title 40, placeholders 20) about 360 lines; the SvelteKit move (dependencies, `svelte.config.js`, `vite.config.js`, `src/app.html`, root layout, removal of `index.html`/`main.ts`/`App.svelte`) about 80 lines plus the lock file. About 440 in all: over the 400-line limit, and two concerns.
- Independent: the SvelteKit move can merge alone and leaves main working (same title page). The shell needs it first.
- Negotiable: yes; how routing is done is open within SvelteKit.
- Valuable: the move settles the router (the person's choice) and the pipeline on it; the shell gives every later card its frame.
- Estimable: each part is; together they mix a build change and UI.
- Small: no, about 440 lines.
- Testable: each part alone (pipeline and build for the move; A2–A8 for the shell).
Verdict: **two slices** ("prepare, then flip" pattern). Proposed, as the default of Plan's question:
1. **Move the Svelte app onto SvelteKit** (first): static SPA build (adapter-static with a fallback page, no server rendering, as the Angular app is client-only), the same title page at `/`, pipeline green on Node 24. Proved by the pipeline and the build output.
2. **App shell and navigation**: header, collapsible sidebar, routes `/dashboard` and `/reports` as separately loaded placeholders, redirects of `/` and unknown paths, tab titles, scroll to top, the 2 tests of `app.component.spec.ts` ported. Proved by A2–A8 and the ported tests.

### First slice: what it covers and its open questions
Covers the SvelteKit move only. Open questions, each with my default:
- Card #2's tests `AC4.1` (expects a root `index.html`) and `AC4.5` (runs `vite build` into a chosen folder and expects `index.html` there) assume a plain Vite app. SvelteKit uses `src/app.html` and writes its own output folder, so they will very likely fail unchanged. SA-2 says existing tests stay unchanged. Default: the person allows these two tests to be amended to the SvelteKit layout, in one commit that says why; every other test unchanged.
- Adapter and rendering: adapter-static, SPA fallback, `ssr = false` (decided by the lead under SA-3; recorded here).

### Decisions a person will need in Plan (with defaults)
1. Split into the two slices above, slice 1 first; close #26, which they replace. Default: yes.
2. The SA-2 exception for `AC4.1` and `AC4.5`. Default: amend those two only.
3. Criteria for slice 1 (drafted in Plan's question).

### Change map (slice 1)
- Files: `package.json` (+ `@sveltejs/kit`, `@sveltejs/adapter-static`; `build` stays `vite build`, `check` gains `svelte-kit sync`), `package-lock.json`, `svelte.config.js`, `vite.config.js` (`sveltekit()` plugin, test config kept), `tsconfig.json` (extend `.svelte-kit/tsconfig.json`), new `src/app.html`, `src/routes/+layout.ts`, `src/routes/+page.svelte`; removed `index.html`, `src/main.ts`, `src/App.svelte`; `.gitignore` (`.svelte-kit`, `build`).
- Entry points: `src/routes/`.
- Tests: `npm test`; acceptance tests in `tests/acceptance/`.

### Exit criteria of Assess
- Branch exists and is linked from the card: yes (`card/26-app-shell`, pushed).
- Folder and test command on the card: yes (repository root; `npm test`).
- Tests passing before the change: 16 of 16.
- One slice, or a person agreed its slices: **not yet**. The card is two slices; the split is item 1 of Plan's question, as `stage-assess.md` directs.

## Plan, the card lead, 2026-12-01

The person answered "OK" to Plan's question (all three defaults): split #26 into two cards and close #26; amend only card #2's tests AC4.1 and AC4.5 for SvelteKit, in one commit saying why; criteria AC1-AC3 for the first card.

What was done (per `prime:slicing`, "How a split is proposed"):
- #35 "Move the Svelte app onto SvelteKit": created as a sub-issue of #26, put in Ready to plan. Its description carries the person's criteria AC1-AC3 word for word and the AC4.1/AC4.5 exception (item 2).
- #36 "App shell and navigation (on SvelteKit)": created as a sub-issue of #26, put in Next. Its criteria are still to be written by the person, in its own Plan.
- #26 left in Plan with one comment listing the children; claim released. Closing #26 is the person's act (they agreed to it in item 1).

Plan's exit criteria for #26 do not apply: #26 is replaced and gets no design. The design and roadmap are written in #35's own Plan. This Assess section (side-by-side, size, change map for slice 1) is the input for both children; they may reuse branch `card/26-app-shell` or take their own under `card/<n>-<slug>`.
