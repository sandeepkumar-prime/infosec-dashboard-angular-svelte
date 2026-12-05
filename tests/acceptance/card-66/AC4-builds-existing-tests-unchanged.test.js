import { describe, it, expect } from 'vitest';
import { readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// Every existing test file as it is on main 14646cc (card #52 merged), the base of the card's branch after
// main was merged in. Their git blob ids are in tests/acceptance/pins.json (npm run pins:refresh); shared
// helpers are not pinned (card #52). Standing answer SA-5: at a later merge of main the list follows main's
// test files, recorded in the card file. That the build, type-check and tests pass is read from the
// pipeline on the pull request; this test pins what the pipeline runs and that the earlier tests are untouched.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'src/lib/core/layout/layout.test.ts',
  'src/lib/core/services/finding-query.test.ts',
  'src/lib/features/reports/finding-form.test.ts',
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
  'tests/acceptance/card-32/AC1-open-by-row-or-address.test.js',
  'tests/acceptance/card-32/AC2-details-due-text-history.test.js',
  'tests/acceptance/card-32/AC3-not-found.test.js',
  'tests/acceptance/card-32/AC4-three-ways-to-close.test.js',
  'tests/acceptance/card-32/AC5-form-validation.test.js',
  'tests/acceptance/card-32/AC6-submit-and-effects.test.js',
  'tests/acceptance/card-32/AC7-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-33/AC1-export-all-rows.test.js',
  'tests/acceptance/card-33/AC2-file-bytes.test.js',
  'tests/acceptance/card-33/AC3-filter-and-sort-followed.test.js',
  'tests/acceptance/card-33/AC4-nothing-to-export.test.js',
  'tests/acceptance/card-33/AC5-ported-csv-export-specs.test.js',
  'tests/acceptance/card-33/AC6-export-button.test.js',
  'tests/acceptance/card-33/AC7-builds-existing-tests-unchanged.test.js',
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
  'tests/acceptance/card-49/AC1-close-order.test.js',
  'tests/acceptance/card-49/AC1-server-close-waits-for-open-requests.test.js',
  'tests/acceptance/card-49/AC2-missing-file-error-response.test.js',
  'tests/acceptance/card-49/AC3-existing-tests-unchanged.test.js',
  'tests/acceptance/card-52/AC1-one-list-of-test-file-ids.test.js',
  'tests/acceptance/card-52/AC2-earlier-pin-tests-read-the-list.test.js',
  'tests/acceptance/card-52/AC3-helper-change-touches-no-pin.test.js',
  'tests/acceptance/card-52/AC4-pins-refresh-command.test.js',
  'tests/acceptance/card-52/AC5-helpers-export-what-tests-import.test.js',
  'tests/acceptance/card-52/AC6-builds-in-pipeline-on-node-24.test.js',
];

describe('AC4 the existing tests are unchanged and pass, the new tests pass, and the build and type check pass, in the pipeline', () => {
  it('AC4.1 the existing test files are unchanged', () => {
    expect(changedAgainstPins(EXISTING)).toEqual([]);
  });

  it('AC4.2 the pipeline installs, builds, type-checks and runs every test', () => {
    const runs = allSteps(readWorkflow())
      .map((s) => s.run)
      .filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) {
      expect(runs, cmd).toContain(cmd);
    }
  });
});
