import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { removeCopy, serve } from '../kit-build.js';
import { root } from '../workflow.js';
import { blobId, changedAgainstPins } from '../pins.js';
import { INDEX, SCRIPT, makeSite } from './site.js';

// Card #49, AC3: existing tests unchanged and pass, new tests pass, pipeline Test step at most 140 s (the
// person's answer of 2026-12-03 12:05Z; the card first said 94 s).
// That they pass, and the Test step's time, are read from the pipeline's run on the pull request (card file).
// This file pins that they are unchanged, and that the test server still serves what the existing tests expect.
//
// Every existing test file on main d41b506 (after card #46 merged; re-derived at Verify's send-back of
// 2026-12-03). The pipeline checks out one commit only, so recorded ids are used, not a diff.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
  'tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js',
  'tests/acceptance/card-46/AC2-existing-tests-unchanged.test.js',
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
  'tests/acceptance/card-28/AC1-risk-distribution.test.js',
  'tests/acceptance/card-28/AC2-findings-trend.test.js',
  'tests/acceptance/card-28/AC3-domain-overview.test.js',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js',
  'tests/acceptance/card-28/AC5-active-incidents.test.js',
  'tests/acceptance/card-28/AC6-panel-layout.test.js',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js',
  'tests/acceptance/card-29/AC2-acknowledge.test.js',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js',
  'tests/acceptance/card-29/AC4-empty-state.test.js',
  'tests/acceptance/card-29/AC5-toast-store.test.js',
  'tests/acceptance/card-29/AC5-toasts.test.js',
  'tests/acceptance/card-30/AC1-count-and-default-order.test.js',
  'tests/acceptance/card-30/AC2-row-contents.test.js',
  'tests/acceptance/card-30/AC2-row-title-and-overdue-spacing.test.js',
  'tests/acceptance/card-30/AC3-overdue-rows.test.js',
  'tests/acceptance/card-30/AC4-header-sorting.test.js',
  'tests/acceptance/card-30/AC5-empty-state.dom.test.js',
  'tests/acceptance/card-30/AC5-ported-finding-query-specs.test.js',
  'tests/acceptance/card-30/AC5-search-domain-and-overdue-day.test.js',
  'tests/acceptance/card-31/AC1-search.test.js',
  'tests/acceptance/card-31/AC2-clear-and-slash-key.test.js',
  'tests/acceptance/card-31/AC3-severity-status-overdue.test.js',
  'tests/acceptance/card-31/AC4-reset-filters.test.js',
  'tests/acceptance/card-31/AC5-sort-with-filters.test.js',
  'tests/acceptance/card-31/AC6-address-presets-filters.test.js',
  'tests/acceptance/card-31/AC7-dashboard-links.test.js',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js',
  'tests/acceptance/card-42/AC3-workaround-gone.test.js',
  'tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js',
];

// The test configuration and the pipeline, kept as on main d41b506.
const CONFIG = {
  '.github/workflows/ci.yml': '3f3dc251bb5171a292cb092d799f07a1ffb90570',
  'vite.config.js': '753e109e68a2303a057f80810c42bee72a9b9fb3',
};

describe('AC3 existing tests unchanged and pass, new tests pass, pipeline Test step at most 140 s', () => {
  it('AC3.1 every existing test file, the test configuration and the pipeline are unchanged', () => {
    const changed = [
      ...changedAgainstPins(EXISTING),
      ...Object.entries(CONFIG)
        .filter(([f, id]) => blobId(readFileSync(resolve(root, f))) !== id)
        .map(([f]) => f),
    ];
    expect(changed).toEqual([]);
  });

  describe('AC3.2 the test server still serves what the existing browser tests expect', () => {
    let site;
    let server;
    afterAll(async () => {
      await server?.close();
      removeCopy(site);
    });

    it('AC3.2 a file that exists is served with its type, and any other path gets index.html', async () => {
      site = makeSite();
      server = await serve(site);
      const script = await fetch(`${server.url}/_app/start.js`);
      expect(script.status).toBe(200);
      expect(script.headers.get('content-type')).toBe('text/javascript');
      expect(await script.text()).toBe(SCRIPT);
      for (const path of ['/', '/dashboard', '/reports', '/no/such/page', '/_app/no-such.js']) {
        const page = await fetch(`${server.url}${path}`);
        expect(page.status, path).toBe(200);
        expect(page.headers.get('content-type'), path).toBe('text/html');
        expect(await page.text(), path).toBe(INDEX);
      }
    });
  });
});
