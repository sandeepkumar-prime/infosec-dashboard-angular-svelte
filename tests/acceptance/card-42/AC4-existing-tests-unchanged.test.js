import { describe, it, expect } from 'vitest';
import { changedAgainstPins } from '../pins.js';

// Card #42, AC4: every existing test passes unchanged. That they pass is read from the pipeline's full
// test run on the pull request; this test pins that they are unchanged.
//
// The existing tests and the shared helpers they use, as git blob ids on main at d35d4a0 (after card #27's
// merge). The pipeline checks out one commit only, so a git diff against main cannot run there; recorded
// ids can.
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
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
];

describe('AC4 every existing test passes unchanged', () => {
  it('AC4.1 every existing test file is unchanged', () => {
    const changed = changedAgainstPins(EXISTING);
    expect(changed).toEqual([]);
  });
});
