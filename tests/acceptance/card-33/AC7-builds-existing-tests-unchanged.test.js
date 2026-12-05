import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// Every existing test file as it was on main d41b506, merged into the card's branch before these tests were
// written (git blob ids). Test files only: shared helpers (browser.js, filters.js, reports.js and the like) are
// not pinned, so a later fix to a helper does not force this pin to change. That the build, type-check and
// tests pass on Node 24 is read from the pipeline on the pull request; this test pins what the pipeline runs and
// that the earlier tests are untouched.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'src/lib/core/layout/layout.test.ts',
  'src/lib/core/services/finding-query.test.ts',
  'src/lib/shared/charts.test.ts',
  'src/lib/shared/format/day-month-year.test.ts',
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
  'tests/acceptance/card-30/AC1-count-and-default-order.test.js',
  'tests/acceptance/card-30/AC2-row-contents.test.js',
  'tests/acceptance/card-30/AC2-row-title-and-overdue-spacing.test.js',
  'tests/acceptance/card-30/AC3-overdue-rows.test.js',
  'tests/acceptance/card-30/AC4-header-sorting.test.js',
  'tests/acceptance/card-30/AC5-empty-state.dom.test.js',
  'tests/acceptance/card-30/AC5-ported-finding-query-specs.test.js',
  'tests/acceptance/card-30/AC5-search-domain-and-overdue-day.test.js',
  'tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-31/AC1-search.test.js',
  'tests/acceptance/card-31/AC2-clear-and-slash-key.test.js',
  'tests/acceptance/card-31/AC3-severity-status-overdue.test.js',
  'tests/acceptance/card-31/AC4-reset-filters.test.js',
  'tests/acceptance/card-31/AC5-sort-with-filters.test.js',
  'tests/acceptance/card-31/AC6-address-presets-filters.test.js',
  'tests/acceptance/card-31/AC7-dashboard-links.test.js',
  'tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js',
  'tests/acceptance/card-42/AC3-workaround-gone.test.js',
  'tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js',
  'tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js',
  'tests/acceptance/card-46/AC2-existing-tests-unchanged.test.js',
];

describe('AC7 the app builds and type-checks, the existing tests are unchanged and pass, and the new tests pass, in the pipeline on Node 24', () => {
  it('AC7.1 the existing test files are unchanged', () => {
    const changed = changedAgainstPins(EXISTING);
    expect(changed).toEqual([]);
  });

  it('AC7.2 the pipeline runs on Node 24 and installs, builds, type-checks and runs every test', () => {
    const steps = allSteps(readWorkflow());
    const runs = steps.map((s) => s.run).filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) {
      expect(runs, cmd).toContain(cmd);
    }
    // Node from actions/setup-node: node-version 24, or node-version-file naming a file that says 24.
    const node = steps
      .filter((s) => String(s.uses ?? '').startsWith('actions/setup-node'))
      .map((s) => s.with?.['node-version'] ?? (s.with?.['node-version-file'] && readFileSync(resolve(root, s.with['node-version-file']), 'utf8')))
      .map((v) => String(v).trim());
    expect(node, 'actions/setup-node on Node 24').toContain('24');
  });

  it('AC7.3 the new tests are there, one or more per criterion AC1-AC6', () => {
    const files = readdirSync(resolve(root, 'tests/acceptance/card-33')).filter((f) => f.endsWith('.test.js'));
    for (const n of [1, 2, 3, 4, 5, 6]) {
      expect(files.some((f) => f.startsWith(`AC${n}-`)), `a test file starting AC${n}-`).toBe(true);
    }
  });
});
