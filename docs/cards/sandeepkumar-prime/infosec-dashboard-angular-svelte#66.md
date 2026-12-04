# Card #66: Line the finding drawer's header up with the Angular app's (1 px higher in Svelte)

## Assess, the card lead, 2026-12-04

### Where the work is
- Repository: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte, branch `card/66-drawer-header-align` from main at 58e01c8.
- Worktree: `.prime/tmp/sandeepkumar-prime/infosec-dashboard-angular-svelte-66/work` in the programme folder (a clone; no `#` in the path, see facts). Card #34's harness checked out beside it in `../sbs34` (origin/card/34-side-by-side-acceptance-run at c63dc78), `node_modules` linked from `work`.
- Application folder: the repository root. Node 24.22.3 (local). Commands: `npm ci`, `npm run build`, `npm run check`, `npm test` (as in `.prime/facts.md`).
- Pipeline: `.github/workflows/ci.yml`. Last main run on 58e01c8: failure, https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/actions/runs/47358217422 (card #32's AC6.4 timing flake, being fixed on card #68; not this card's to fix).

### Tests before the change (58e01c8, local)
- `npm run build` and `npm run check`: pass, 0 errors.
- `npm test`: 83 files, 300 tests passed in the full run; 4 browser files (card-29 AC5, card-31 AC7, card-32 AC5 and AC6) hit vitest's 10 s hook timeout while many Chromes started at once. Rerun alone: 4 files, 25 of 25 pass. So **325 of 325 tests pass**, with the 4 files needing a rerun on this loaded machine. Card #32's AC6.4 passed here.

### Reference (read only)
Angular repository working copy `~/Prime/infosec-dashboard-angular` at 9b6a76d, its build `dist/securescope-360`. Its gates are in `.prime/facts.md` already. Scenario E1 of `docs/MIGRATION_VALIDATION.md`: click F-1001 on `/reports?severity=Critical`; the drawer opens over a dimmed backdrop, row highlighted.

### Cause
The drawer's markup and CSS are the same in both apps. The difference is Angular's component host elements. In Angular the badge row holds `<app-severity-badge>` and `<app-status-badge>`, unstyled elements (display inline, made block as flex items) that wrap the badge. Each host is a block holding one line: the line box has the parent's 14 px font strut, so the host is 18 px tall (17.5 px for the status) and the badge sits on the baseline 1 px lower inside it. In Svelte the `<span class="badge">` and `<span class="status">` are the flex items themselves, so the row is 17 px. The row is 1 px shorter, so the header border and the whole drawer body sit 1 px higher.

Measured in headless Chrome at 1440 px (`#66-evidence/probe.mjs`):

| | header height | badge row (top, height) | badge top | status top |
|---|---|---|---|---|
| Angular | 104 | 69, 18 | 70 | 71.75 |
| Svelte main | 103 | 69, 17 | 69 | 70 |
| Svelte with host spans (prototype) | 104 | 69, 18 | 70 | 71.75 |

### Side-by-side
- Main 58e01c8, `SBS_ONLY=E1,E6` with card #34's `side-by-side/run.mjs`: E1 differs, **2.02%** of pixels (CI saw 1.84%; fonts differ by machine), E6 passes.
- Prototype (`#66-evidence/prototype.diff`: each shared badge component wraps its markup in a plain `<span class="host">`, like Angular's host): full run, **71 of 71 scenarios pass**, 24 of 24 ported unit tests; E1 now 0.010%. Largest other screenshot difference: C4 0.171% (under the 0.5% limit). Reports in the scratch folder, not kept.
- The prototype was reverted; nothing is built yet (tests come first).

### Change readiness
`change.py` could not run (this machine's Python 3.9; already logged as Prime issue P-89). Judged by hand: **proceed with review**. The change is two lines of markup in `src/lib/shared/components/{SeverityBadge,StatusBadge}.svelte`; the badges are used in the drawer (header and history), the findings table, recent alerts and the dashboard's incident table. In table cells an inline wrapper changes nothing; where a badge is a flex item it now matches Angular's host. The full side-by-side run would notice a break on every page (it did not see one). No CSS selector in `src` or `tests` uses a child or sibling combinator on `.badge` or `.status`.

### Change map
- `src/lib/shared/components/SeverityBadge.svelte`, `StatusBadge.svelte`: wrap in a host span.
- Seen in: `src/lib/features/reports/FindingDetail.svelte` (header, history), `FindingsTable.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/routes/dashboard/+page.svelte`.
- Entry points: `/reports/F-1001?severity=Critical` (E1), `/reports`, `/dashboard`.
- Tests: new acceptance tests under `tests/acceptance/card-66/`, with the shared Chrome helpers (`tests/acceptance/card-36/browser.js`, `kit-build.js`). Main's CI has no Angular build, so a pipeline test checks the Svelte geometry against the Angular values recorded above; the pixel proof is card #34's side-by-side run.

### Is it one slice
Yes: one visible fix a person can try (open F-1001, compare), two lines of source, a day at most. No split.

### For Plan (the person's)
- The numbered criteria. Proposed defaults are in Plan's question.
