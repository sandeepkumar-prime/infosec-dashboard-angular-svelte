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
