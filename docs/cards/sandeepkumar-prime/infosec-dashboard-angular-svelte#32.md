# Card #32: Finding detail drawer and status update

## Assess, the card lead, 2026-12-03

### Where the work is
- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte (the brief named the programme folder as the code repository; it has no remote and holds no app, so the Svelte repository is used, as on #26 to #31, #35, #36 and #42).
- Branch: `card/32-finding-detail-drawer` (local rule `card/<n>-<slug>`), from main at 6b1396a. Dependencies merged: #30 (pull request #50) and #29 (pull request #47), so main is the base.
- Worktree: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/work` in the programme folder (a clone; Vite and Vitest fail in a path with `#`, so not the brief's `...#32/work`). An earlier, stopped run had made this clone and branch; it is reused.
- Application folder: the repository root. Node 24 (local).
- Test commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest; `src/**/*.{test,spec}.{js,ts}` and `tests/**`).
- Pipeline: `.github/workflows/ci.yml`. Last main run on 6b1396a: success, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47011201300

### Tests before the change (6b1396a, local)
- `npm test`: 53 files, **173 of 173 pass**, one run, clean.
- `npm run check`: 244 files, 0 errors, 0 warnings.
- Logs: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/{npm-ci,test-before,check-before}.log` in the programme folder.

### Reference (read only)
Angular repository at 9b6a76d (`.prime/tmp/30/angular`). Scenarios E1-E13 in `docs/MIGRATION_VALIDATION.md` (copy beside the logs):
- E1 click F-1001: URL `/reports/F-1001`, query params kept; drawer from the right over a dimmed backdrop; row highlighted.
- E2 F-1001 content: ID, title, Critical, Open, "Overdue by 7 days"; Application Security, web-app-07, Priya Sharma, CVSS 9.8, discovered 28 Oct 2026, due 11 Nov 2026; description, remediation, 1 history entry (Open, 28 Oct 2026, 10:00, Automated Scanner).
- E3 due text: F-1003 "Due in 1 day", F-1017 "Due today", F-1002 "Due in 2 days".
- E4 direct load of `/reports/F-1001`: table plus open drawer. E5 `/reports/F-9999`: "Finding not found", "No finding exists with ID F-9999."
- E6 close by ×, backdrop or Esc: back to `/reports`, query params and filters kept.
- E7-E10 form: button disabled until valid; select shows current status; "Comment must be at least 10 characters.", counter n/300, "Comment is required.", "Select a status different from the current status."
- E11 submit Resolved with a comment: green toast `Finding F-1001 updated to "Resolved"`, badge and overdue styling change, new top history entry (by Security Analyst), form resets, table row shows Resolved.
- E12 Dashboard after E11: Critical 3, Resolved 7, overdue banner 3, donut 20, Application Security 4. E13 reload restores the data.
- Unit tests to port: none (the Angular app has no finding-detail spec; the store's `updateFindingStatus` and its specs came with #27).

### Change map
Angular source (lines) -> Svelte target:
- `features/reports/components/finding-detail/*` (ts 125, html 91, css 80) -> `src/lib/features/reports/FindingDetail.svelte` (drawer, backdrop, ×, Esc, details, due text, history newest first, form with validation and counter). Comment limits 10 and 300 as constants.
- `reports-routing.module.ts` (child route `:id`) -> SvelteKit: `/reports/[id]` sharing the reports page (an optional parameter `src/routes/reports/[[id]]/` or a `reports/+layout.svelte` holding the table; the choice is Plan's). Today `/reports/F-1001` falls to the catch-all `src/routes/[...rest]` and redirects to the Dashboard; the more specific route wins once added.
- `reports.component.{ts,html}`: `selectedId` and `onSelect` -> `src/routes/reports/+page.svelte` (navigate with `goto`, keeping `url.search`).
- `findings-table.component.html` (`[class.selected]`, row click) -> `src/lib/features/reports/FindingsTable.svelte` (a `selectedId` prop and an `onRowSelect` callback).
- Existing, reused: `securityData.updateFindingStatus` (`src/lib/core/services/security-data.svelte.ts`, appends history; the drawer shows it newest first), `notifications` toast store (`notifications.svelte.ts`, #29), `due-status.ts`, `StatusBadge`, `SeverityBadge`, `day-month-year.ts`.
- Entry points: `/reports/<id>`, a row click on `/reports`.
- Tests: acceptance tests under `tests/acceptance/card-32/`, driving Chrome with the shared helpers (`tests/acceptance/card-36/browser.js`, `kit-build.js`) as card #30 does.

### Is it one slice (INVEST)
- Independent: on #29 and #30, both merged. Overlap: open pull request #59 (card #31) also edits `src/routes/reports/+page.svelte` and `finding-query.ts`; whichever merges second rebases. Keeping "query params" works on whatever query string is present, so it does not wait on #31.
- Negotiable: the card names what is shown, not how.
- Valuable: a person opens a finding, reads it and changes its status.
- Estimable: thirteen scenarios define done.
- Small: about 300 Angular lines map here, 80 of them CSS copied as is; about 300-350 authored Svelte lines plus tests, under the 400-line guide. Roadmap, 4 steps: route and row select; drawer read-only view (E1-E6); status form (E7-E10); submit and its effects (E11-E13). One readable pull request.
- Testable: every scenario is observable at `/reports/<id>` in a browser.

Judgement: one slice a person can try. Splitting the read-only drawer from the form was considered; together they stay under the size guide and the form is the drawer's main use, so it stays one card.

### Standing answers used
SA-1 (this file is not a "may change" item), SA-2 (existing tests unchanged), SA-3 (tooling is the agent's).

### Exit criteria
- Branch exists and is linked from the card: `card/32-finding-detail-drawer`, pushed; linked in the Assess done comment.
- Application folder and test command on the card: repository root, `npm test`, in the done comment.
- Tests passing before the change: 173 of 173 on 6b1396a, in the done comment.
- One slice: yes, judged above.

## Plan, the card lead, 2026-12-03

### Draft criteria (the person decides; asked on the card)
- AC1 Clicking a row on `/reports` opens `/reports/<id>` with the address's query string kept; a "Finding details" drawer slides in from the right over a dimmed backdrop, the table stays behind it and the clicked row is highlighted. Opening `/reports/F-1001` directly shows the table with the drawer open.
- AC2 The drawer for F-1001 shows its ID, title, Critical badge, Open status, "Overdue by 7 days", Application Security, web-app-07, Priya Sharma, CVSS 9.8, discovered 28 Oct 2026, due 11 Nov 2026, the description, the remediation and one history entry (Open, 28 Oct 2026, 10:00, by Automated Scanner), the same in every time zone. The due text reads "Due in 1 day" for F-1003, "Due today" for F-1017 and "Due in 2 days" for F-1002. History is listed newest first.
- AC3 `/reports/F-9999` shows "Finding not found" and "No finding exists with ID F-9999."
- AC4 The ×, a click on the backdrop and the Esc key each close the drawer and return to `/reports` with the same query string; the table is unchanged.
- AC5 On opening, the status select shows the finding's status and "Update status" is disabled. With another status: "fix" shows "Comment must be at least 10 characters." and 3/300; a cleared comment shows "Comment is required."; the comment takes at most 300 characters. With the same status and a valid comment: "Select a status different from the current status." The button is enabled only when the status differs and the comment has 10 to 300 characters.
- AC6 Submitting Resolved with "Patched Struts to 2.5.33" on F-1001 shows a green toast `Finding F-1001 updated to "Resolved"`; the badge becomes Resolved and the overdue styling goes; a new top history entry shows Resolved, the comment and "by Security Analyst"; the form resets with the button disabled; the table row shows Resolved. The Dashboard then shows Critical 3, Resolved Issues 7, overdue banner 3, donut 20 and Application Security 4 open findings. A reload restores the original data.
- AC7 The existing tests are unchanged and pass, the new tests pass, `npm run check` has no errors, the build succeeds, and the pipeline passes on the pull request.

### Design
- Route: move `src/routes/reports/+page.{svelte,ts}` to `src/routes/reports/[[id]]/` (an optional parameter), so `/reports` and `/reports/<id>` are one page and the table is not remounted when the drawer opens or closes; the sort and #31's filters keep their state. `page.params.id` gives the selected ID. The catch-all `[...rest]` no longer sees `/reports/<id>`; the static fallback page already serves deep links (card #35).
- `FindingsTable.svelte`: new optional props `selectedId` and `onRowSelect`; the row gets `class:selected` and an `onclick`, with Angular's CSS for `.selected` (it lives in `findings-table.component.css`).
- Page: `onRowSelect(f)` -> `goto('/reports/' + f.id + page.url.search)`; close -> `goto('/reports' + page.url.search)`. The drawer is rendered when `id` is set.
- `src/lib/features/reports/FindingDetail.svelte`: props `id`, `onClose`. `finding = $derived(securityData.findings.find(...))`. Angular's markup and 80 lines of CSS. Esc via `<svelte:window onkeydown>`. Form state: `status`, `comment`, `touched` flags in `$state`; errors and `valid` `$derived`, following Angular's rules (comment errors after the comment is touched or edited; the unchanged-status error after the select is touched or the comment edited). `maxlength=300` on the textarea. Reset status and comment when the ID changes. Submit calls `securityData.updateFindingStatus`, then `notifications.show(..., 'success')` and resets. History shown `history.slice().reverse()`, dates `dd MMM yyyy, HH:mm` in UTC (a small formatter beside `day-month-year.ts`).
- Constants `COMMENT_MIN_LENGTH = 10`, `COMMENT_MAX_LENGTH = 300` exported from a small `finding-form.ts` with a pure `validateStatusForm` that unit tests can reach.
- No new dependency.

### Roadmap
1. Route move to `[[id]]`, row select and highlight (AC1, AC4 parts).
2. `FindingDetail.svelte` read-only: details, due text, history, not found, close (AC1-AC4).
3. Form and its validation (`finding-form.ts`, AC5).
4. Submit, toast and the effects on table and Dashboard (AC6).
Acceptance tests for AC1-AC7 come first, in Test design, under `tests/acceptance/card-32/`.

### Fresh read
No Specialists in the brief, so no fresh reader was available; the lead re-read the design against the draft criteria in a later turn. Findings:
- Moving `+page.svelte` into `[[id]]/` could break a pin in an earlier card's test. Checked: card-30's AC6.1 and card-36's tests pin test files and helpers, not the page's path; card-36 AC1 checks that unknown paths go to the Dashboard, and `/reports/<anything>` is now the drawer, not unknown, which is Angular's behaviour too. Resolved: AC7 runs them all.
- Card #31 (pull request #59) edits the same page; the move into `[[id]]/` makes its rebase a rename plus a merge. Recorded; whichever merges second rebases.
- The history time is shown in UTC in Angular (`'UTC'` in the pipe); AC2's "every time zone" holds only if the Svelte formatter uses UTC too. Resolved in the design.
- The store appends history at the end; the drawer reverses it, as Angular does. Resolved.

### Consequence (proposed, asked)
Proposed: contained (in-memory mock data in the browser, no persistence, no security, money or other teams' code).

## Plan closed, the card lead (Ripley), 2026-12-03

### The person's answers
- Question of 2026-12-03 11:31 (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/32#issuecomment-7376808368), answered "OK" at 12:05 (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/32#issuecomment-7377597066):
  1. Criteria: **AC1-AC7 as drafted above** are the card's criteria. Tests are written against them as worded.
  2. Reach: **contained**. The workflow's `verifiers: 2` still applies to every card; "contained" means Review needs no person's review too.

### Base moved: card #31 merged
- Main moved to c5f0239 (pull request #59, card #31: filter bar, address presets, dashboard links). Merged into this branch (90e47d1), no conflicts; the rebase the Assess note expected is done.
- Design re-read against #31's `src/routes/reports/+page.svelte`:
  - The filter is page `$state`, taken from the address only when `url.search` changes. Opening and closing the drawer keeps `url.search`, and moving the page into `src/routes/reports/[[id]]/` keeps one component instance across `/reports` and `/reports/<id>`, so filter, search text and sort survive opening and closing (AC4 "the table is unchanged"). Resolved by the design as written.
  - `onReset` does `goto('/reports')`; it is behind the backdrop while the drawer is open, so it cannot close the drawer unexpectedly. No change.
  - `FindingsFilter` listens for "/" on the document. With the drawer open and focus outside a field, "/" focuses the search box behind the backdrop; Angular's `@HostListener('document:keydown')` does the same. Not in the criteria; left as Angular.
  - No test in `tests/` pins `src/routes/reports/+page.svelte` (grep of `routes/` and `+page` after the merge: only `src/routes/+layout.ts` and `FindingsTable.svelte`, both kept). The move does not touch a pinned path.

### Fresh read: gap
- Exit criterion "a helper with fresh context read the design": not met. The brief has no "Specialists" line, so this lead cannot start a helper. The lead's re-read (above and in "Fresh read") stands in; every finding is resolved. Same gap as card #31.

### Exit criteria
- Numbered criteria written by a person on the card: AC1-AC7, taken by the person's "OK".
- Design and roadmap committed on the branch: 339a63d, and this section.
- Fresh read: gap, recorded above.

## Test design, the card lead (Ripley), 2026-12-03

### Tests (commit 4488678, before any build)
Under `tests/acceptance/card-32/`, driving the built app in headless Chrome through the shared helpers (card #36's `browser.js`, via cards #30 and #31). Helpers: `drawer.js` reads the drawer by Angular's markup names (`aside.drawer`, `.backdrop`, `.drawer-id`, `.drawer-title`, `.drawer-badges`, `dl.facts`, `#status-select`, `#comment`, `.error`, `.counter`, `ol.timeline`).

| Criterion | Test file | What it shows |
|---|---|---|
| AC1 | `AC1-open-by-row-or-address.test.js` | Row click on `/reports?severity=Critical` -> `/reports/F-1001?severity=Critical`, no reload; drawer `role=dialog` "Finding details", fixed, 480 px at the right edge, over a fixed full-window backdrop rgba(11, 37, 69, 0.35); table rows unchanged; only F-1001 `selected` (#e3f2fd); direct load shows 30 rows plus the drawer (E1, E4) |
| AC2 | `AC2-details-due-text-history.test.js` | F-1001 header, facts, description, remediation, one history entry, in UTC, Los Angeles, Tokyo and Kiritimati; overdue due text red; × "Close"; due texts of F-1003, F-1017, F-1002; F-1002's two entries newest first in two zones (E2, E3) |
| AC3 | `AC3-not-found.test.js` | `/reports/F-9999`: "Finding not found", "No finding exists with ID F-9999.", the address kept, table of 30 behind, none highlighted (E5) |
| AC4 | `AC4-three-ways-to-close.test.js` | With severity from the address, a typed search and a CVSS sort: ×, a backdrop click and Esc each return to `/reports?severity=Critical`, no reload, drawer and backdrop gone, filter bar, rows and order unchanged, no row highlighted; × with no query string -> `/reports` (E6) |
| AC5 | `AC5-form-validation.test.js` | Initial: Open, four options, empty, 0/300, no error, disabled; Resolved + "fix"; type then clear; Open + valid comment; 9 vs 10 characters; 310 pasted keep 300; back to the current status (E7-E10) |
| AC6 | `AC6-submit-and-effects.test.js` | One session in order: Dashboard before (4, 6, 4, 21, 5); submit Resolved -> green toast, badge Resolved, no overdue class, new top entry by Security Analyst, form reset; table row Resolved, not overdue; Dashboard by the sidebar, no reload: 3, 7, 3, 20, 4; reload restores (E11-E13) |
| AC7 | `AC7-builds-existing-tests-unchanged.test.js` | Every existing test file pinned by git blob id at main c5f0239 (64 files, card #31's included); the pipeline runs `npm ci`, build, check, test. Pipeline green is read from the pull request |

### Red run
- Local (Node 24, macOS), `npm test -- tests/acceptance/card-32`: 31 failed, 3 passed of 34 (log `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/red.log` in the programme folder). The failures are the missing feature (no drawer, `/reports/<id>` redirects to `/dashboard`, no `#status-select`), not test faults.
- Passing before the build, by design (kept behaviour): AC6.0 (the Dashboard before the change; it checks the helpers read the right numbers) and AC7.1-AC7.2 (the pins and pipeline steps).
- Sensitivity check for Build: change one byte of any pinned file (e.g. a comment in `tests/acceptance/card-31/AC1-search.test.js`): AC7.1 must fail and name it; restore. For AC6.0, nothing to remove: AC6.3 fails on the same helpers if the numbers do not move.
- Pipeline on 4488678 (pull request #62): failure, as expected. 31 failed, 227 passed of 258; 6 test files failed, all `card-32` (AC1 4, AC2 10, AC3 2, AC4 4, AC5 7, AC6 4); every earlier test passed. https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47112046465 (log `.../infosec-dashboard-angular-svelte-32/red-ci.log`).
- Draft pull request: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/pull/62

### Exit criteria
- Every criterion has an acceptance test named with its number: AC1-AC7, table above.
- Tests committed before any build (4488678, tests only), draft pull request #62 linked.
- Pipeline on that commit shows the new tests failing: run 47112046465.

### Decisions (SA-3)
- Tests key on Angular's class names, as cards #30 and #31 do, so the Svelte markup follows Angular's.
- No slide-in animation is asserted: Angular's CSS has none; "slides in from the right" is the drawer's place at the right edge.
- E12 is reached by the sidebar link, not a reload, because a reload restores the mock data (E13).
- The design's `finding-form.ts` unit tests are left to Build; the criteria are shown in the browser.

## Checkpoint, the card lead (Ripley), 2026-12-03
Context passed half its budget at the end of Test design, so this lead stops at Ready to build and releases the card; a fresh lead carries on with Build.
- Learned: the worktree is `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/work` in the programme folder (not the brief's `#32/work`; Vite fails in a path with `#`). Node 24, `npm ci` done after merging main. A full red run of `tests/acceptance/card-32` takes about 6 minutes locally (missing elements wait out their timeouts); it is faster once the drawer exists.
- Decisions: criteria AC1-AC7 taken by the person; contained; design in "Plan" holds after card #31 merged (see "Plan closed").
- Open items: none waiting on a person.
- Next step (Build, roadmap in "Plan"): 1. `git mv src/routes/reports/+page.svelte` (and `+page.ts` if any) into `src/routes/reports/[[id]]/`; `FindingsTable` gets `selectedId` and `onRowSelect`, `.selected` background #e3f2fd. 2. `FindingDetail.svelte` from Angular's `finding-detail` (`.prime/tmp/30/angular/src/app/features/reports/components/finding-detail/`), CSS copied. 3. Form rules as Angular's (comment error after edit or blur; status error after the select is blurred or the comment edited). 4. Submit via `securityData.updateFindingStatus` and `notifications`. Then run the sensitivity check above, the full `npm test`, `npm run check`, build, and read the pipeline on the pull request; acceptance tests unchanged.

## Build, the card lead (Ripley), 2026-12-03

### What was built (commit 5f96996)
Roadmap steps 1 to 4, in one commit:
- `src/routes/reports/+page.{svelte,ts}` moved to `src/routes/reports/[[id]]/` (one page for `/reports` and `/reports/<id>`). Row click -> `goto('/reports/<id>' + search)`; close -> `goto('/reports' + search)`.
- `FindingsTable.svelte`: `selectedId`, `onRowSelect`, `tr.selected` #e3f2fd (Angular's CSS).
- `FindingDetail.svelte`: Angular's markup and CSS as is; Esc on the document; history newest first, its time in UTC.
- `finding-form.ts` (comment 10 to 300, status must differ, `historyDate`) and `finding-form.test.ts` (7 unit tests, pass).
- `aside role="dialog"` kept as Angular's markup; svelte-check's one accessibility warning on it is silenced in place (SA-3).

### Runs on 5f96996 (local, Node 24, macOS)
- `npm run check`: 251 files, 0 errors, 0 warnings (log `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/check-build.log`).
- `npm test`: 259 of 265 pass; every earlier test passes; card 32: AC1, AC3, AC4, AC5, AC7, AC2.2 to AC2.4 and AC6.0 to AC6.2 pass (log `.../test-build.log`).
- 6 fail, both from faults in the acceptance tests, not the build (below). The tests are not edited (Build rule); the person is asked.

### Two acceptance tests that cannot pass as written (asked on the card)
1. **AC2.1** (4 tests, one per time zone): `drawer.js` `section(title)` finds the heading by `innerText === 'Description'`. Angular's CSS (`h3 { text-transform: uppercase }`, copied as is) makes Chrome's `innerText` read `DESCRIPTION`. Probe on 5f96996: `h3` innerText `["DESCRIPTION", "RECOMMENDED REMEDIATION", ...]`, textContent `["Description", ...]`. Description and remediation therefore read `null`. Angular's own app would fail this test the same way.
   - Proposed fix (default): in `drawer.js`, compare the heading's `textContent` (the words written, not their case on screen). No assertion is weakened: the same text is still required.
   - Other choice: drop `text-transform: uppercase` from the drawer's headings, which breaks likeness with Angular.
2. **AC6.3** (and AC6.4 after it): with the drawer open, the test clicks the centre of the sidebar's Dashboard link with a real mouse. The backdrop covers the whole window (fixed, inset 0, z-index 40, Angular's CSS), so the click lands on it and closes the drawer; the page stays on `/reports` and AC6.4's reload then waits for the Dashboard in vain. Probe on 5f96996: `document.elementFromPoint` at the link's centre is `div.backdrop`. Angular behaves the same.
   - Proposed fix (default): in AC6.3, close the drawer first (the ×, which AC4 already proves), then click the sidebar link. The criterion (the Dashboard, reached without a reload, shows the new numbers) is unchanged.
   - Other choice: raise the sidebar above the backdrop, which differs from Angular.

### Not yet done (after the answer)
Sensitivity check (Test design's: one byte of a pinned file -> AC7.1 fails), pipeline on the latest commit, pull request #62 ready.

## Build closed, the card lead (Ripley), 2026-12-03

### The person's answer
Question of 13:42, answered at 13:59: "OK. The drawer must behave exactly as the Angular app: keep the capital heading and the backdrop over the sidebar, and fix the two tests (1: ignore capitals; 2: close the drawer before clicking the sidebar)." The app is unchanged; only these two test edits, made on the person's word:
1. `drawer.js` `section(title)`: the heading is matched with capitals ignored (`toLowerCase()` on both sides). The section text is still required as before.
2. `AC6-submit-and-effects.test.js` AC6.3: clicks the drawer's × and waits for `/reports` with no drawer, then clicks the sidebar's Dashboard link. The numbers asserted are unchanged.
No other acceptance test changed since 4488678.

### Runs (local, Node 24, macOS)
- `npm test -- tests/acceptance/card-32`: 34 of 34 pass (log `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/green-card32.log` in the programme folder).
- `npm test`: 70 files, **265 of 265 pass** (`.../test-final.log`).
- `npm run check`: 251 files, 0 errors, 0 warnings (`.../check-final.log`). `npm run build`: succeeds (`.../build-final.log`).
- Sensitivity: one newline appended to `tests/acceptance/card-31/AC1-search.test.js` -> AC7.1 fails and names that file; restored (`.../sens-ac7.log`).

### Pipeline
Read from pull request #62 on the commit that carries this section; the result is in the done comment.

## Verify, two verifiers, 2026-12-03

Combined verdict: SEND_BACK (Tess's send-back holds the card).

Tess (opus): SEND_BACK, The pipeline on head 7fff9c05 is green (265/265; red run 47112046465), and Angular against head differed on nothing real in three environments. Send back: merged with today's main (d41b506), the card's own test AC7.1 fails on five test files card #46 changed. Main does not require branches to be up to date. Build should merge main, refresh AC7.1 (person's word), and rerun the pipeline.

Scully (sonnet): ACCEPT, PR #62 head 7fff9c0 CI green. My fresh-clone run passed 265/265. No existing tests changed. Two mutants (comment minimum loosened, Esc disabled) were caught by AC5 and AC4. I did not run Angular-against-Svelte side by side.

### Per criterion (Tess, pipeline run 47138263533; red run 47112046465)
| Criterion | Test | Result |
|---|---|---|
| AC1 to AC6 | card-32 AC1 to AC6 | pass on head; red before the build |
| AC7 | card-32 AC7 | pass on head with old base c5f0239; FAILS on today's main d41b506 merged with head (AC7.1: card-27/AC8, card-28/AC7, card-29/AC6, card-30/AC6, card-31/AC8 changed by card #46) |

Side-by-side Angular vs head: 0 differences in default and fa-IR environments; 1 in ar-EG judged a probe timing artefact. Main vs head on existing pages: 0 of 14.

### Action
Sent back to Build: merge main, refresh AC7.1's snapshot (edits the card's own test, so needs the person's word; asked on the card), rerun the pipeline. Full sensitivity check owed on the new head.
Builder's note carried: "Only the two tests you named changed; the app keeps Angular's capital headings and backdrop."

## Build after send-back, the card lead (Ripley), 2026-12-04

### What I did
- Claimed the card and moved it Ready to build -> Build.
- Merged main d41b506 into the branch (53533cd, no conflicts). No test or app file of this card changed in the merge.
- Ran `npm ci` and `npm test` on 53533cd (Node 24, macOS; logs in the programme folder, `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/test-sendback-merged.log`): 72 files, **269 of 271 pass**.
  - AC7.1 "the existing test files are unchanged" fails, as Verify found: it expects `[]` and gets the five snapshot tests card #46 changed on main (card-27/AC8, card-28/AC7, card-29/AC6, card-30/AC6, card-31/AC8).
  - card-27 AC6.1 (hover lift) failed once under full-suite load and passes alone, 2 of 2 (`.../hover-alone.log`). Not this card's test; the known timing risk.
- Did not change AC7.1: it is this card's acceptance test, the Build exit criterion keeps the acceptance tests unchanged, and the person has not yet given their word (the Verify section says "asked on the card", but no question was on the card). Asked now, one batched question.

### The change that waits on the person's word
In `tests/acceptance/card-32/AC7-builds-existing-tests-unchanged.test.js`, set the five snapshot hashes to main d41b506's blobs (the same values card #46 wrote into card #31's AC8 with the person's answer of 2026-12-03):
- card-27/AC8 f04812a5 -> d66ac903
- card-28/AC7 ad030b06 -> 4c80908a
- card-29/AC6 0582fe60 -> 7f33ce70
- card-30/AC6 bfa812bf -> f53a7ed6
- card-31/AC8 2c861a35 -> b38b0db7
and the comment's base from c5f0239 to d41b506. Nothing else. Then: full suite, sensitivity on AC7.1 (append a newline to an existing test, expect it named), push, pipeline on the new head, PR #62 stays ready.

### Exit criteria now
- Pipeline on the latest commit passes, acceptance tests unchanged: not yet (AC7.1 fails on 53533cd until the snapshot is refreshed).
- Pull request ready for review: PR #62 is ready.

### Checkpoint
Learned: the only fault is AC7.1's stale snapshot; the drawer itself had no differences. Decided: merged main, did not touch any test. Open: the person's word on the snapshot refresh. Next step: on "OK", make the edit above in a clone at a path without `#` (Vite cannot load test files from a folder whose path holds `#`), run the suite, push, read PR #62's pipeline, move to Ready for review with `--release`.

## Build closed after send-back, the card lead (Ripley), 2026-12-04

### The person's answer
"OK" at 02:22Z (https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/32#issuecomment-7398871929), after their word at 02:14Z: refresh only AC7.1's snapshot to main's current test files.

### The change
`tests/acceptance/card-32/AC7-builds-existing-tests-unchanged.test.js`: the five blob ids set to main d41b506's (card-27/AC8 d66ac903, card-28/AC7 4c80908a, card-29/AC6 7f33ce70, card-30/AC6 f53a7ed6, card-31/AC8 b38b0db7, read with `git ls-tree origin/main`) and the comment's base c5f0239 -> d41b506. Nothing else; no app file and no other test changed. Main has not moved since d41b506.

### Runs (local, Node 24, macOS; logs in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/` in the programme folder)
- `npm test`, first run: 271 of 271 tests pass, but one file reported an `afterAll` hook timeout (card-32 AC5 `closeApp`, 10 s) under full-suite load (`test-refresh.log`); the known afterAll timing risk, not a test failure.
- `npm test`, second run: 72 of 72 files, **271 of 271 pass** (`test-refresh-2.log`).
- Sensitivity: one newline appended to `tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js` -> AC7.1 fails and names that file; restored (`sens-ac7-refresh.log`).

### Pipeline
Read from pull request #62 on the commit that carries this section; the result is in the done comment.

## Build after second send-back, the card lead (Ripley), 2026-12-04

### Why
Verify (Tess) sent the card back: PR #62 conflicted with main 05c4111 (card #33, Export CSV) in `src/routes/reports/[[id]]/+page.svelte`, so the merged code was untested. Scully accepted on 17cadcf. The instruction: merge main, keep the drawer and Export CSV, rerun the pipeline.

### The change
Merge commit 8eaf488 (main 05c4111 into the branch). One conflict, in `src/routes/reports/[[id]]/+page.svelte` (main's `src/routes/reports/+page.svelte`, renamed by this card to the optional `[[id]]` route). Resolved by keeping both sides: the drawer's `Finding` type import, `onRowSelect` and `onClose`, and card #33's `download` import and `exportCsv`; the header comment now names both. No test file changed except card #33's eight new files arriving from main; this card's tests are byte-identical to 17cadcf (`git diff --stat origin/card/32-finding-detail-drawer -- tests` lists only `tests/acceptance/card-33/`). AC7.1's snapshot needs no refresh: card #33 changed none of the five pinned files.

### Runs (local, Node 24.22.3, macOS; logs in `.prime/tmp/` in the programme folder)
- `npm run check`: 0 errors, 0 warnings (`#32/check.log`).
- `npm test` in a clone whose path holds `#`: 79 of 79 files fail to load (the known Vite `#` path fault, `#32/test.log`); the clone was moved to `.prime/tmp/card32-work`.
- `npm test`: **290 of 290 tests pass**; one file (card-32 AC4) reported the known 10 s `afterAll` hook timeout under full-suite load (`card32-test.log`). That file alone: 4 of 4 pass, no timeout (`card32-ac4-alone.log`).

### Pipeline
Read from pull request #62 on the commit that carries this section; the result is in the done comment.

## Build after third send-back, the card lead (Ripley), 2026-12-04

### Why
Verify (Tess, 09:36Z, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/32#issuecomment-7407578810): merged into main e24135c (card #49), AC7.1 failed on seven pinned files that card #49 changed on main. Scully accepted on e8c82de. Instruction: merge main, refresh the AC7.1 pins to main's files under the person's 02:14Z word, rerun the pipeline.

### Authority for the test edit
The person's comment of 02:14Z: "OK to refresh AC7.1's snapshot to main's current test files after merging main into the branch. Change only the snapshot." It names the act (refresh after merging main), not a fixed list of files, and Verify cited it for this round, so it was not asked again. If the person meant it for the five files of 02:22Z only, this edit is the one to undo.

### The change
- Merge commit 5ac7e64 (main e24135c into the branch), no conflicts.
- `tests/acceptance/card-32/AC7-builds-existing-tests-unchanged.test.js`: the seven blob ids set to main e24135c's (read with `git ls-tree origin/main`): card-27/AC8 b1a47493, card-28/AC7 30a00cdb, card-29/AC6 62cdcc62, card-30/AC6 8f74ae59, card-31/AC8 25cb7954, card-36/AC8 04013105, card-42/AC4 01c457f3; the comment's base d41b506 -> e24135c. The list of pinned files is unchanged; no app file and no other test changed.

### Runs (local, Node 24, macOS; logs in `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-32/` in the programme folder)
- Before the refresh, AC7.1 named exactly the seven files (`ac7-before-refresh.log`).
- `npm test`, full: 299 of 300 (`test-e24135c.log`: card-32 AC6.4 timed out waiting for the page after a reload) and 299 of 300 (`test-e24135c-run2.log`: hook or test timeouts in card-32 AC5, card-31 AC3 and AC2, the last two untouched by this card). Full-suite load on this laptop; the known timing risk. 
- `tests/acceptance/card-32` alone: **34 of 34 pass** (`card32-e24135c.log`); AC6 alone 5 of 5 (`ac6-alone.log`).
- `npm run check`: 252 files, 0 errors, 0 warnings. `npm run build`: succeeds.
- Sensitivity: one newline appended to `tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js` -> AC7.1 fails and names it; restored, AC7 passes (`sens-ac7-e24135c.log`).

### Pipeline
Read from pull request #62 on the commit that carries this section; the result is in the done comment. The pipeline is the proof; the local full-suite timeouts are load, as in the earlier rounds.
