# Card #36: App shell and navigation (on SvelteKit)

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/36
Parent: #26 (closed, replaced by #35 and #36). Depends on: #35, "Move the Svelte app onto SvelteKit".
Branch: `card/36-app-shell-navigation` (local rule `card/<n>-<slug>`), made from main at f9aa47c.
Programme facts: `/Users/sandeep.kumar/Prime/infosec-programme/.prime/facts.md` (not restated here).
Input from the parent's Assess (side-by-side, size, slicing): `docs/cards/sandeepkumar-prime/infosec-dashboard-angular-svelte#26.md` on branch `card/26-app-shell`.

## Assess, the card lead, 2026-12-01

### Where the work happens
- The run's brief named the programme folder as the code repository and a worktree path and branch built from the full card key (with `#`). As on card #26, the work is in the Svelte repository (`projects[].repositories` in `programme.yaml`), on branch `card/36-app-shell-navigation`, in the worktree `/Users/sandeep.kumar/Prime/infosec-programme/.prime/tmp/36/work`: Vite and Vitest fail when the path contains `#`. Scratch and logs: `.prime/tmp/36/logs/`.
- Application folder: the repository root. Commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest). Pipeline: `.github/workflows/ci.yml`, job `build-and-test`, the same four steps on Node 24.

### Baseline (before the change)
- Local, main f9aa47c, Node 24.22.3: `npm ci` ok; build ok; `npm run check` 0 errors, 0 warnings (113 files); `npm test` **16 passed of 16** in 4 files. Logs: `.prime/tmp/36/logs/{npm-ci,build,check,test}.log`.
- Pipeline on main f9aa47c: success, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46619628857
- This card builds on #35, so its real starting point is main after #35 merges. Test design re-takes the count on that commit; #35 may change it (the person allowed AC4.1 and AC4.5 of card #2 to be amended there).

### Side-by-side
Not rerun: main is still f9aa47c, the commit #26's Assess compared against the Angular app (5 paths, 5 differ, one group: the Svelte app has no shell). Output: `/Users/sandeep.kumar/Prime/infosec-programme/.prime/tmp/26/sbs/out/` (`angular.json`, `svelte-main.json`). That gap is exactly this card. A6 (collapse) and A8 (no full reload) need clicks and were not probed; Test design covers them.

### What the reference does (Angular, read only)
- Routes (`app-routing.module.ts`): `''` redirects to `dashboard`; `dashboard` and `reports` are lazy modules with `data.title` "Security Dashboard" / "Security Reports"; `**` redirects to `dashboard`; `scrollPositionRestoration: 'top'`. `/reports/:id` (drawer) belongs to a later card.
- Title (`app.component.ts`): on each navigation, `"<route title> | <appName>"`, or `appName` alone when the route has none.
- Shell (`app.component.html`): header (menu toggle), sidebar (`collapsed` input), `<main>` with the outlet, and `<app-toast>` (ported by the toast card, not here).
- Header: ☰ button (aria-label "Toggle navigation"), ◈ mark, app name, organisation, "Data as of dd MMM yyyy, HH:mm UTC" from the config's reference date, avatar initials from `currentUser`, user name.
- Sidebar: section "Navigation", two links with icon, label (`.nav-label`), description (`.nav-desc`), active class on the current route, `title` attribute only when collapsed; footer "v1.0.0 · Mock data".
- Unit tests to port, `app.component.spec.ts` (2): the shell renders `.nav-label` texts `['Security Dashboard', 'Security Reports']`; `sidebarCollapsed` starts false and `toggleSidebar()` sets it true.
- Scenarios this card must meet: A1-A8 of `docs/MIGRATION_VALIDATION.md` in the Angular repository.

### Change map
Assumes #35's layout (SvelteKit, adapter-static with SPA fallback, `ssr = false`, root `src/routes/`). Plan confirms it against #35's merged commit.
- `src/routes/+layout.svelte`: the shell (header, sidebar, `<main>`), the sidebar's collapsed state, the tab title from the page's title.
- `src/routes/+page.ts`: redirect `/` to `/dashboard`.
- `src/routes/dashboard/+page.svelte`, `+page.ts`; `src/routes/reports/+page.svelte`, `+page.ts`: placeholders with their titles. SvelteKit splits each route into its own chunk, as Angular's lazy modules.
- Unknown paths to `/dashboard`: a catch-all route (`src/routes/[...rest]/+page.ts`) or `+error.svelte`; Plan picks one (the agent's choice, SA-3).
- `src/lib/core/layout/Header.svelte`, `Sidebar.svelte` (and their styles), keeping Angular's core/shared/features structure (local rule); nav items and initials as pure functions in `src/lib/core/layout/` so they test without a DOM.
- Global styles: Angular `src/styles.css` (118 lines) to `src/app.css`, imported by the layout.
- Config: `src/lib/core/config/app-config.ts` (exists: app name, organisation, user, reference date).
- Tests: the two ported tests and the acceptance tests in `tests/acceptance/`. A component render test needs a DOM environment (jsdom or happy-dom, and probably `@testing-library/svelte`), not installed today; Plan decides (SA-3). A1-A8 need a browser run (headless Chrome, as #26's probe) or SvelteKit's own tests; Test design decides.
- Entry points: `src/routes/+layout.svelte`, `src/routes/+page.ts`.

### Size and slicing (`prime:slicing`)
About 360 lines (header 77, sidebar 80, layout 30, styles 118, routes and title 40, placeholders 20, from the Angular sources), under the 400-line limit; one concern (the shell); a person can try it (open the app, click the links, collapse the sidebar). Independent of every card but #35, which it needs first. **One slice**, and the person agreed this split with "OK" on #26's Plan question.

### Exit criteria of Assess
- Branch exists and is linked from the card: yes, `card/36-app-shell-navigation`, pushed, linked in the done comment.
- Folder and test command on the card: yes (repository root; `npm test`, with `npm run build` and `npm run check`), in the done comment.
- Tests passing before the change: 16 of 16 on main f9aa47c (pipeline run above).
- One slice, or a person agreed its slices: yes, both.

### Where the card waits, and why
Moved to Ready to plan (2 of 2 with #35). It cannot enter Plan now: Plan's limit is 1 and its place is held by #26, which the person closed but whose board status is still Plan; and #35, which this card needs, should be planned and built first. The claim is released so that the next lead takes the card at Plan, after #35, rather than finding a stale claim.

### Notes for Plan
- Criteria are the person's to write (drafted in Plan's question from A1-A8 and the two ported tests).
- Plan rebases the branch on main after #35 merges.
