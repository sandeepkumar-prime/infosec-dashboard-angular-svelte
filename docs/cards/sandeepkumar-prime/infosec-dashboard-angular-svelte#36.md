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

## Plan, the card lead, 2026-12-01

### Where the work happens
Same as Assess: Svelte repository, branch `card/36-app-shell-navigation`, worktree `.prime/tmp/36/work` (the run's brief again named the programme folder and a `#` path; not used, see Assess). Card moved Ready to plan to Plan (Plan was empty, limit 1) and claimed as Card lead.

### What this card builds on
Card #35 (PR #37, head 6bd6456, in Ready to verify, not merged). Its layout, read from `origin/card/35-sveltekit`: SvelteKit 2 with adapter-static (`fallback: 'index.html'`), `src/routes/+layout.ts` (`ssr = false`, `prerender = false`), `src/routes/+page.svelte` (the title page: `<h1>` app name, `<p>` organisation), `src/lib/core/config/app-config.ts` (`DEFAULT_APP_CONFIG`, `referenceNow`), Vitest in a `node` environment, browser checks through headless Chrome `--dump-dom` in `tests/acceptance/kit-build.js`. The Assess change map holds against it.

### Clash with #35's tests (asked, item 2)
#35's `AC2-root-shows-app-name.test.js` pins the title page at `/`: AC2.1 (in Chrome, `/` has tab title "SecureScope 360", an `<h1>` and a `<p>` with the organisation) and AC2.2 (`src/routes/+page.svelte` renders them). Scenario A2 makes `/` redirect to `/dashboard`, whose tab title is "Security Dashboard | SecureScope 360", so AC2.1 cannot pass once this card is built, and AC2.2 would keep a page nobody can reach. Standing answer SA-2 says existing tests stay unchanged; it was given for upgrades, and these tests pinned a temporary page. Default asked: retire #35's AC2 on this card, with this card's AC1 and AC5 in its place.

### Design
- **Routes** (`src/routes/`): `+page.ts` redirects `/` to `/dashboard` (`redirect(307, ...)` in `load`; client-side with `ssr = false`, so it replaces the history entry). `[...rest]/+page.ts` redirects every unknown path to `/dashboard` (chosen over `+error.svelte`, which would render an error page first; a later card's `/reports/[id]` is more specific and wins). `dashboard/+page.ts` and `reports/+page.ts` return `{ title: 'Security Dashboard' }` / `{ title: 'Security Reports' }`; their `+page.svelte` are empty placeholders (a `<section>` with the page's heading only, as the feature cards fill them). The old `+page.svelte` title page goes (item 2).
- **Title**: pure `tabTitle(pageTitle, appName)` in `src/lib/core/layout/title.ts`: `"<title> | <appName>"`, or `appName` when no title (Angular `AppComponent`). The layout sets `<svelte:head><title>` from `page.data.title` (`$app/state`).
- **Shell** (`src/routes/+layout.svelte`): `.shell` > `Header` + `.shell-body` > `Sidebar` + `<main class="content">{@render children()}</main>`, same classes as Angular so its CSS ports as is. Toast stays out (toast card).
- **Sidebar state**: `src/lib/core/layout/shell-state.svelte.ts`, `createShellState()` with `sidebarCollapsed` (starts `false`) and `toggleSidebar()`; the layout owns one. This is where Angular's second `app.component.spec.ts` test ports to, without a DOM.
- **Header** (`src/lib/core/layout/Header.svelte`): Angular's markup; `onMenuToggle` prop for ☰. Pure helpers in `src/lib/core/layout/header.ts`: `initials(currentUser)` (split on space, first letters, upper case: "SA") and `formatAsOf(referenceDate)` giving "18 Nov 2026, 09:00" in UTC (built from UTC parts and a fixed English month list, not `toLocaleString`, so the result does not depend on the machine's locale or zone).
- **Sidebar** (`src/lib/core/layout/Sidebar.svelte`): `NAV_ITEMS` (label, route, icon, description) in `src/lib/core/layout/nav-items.ts`; props `collapsed` and `currentPath` (the layout passes `page.url.pathname`, so the sidebar never imports `$app/state` and renders in a plain test); a pure `isActive(route, currentPath)` beside `NAV_ITEMS`; `active` class when the current path equals the route or starts with `route + '/'` (Angular's non-exact `routerLinkActive`, so a later `/reports/<id>` keeps Reports highlighted); `title` attribute only when collapsed; footer "v1.0.0 · Mock data". Angular's first `app.component.spec.ts` test (`.nav-label` texts) ports to a `svelte/server` render of the layout's sidebar, as #35's AC2.2 renders a component; no jsdom or testing library is added (SA-3).
- **Styles**: Angular `src/styles.css` to `src/app.css`, imported once by `+layout.svelte`; each component's CSS into its `<style>`. No UI or chart library (local rule).
- **Navigation, scroll, lazy loading**: SvelteKit's client router handles `<a href>` without a reload; each route is its own chunk, as Angular's lazy modules. Nothing to add; the tests prove it.
- **Proof for Test design (its choice, SA-3)**: unit tests for `tabTitle`, `initials`, `formatAsOf`, `NAV_ITEMS`, `createShellState`; built-app checks in headless Chrome as #35: `--dump-dom` for A2-A5 and A7, and for A6 and A8 (clicks, no reload, scroll to top) the Chrome DevTools Protocol over Node 24's built-in `WebSocket`, so no new dependency. Lazy chunks: the build's `_app/immutable/nodes/` has a separate file for each page.

### Roadmap (each step leaves the build and tests green)
1. Rebase the branch on `main` after #35 merges (if it has not merged when Test design starts, on `origin/card/35-sveltekit`, and rebase on main when it merges). Retake the test count.
2. Test design: acceptance tests named `AC<n>...` for the person's criteria, plus the two ported Angular tests; commit; draft PR; red pipeline.
3. Pure helpers and state (`title.ts`, `header.ts`, `nav-items.ts`, `shell-state.svelte.ts`) with their unit tests.
4. `Header.svelte`, `Sidebar.svelte`, `+layout.svelte`, `src/app.css`.
5. Routes: redirects, catch-all, the two placeholders with titles; remove the title page (per item 2). Pipeline green.

Size: about 360 lines (Assess), one slice.

### Criteria (draft, the person's to write; asked in one question)
- AC1 Opening `/` or an unknown path such as `/does-not-exist` shows the Dashboard page at `/dashboard` (A2, A3).
- AC2 The header shows "SecureScope 360", "Northwind Global Services", "Data as of 18 Nov 2026, 09:00 UTC", the avatar "SA" and "Security Analyst" (A4).
- AC3 The sidebar shows two links, "Security Dashboard" with "Posture overview" and "Security Reports" with "Findings register", and the link for the current page is highlighted (A5).
- AC4 The sidebar starts expanded; clicking ☰ collapses it to icons only, and clicking again expands it (A6).
- AC5 The tab title is "Security Dashboard | SecureScope 360" on the Dashboard and "Security Reports | SecureScope 360" on Reports (A7).
- AC6 Clicking each sidebar link changes the page without a full reload, and each page's code is a separate file in the build (A8, lazy loading).
- AC7 The Angular shell's two unit tests have Svelte counterparts that pass: the sidebar's link labels are "Security Dashboard" and "Security Reports", and the sidebar starts expanded and one toggle collapses it.
- AC8 The app builds and type-checks; the existing tests, apart from card #35's title-page test, are unchanged and pass, and the new tests pass, in the pipeline on Node 24 (A1).

### Decisions taken (SA-3)
Catch-all route over `+error.svelte`; state in a `.svelte.ts` factory; `svelte/server` renders instead of jsdom; UTC formatting by hand; CDP over built-in `WebSocket` suggested to Test design.

### Fresh reader
The brief lists no Specialists, so no helper with fresh context could be started (exit criterion not met as written; logged as a known Prime gap). The design was re-read by its writer in a later turn against the draft criteria; findings below.

Findings of the re-read, each resolved:
1. The sidebar read the current path from `$app/state`, which a plain `svelte/server` render in Vitest cannot rely on, so the ported `.nav-label` test could break. Resolved: `currentPath` is a prop and `isActive` a pure function (Sidebar bullet above).
2. Scroll to top. In Angular the scrolling element is `<main class="content">` (`overflow-y: auto` inside a `100vh` shell, `app.component.css`), not the window, so `scrollPositionRestoration: 'top'` scrolls the window, which has nothing to scroll, and `.content` keeps its scroll position across navigation (read from the CSS, not yet run in a browser). SvelteKit also scrolls the window, and its layout keeps the same `<main>`, so the two behave alike with no extra code. Resolved: "from the top" taken out of the draft AC6 and out of the design, since adding a scroll reset would differ from the Angular app. Test design may check it side by side once the pages have content; the card description's "scrolls to the top" is noted as Angular's setting, not its effect.
3. The draft AC8 depends on item 2 ("apart from card #35's title-page test"). Kept, because the default retires that test; if the person keeps it instead, AC8 is reworded from their answer before Test design.
4. Both `src/routes/+page.ts` and `[...rest]` match `/`; SvelteKit ranks the exact root route first, so `/` takes the explicit redirect. No change.

## Plan (continued), the card lead, 2026-12-01

### The person's answer
"OK" on the Plan question (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/36): item 1, AC1-AC8 as drafted; item 2, card #35's title-page test (`tests/acceptance/AC2-root-shows-app-name.test.js`) is retired on this card, AC1 and AC5 in its place; item 3, the main panel keeps its scroll position as in Angular, no scroll reset added. The criteria are copied word for word onto the card's description. AC8's "apart from card #35's title-page test" now holds as written.

### Fresh reader
A new card lead, started with a fresh context, read the design and the draft above for the first time, against the criteria, card #35's branch (`origin/card/35-sveltekit` at db38e46) and the Angular sources (header, sidebar, routing), read through `gh api`. It did not write the design. Findings, each resolved:
1. **Test names collide.** `tests/acceptance/` already holds `AC1-*`, `AC2-*`, `AC4-*` from cards #2 and #35; this card's `AC1`..`AC8` files beside them would make "AC1" ambiguous for the verifiers. Resolved: this card's acceptance tests go in `tests/acceptance/card-36/AC<n>-<slug>.test.js` (names still start with the criterion's number; Vitest's `tests/**` include already covers the folder; helpers imported from `../kit-build.js`).
2. **When #35's title-page test goes.** Deleting it in Test design would leave `src/routes/+page.svelte` untested while it still exists, and its AC2.1 must stay green until the redirect lands. Resolved: the file is deleted in Build, in the same commit that removes `src/routes/+page.svelte` and adds the redirect (roadmap step 5).
3. **#35 moved.** Its head is now db38e46 (the Plan section above read 6bd6456) and it is in Verify, not merged. Resolved: roadmap step 1 bases the branch on `origin/card/35-sveltekit` and rebases on main when #35 merges; the layout read above still holds at db38e46 (same `src/routes`, `kit-build.js`, `vite.config.js`).
4. **Initials.** Angular's getter is `split(' ').map(charAt(0)).join('').toUpperCase()` with no trimming; port it exactly as that, not a "smarter" version. Design note only.
5. **Date.** Angular's `date:'dd MMM yyyy, HH:mm':'UTC'` in en-US gives "18 Nov 2026, 09:00"; the hand-built UTC format matches. No change.
6. **#35's AC1.4** checks that `build/index.html` holds no organisation name; with `ssr = false` the shell stays empty, so the header does not break it. No change.
7. **A6/A8 in Chrome.** `--dump-dom` cannot click. CDP over Node 24's `WebSocket`: start Chrome with `--remote-debugging-port=0 --user-data-dir=<temp>` and read the port from `<temp>/DevToolsActivePort`; a full reload shows as a new `Page.frameNavigated` / a lost `window` marker. Left to Test design (SA-3), noted here so it need not rediscover it.

### Exit criteria of Plan
- Numbered criteria written by a person are on the card: yes, AC1-AC8 by the person's "OK", on the description.
- Design and roadmap committed on the card's branch: yes, this file on `card/36-app-shell-navigation`.
- A helper with fresh context read the design, every finding resolved: yes, the fresh card lead's read above (no separate helper agent could be started; this lead's context had not seen the design before).

