import { describe, it, expect } from 'vitest';
import { readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// The existing tests and their helpers as they were before this card (git blob ids at dbc0897, main when the
// card's branch was cut). That the build, type-check and tests pass is read from the pipeline on the pull
// request; this test pins what the pipeline runs and that the earlier tests are untouched.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'src/lib/core/layout/layout.test.ts',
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
  // card-28/AC6-panel-layout.test.js is left out: the person's answer A on card #29 (2026-12-02) added the
  // alerts panel to its domains row, as in Angular. AC6.3 below pins that it changed by that one panel only.
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
];

describe('AC6 the build, the type check and the existing tests are unchanged and pass, and the new tests pass, in the pipeline', () => {
  it('AC6.1 the existing tests and their helpers are unchanged', () => {
    const changed = changedAgainstPins(EXISTING);
    expect(changed).toEqual([]);
  });

  it("AC6.3 card 28's layout test differs from dbc0897 only by the alerts panel (the person's answer A)", () => {
    const file = 'tests/acceptance/card-28/AC6-panel-layout.test.js';
    // Its id after the alerts panel was added is the one on the list (card #52).
    expect(changedAgainstPins([file])).toEqual([]);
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
