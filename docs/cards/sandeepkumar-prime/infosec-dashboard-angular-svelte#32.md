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
