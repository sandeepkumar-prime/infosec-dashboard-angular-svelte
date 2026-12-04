# Card #68: Make main's pipeline pass again (card #32's reload test AC6.4)

Card: https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68
Branch: `card/68-reload-test-main-green`, made from main 58e01c8.
Issue record: #67 (the person's answer: OK to this fix card).

## Assess, the card lead, 2026-12-04

### Where the application sits and how it is tested
- Repository root is the app (SvelteKit, Node 24). Commands as in `.prime/facts.md` "Build and test": `npm ci`, `npm run build`, `npm run check`, `npm test` (Vitest).
- Baseline on main 58e01c8, this machine (macOS, Node 24.22.3): 300 of 300 tests pass, 82 of 83 files; the 83rd file (card-32 AC5) failed only its `afterAll` (Chrome close over the 10 s hook timeout, a local machine effect already known, not this card). AC6.4 passed locally.
- Pipeline: `.github/workflows/ci.yml`, one job `build-and-test` (Install, Build, Type-check, Test).

### Change map
- The failing test: `tests/acceptance/card-32/AC6-submit-and-effects.test.js`, AC6.4, lines 131-134 (the reload and its wait). Its helpers: `tests/acceptance/card-36/browser.js` (`Page.send`, `Page.waitFor`, `goto`), `tests/acceptance/card-27/dashboard.js` (`readCard`), `tests/acceptance/card-32/drawer.js` (`markWindow`, `sameWindow`, `openAt`).
- No other test reloads the page (`grep Page.reload|location.reload` finds only AC6.4).
- App code: none needs to change (see the cause below).

### Cause, from evidence: the test reads before the reloaded Dashboard is drawn; the app keeps its data
1. Main's merge commit 58e01c8 has the same tree as #32's branch head 6dc0ab0 (`git diff 6dc0ab0 58e01c8` is empty). So the code is the same where it passed and where it failed: the failure is timing, not a merge effect of #49 or #33.
2. AC6.4 is intermittent, not "always red on main". Runs that hold main 58e01c8: AC6.4 failed in 47358217422 (main) and 47364292297 (#34, c39001b); it passed in 47360825129 and 47361668703 (#52), 47365423040 (#34), 47370420671, 47371082916, 47372827033 (#55, other tests failed there).
3. In the main failure, line 135 (`sameWindow` is null: the page is the new document) passed and line 136 read no Critical card: the reloaded page existed but had not drawn yet.
4. The mechanism: the DevTools call `Page.reload` answers when the reload is started, before the new page replaces the old one. AC6.4 then waits for `readyState === 'complete'` and 7 `.stat-card`s, which the OLD page (the Dashboard of AC6.3) already satisfies. The wait ends at once; by the next read the new page is there but empty.
5. Probe (`infosec-dashboard-angular-svelte#68/reload-probe.test.js`, outputs `out1.json`, `out2.json` beside this file; it replays AC6.0-AC6.3's session, then AC6.4's own reload, wait and read, and then samples the page every 20 ms; Chrome's CPU throttling stands in for a slow CI runner):
   - Run 1, 5 rounds each at CPU rate 1, 4, 8, 16: rate 1 passed 5 of 5 (wait 142-160 ms); rates 4, 8, 16 failed 15 of 15 exactly as CI did (wait met in 9-49 ms, marker null, Critical null).
   - Run 2, the wait made to report which page met it: every early read was met by the old page ("same document"), including 1 of 3 at rate 1; each passing read was met by the new page.
   - In all 29 rounds the reloaded Dashboard then showed Critical 4 and Resolved 6, 80-370 ms after the reload. The app does not lose data on reload; the mock data comes back every time.
6. Conclusion: test timing is at fault. By the card, only how AC6.4 waits may change, with the person's word; its expected values stay.

### Change readiness
`change-readiness`'s `change.py` could not run here (SyntaxError under this machine's Python 3.9; logged in `prime-usage-issues.md`). My judgement instead: proceed with review. The change is test-only (one wait in one test, or one helper method), no app code; the probe above is a check that tells the old wait from a correct one (fails 15 of 15 when throttled vs. the new page met).

### Side-by-side
Not needed for behaviour: no app change is proposed. The probe shows the Svelte app restores Critical 4, Resolved 6 on reload, as MIGRATION_VALIDATION E13 expects of Angular.

### Slice
One slice: one wait in one test (or one helper), under 30 lines with its new test, a person can try it by running the suite. No split.

### Things to know for Plan and Build
- SA-2 forbids changing existing tests; the card itself says only the wait may change, with the person's word. That word is the question's item 2.
- Card #52's branch pins this test file's blob (494ce57). Whichever of #52 and #68 merges second refreshes that pin under SA-5.
- `goto()` in `card-36/browser.js` waits for `readyState === 'complete'` after `Page.navigate`; it has not failed in any run seen, so it is left alone.

### Decisions a person will need (Plan's question, with my defaults)
1. Criteria (default):
   - AC1 AC6.4 waits for the reloaded page (the pre-reload page gone, the Dashboard drawn) before it reads; its expected values are unchanged: Critical 4, Resolved 6, donut 21 OPEN RISKS; F-1001 Open, "Overdue by 7 days", one history entry; table row Open.
   - AC2 A new test replays AC6.4's reload under slowed CPU (Chrome throttling 4x and 8x, 5 rounds each) and shows the reloaded Dashboard read is Critical 4 and Resolved 6 every round; the same replay with the old wait reads too early.
   - AC3 No app code changes; every other existing test file is unchanged and passes; the pipeline passes on the pull request and on main after the merge.
2. How the wait changes (the person's word the card asks for): (a) default: change AC6.4's wait line in the test file; (b) leave the test file as it is and make the shared browser helper's reload wait for the new page; (c) other.
3. Consequence: contained (test code only; no data, security, money or other teams' code).

## Plan, the card lead, 2026-12-04

Asked the person one batched question (criteria, how AC6.4's wait changes, consequence mark), with defaults as in Assess's "Decisions a person will need": https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68#issuecomment-7417420643. The card is parked in Plan, labelled blocked, claim kept. Next step after the answer: copy the criteria onto the card word for word, write the design and roadmap here, have a fresh reader check it, then Test design (AC2's throttled replay first, red on the old wait).