## Test design, the card lead, 2026-12-01

### Base
Branch rebased on `origin/card/35-sveltekit` (db38e46), as roadmap step 1 says, since #35 (PR #37) is in Verify and not merged. The rebase rewrote the Plan commit (the Plan done comment's 1995aa0 is now 784f026 on the new base, same content). Baseline on that base: `npm test` 22 passed of 22 in 6 files (`.prime/tmp/36/logs/test-base35.log`).

### The tests
All in `tests/acceptance/card-36/` (fresh-reader finding 1), each file and each test named after its criterion. Browser tests build the app in a copy (#35's `kit-build.js`), serve it, and drive headless Chrome over the DevTools Protocol with Node 24's built-in `WebSocket` (`browser.js`; no new dependency, SA-3): real mouse clicks, `location.pathname`, `document.title`, computed styles.

| Criterion | Test file | What it checks |
|---|---|---|
| AC1 | `AC1-root-and-unknown-paths-go-to-dashboard.test.js` | `/`, `/does-not-exist`, `/no/such/page` end at `/dashboard` with the Dashboard link highlighted |
| AC2 | `AC2-header.test.js` | `.brand-name`, `.brand-org`, `.as-of`, `.avatar`, `.user-name` texts; ☰ button's label |
| AC3 | `AC3-sidebar-links-and-highlight.test.js` | two links (href, label, description), only the current one `active`, on each page |
| AC4 | `AC4-sidebar-collapse.test.js` | starts expanded; ☰ click: `collapsed`, labels hidden, icons shown, `title` set, narrower; second click: back to the start state |
| AC5 | `AC5-tab-titles.test.js` | tab title on each page, opened directly and after sidebar clicks |
| AC6 | `AC6-navigation-without-reload.test.js` | a window marker survives link clicks (no full reload); each page's `_app/immutable/nodes/` script is first fetched when that page is opened from the other |
| AC7 | `AC7-ported-angular-shell-tests.test.js` | Angular `app.component.spec.ts`: `.nav-label` texts of `Sidebar.svelte` (svelte/server render); `createShellState()` starts expanded, one toggle collapses |
| AC8 | `AC8-builds-existing-tests-unchanged.test.js` | existing test files byte-identical to db38e46 (git blob ids), except the retired title-page test; `.nvmrc` 24 and the pipeline runs ci, build, check, test. The build and type-check themselves are observed in the pipeline run |

### Red run
Commit 6ab2ff6 (tests only), draft PR https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/39 (base `card/35-sveltekit` until #35 merges). Pipeline https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46650876674: Build and Type-check pass, Test fails: 17 new tests fail on assertions (path stays `/`, no header, no sidebar, title "SecureScope 360", missing `Sidebar.svelte` and `shell-state.svelte.ts`), not on setup, so Chrome runs in the pipeline. AC8's two tests pass (kept behaviour). Log: `.prime/tmp/36/logs/ci-red.log`.

### Sensitivity check (AC8, kept behaviour)
Done now and to be repeated in Build: append a line to `tests/acceptance/workflow.js`, run AC8: AC8.1 fails (`.prime/tmp/36/logs/sens-ac8.log`); file restored.

### Exit criteria of Test design
- Every criterion has a test named after its number: yes, AC1-AC8 above.
- Tests committed before any build, draft PR linked: yes, 6ab2ff6, PR #39.
- Pipeline on that commit shows the new tests failing: yes, run 46650876674.

## Build, the card lead, 2026-12-01

### What was built (commit c0517a7)
- `src/lib/core/layout/`: `title.ts` (`tabTitle`), `header.ts` (`initials`, an exact port; `formatAsOf`, from UTC parts), `nav-items.ts` (`NAV_ITEMS`, `isActive`), `shell-state.svelte.ts` (`createShellState`), `Header.svelte`, `Sidebar.svelte` (Angular markup and CSS, class names kept), `layout.test.ts` (unit tests of the helpers).
- `src/routes/+layout.svelte`: the shell; the tab title from `page.data.title`; imports `src/app.css` (Angular `src/styles.css` copied as is).
- Routes: `dashboard/` and `reports/` (`+page.ts` returns the title, `+page.svelte` a placeholder heading); `[...rest]/+page.ts` redirects to `/dashboard`.
- Removed: `src/routes/+page.svelte` (the title page) and `tests/acceptance/AC2-root-shows-app-name.test.js`, as the person agreed (item 2).

### Decisions (SA-3)
- One catch-all route handles `/` too, instead of a separate `src/routes/+page.ts` beside it (fresh-reader finding 4): a route needs a page component and the catch-all already matches the empty path; fewer files, same behaviour (AC1.1 proves `/`).
- The tab title is set by the layout's `svelte:head` title, which Svelte 5 writes to `document.title`; the static title in `src/app.html` only covers the first paint. AC5 checks the real title.

### Proof
- Pipeline on c0517a7: success (Build, Type-check, Test); 44 passed of 44 in 14 files. https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46651537223 (log `.prime/tmp/36/logs/ci-green.log`).
- Red run on the tests' commit 6ab2ff6: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/46650876674
- Acceptance tests unchanged since 6ab2ff6: `git diff --stat 6ab2ff6 HEAD -- tests` lists only the retired title-page test.
- Counts: 22 before (base db38e46), minus 2 retired, plus 19 acceptance and 5 unit = 44.
- Local: `npm run check` 0 errors, 0 warnings (212 files); `npm test` 44 of 44.

### Sensitivity checks
- AC8 (kept behaviour): a line appended to `src/lib/core/config/app-config.test.ts` makes AC8.1 fail (`.prime/tmp/36/logs/sens-ac8-build.log`); restored.
- AC6.1: `data-sveltekit-reload` on the sidebar links (forces full reloads) makes AC6.1 fail (`.prime/tmp/36/logs/sens-ac6.log`); restored. AC6.2 still passes then, as it should: it proves separate page files, not the absence of reloads.

### For Review and Verify
- The pull request targets `card/35-sveltekit` until #35 merges; then it is rebased on main (or GitHub retargets it) and the pipeline must pass again there.
- Scroll: no reset added; the main panel keeps its position, as in Angular (the person's item 3).

### Exit criteria of Build
- Pipeline on the latest commit passes, acceptance tests unchanged: yes (the run above; the latest commit adds only this section and has its own run, linked in the done comment).
- Pull request ready for review: yes, PR #39.
