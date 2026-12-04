import { describe, it, expect } from 'vitest';
import { readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// The existing tests and their helpers as they were before this card (git blob ids at dbc0897, main when
// the card's branch was made, brought up to main e735fd7 after card #29 merged: card #29 changed card-28's
// AC6 test with the person's answer and added its own tests, pinned here as well; then to main 32f746b after
// card #42 merged: its fix of the shared browser helpers moved card-36/browser.js, card-27/dashboard.js and the
// pin tests of cards #27, #28 and #29, the person's answer of 2026-12-02). That the build, type-check and tests pass is read from the pipeline on the
// pull request; this test pins what the pipeline runs and that the earlier tests are untouched.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'src/lib/core/layout/layout.test.ts',
  'src/lib/shared/charts.test.ts',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js',
  'tests/acceptance/AC1-workflow-triggers.test.js',
  'tests/acceptance/AC2-install-build-test.test.js',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh',
  'tests/acceptance/AC4-minimal-app.test.js',
  'tests/acceptance/AC5-required-check-on-main.sh',
  'tests/acceptance/card-27/AC1-posture-score.test.js',
  'tests/acceptance/card-27/AC2-total-assets.test.js',
  'tests/acceptance/card-27/AC3-risk-cards.test.js',
  'tests/acceptance/card-27/AC4-incidents-and-resolved.test.js',
  'tests/acceptance/card-27/AC5-overdue-banner.test.js',
  'tests/acceptance/card-27/AC6-hover-lift.test.js',
  'tests/acceptance/card-27/AC7-pipes.test.js',
  'tests/acceptance/card-27/AC7-stat-card.dom.test.js',
  'tests/acceptance/card-27/AC7-store.test.js',
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-28/AC1-risk-distribution.test.js',
  'tests/acceptance/card-28/AC2-findings-trend.test.js',
  'tests/acceptance/card-28/AC3-domain-overview.test.js',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js',
  'tests/acceptance/card-28/AC5-active-incidents.test.js',
  'tests/acceptance/card-28/AC6-panel-layout.test.js',
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js',
  'tests/acceptance/card-29/AC2-acknowledge.test.js',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js',
  'tests/acceptance/card-29/AC4-empty-state.test.js',
  'tests/acceptance/card-29/AC5-toast-store.test.js',
  'tests/acceptance/card-29/AC5-toasts.test.js',
  'tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
];

describe('AC6 the existing tests are unchanged and pass, the new tests pass, the check has no errors, the build succeeds, and the pipeline passes', () => {
  it('AC6.1 the existing tests and their helpers are unchanged', () => {
    const changed = changedAgainstPins(EXISTING);
    expect(changed).toEqual([]);
  });

  it('AC6.2 the pipeline installs, builds, type-checks and runs every test', () => {
    const runs = allSteps(readWorkflow())
      .map((s) => s.run)
      .filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) {
      expect(runs, cmd).toContain(cmd);
    }
  });
});
