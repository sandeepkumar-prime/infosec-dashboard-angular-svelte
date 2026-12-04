import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';

// Every existing test file as it was on main d41b506, merged into the card's branch before these tests were
// written (git blob ids). Test files only: shared helpers (browser.js, filters.js, reports.js and the like) are
// not pinned, so a later fix to a helper does not force this pin to change. That the build, type-check and
// tests pass on Node 24 is read from the pipeline on the pull request; this test pins what the pipeline runs and
// that the earlier tests are untouched.
const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
  'src/lib/core/services/finding-query.test.ts': 'd72dd4682da3fd56eca059071a6f5890f3197690',
  'src/lib/shared/charts.test.ts': 'fd70c4b698ea873b910d2295d7fdb36c6b8e4236',
  'src/lib/shared/format/day-month-year.test.ts': 'a9b5c7682caf6e04d056e6d31198ca4bb014d090',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js': 'c1790283f0c854c5d5e35cc0bd65b2fb08b9e1e5',
  'tests/acceptance/AC1-workflow-triggers.test.js': 'caea6f4f985108aa2633f902215d6304d841e23a',
  'tests/acceptance/AC2-install-build-test.test.js': 'acd49c6654fcfa81290fea1968f92f2e2f320c8d',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh': 'ca42bdbe0b0ad8894426c53213e6b038148590f7',
  'tests/acceptance/AC4-minimal-app.test.js': '77b68750d000c9ace416ab0054962988d29ee23a',
  'tests/acceptance/AC5-required-check-on-main.sh': '62dd43fbd50d75f2fe2c081e65b6bd83cfed9dfc',
  'tests/acceptance/card-27/AC1-posture-score.test.js': '04b30542ee5583dc98caf855fb967bc23daeed35',
  'tests/acceptance/card-27/AC2-total-assets.test.js': '65e1d3bfbf6c0a16cc353c9f22663599f37e9d76',
  'tests/acceptance/card-27/AC3-risk-cards.test.js': 'bbb2b087890f48119208748a1de352179268ffc6',
  'tests/acceptance/card-27/AC4-incidents-and-resolved.test.js': '3d37e2c36956dbd294697e89f65069d9a7d3339f',
  'tests/acceptance/card-27/AC5-overdue-banner.test.js': 'ef71a1ea1b9b9281d67db41b52f1fe3c793ad6f5',
  'tests/acceptance/card-27/AC6-hover-lift.test.js': '500e020b73396c89c7fd8994b88cd1e8f5c92bbe',
  'tests/acceptance/card-27/AC7-pipes.test.js': '4ac469a70351ffead6f2cf71cb43c7f322f53a70',
  'tests/acceptance/card-27/AC7-stat-card.dom.test.js': '95aab3f365cd4e00b17faea36b4dc78c482655e5',
  'tests/acceptance/card-27/AC7-store.test.js': 'd4a61722df16b91d212fcb7c21d9ff7ea36bc526',
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js': 'd66ac90307903d629381a28a46cea47d2d012036',
  'tests/acceptance/card-28/AC1-risk-distribution.test.js': 'e22874d5ebe992a67d4f416dcf86e808e6df40b3',
  'tests/acceptance/card-28/AC2-findings-trend.test.js': 'c8042964a89056bb6f27cceca412b95da9b60d96',
  'tests/acceptance/card-28/AC3-domain-overview.test.js': 'e5b9aa6a4422a3a581c6fb8248fda75c185f3a52',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js': '4dacd0279dcbff0fdf0aa79d85ca09f26e96155f',
  'tests/acceptance/card-28/AC5-active-incidents.test.js': '146892adffc3d78ae311382cda5d12ea12403f4b',
  'tests/acceptance/card-28/AC6-panel-layout.test.js': '18678ada1b49e6fcf121d4d692c2c601fcead902',
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js': '4c80908a9b36f4f708832f367e0ad6db3a73df82',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js': '5c009d937151cf5a424ef44e6ca506469e6d7ea8',
  'tests/acceptance/card-29/AC2-acknowledge.test.js': 'ee38ff51034ae2367773599c5ab85313ed453e4e',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js': 'c0d12ba9add59d0c79306aea2bc1f846a6d265b9',
  'tests/acceptance/card-29/AC4-empty-state.test.js': 'da9cfd026e7e379ceeeb35d9eeca1c5d6b1e360f',
  'tests/acceptance/card-29/AC5-toast-store.test.js': '77a26403773a442aeb7908b7664629e26ec8bfe2',
  'tests/acceptance/card-29/AC5-toasts.test.js': '4cdb48f1a6833168c0c48028e92054ae8da6a114',
  'tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js': '7f33ce70fe1552db730346f19849a284548b82f9',
  'tests/acceptance/card-30/AC1-count-and-default-order.test.js': 'cbbabc9114e35b44910af46ebd303d6739d48ec3',
  'tests/acceptance/card-30/AC2-row-contents.test.js': 'e96bb0bb4e5bcbde3567710494bd95a3859c3dd3',
  'tests/acceptance/card-30/AC2-row-title-and-overdue-spacing.test.js': '0207b84b73dc889e35acfbc0895df0868815a3bd',
  'tests/acceptance/card-30/AC3-overdue-rows.test.js': 'c16681fa22c3d9765820736fcb7904e02a3994be',
  'tests/acceptance/card-30/AC4-header-sorting.test.js': 'e2acf2e923289a1807cf2a23ce31dbadc6f5b9fd',
  'tests/acceptance/card-30/AC5-empty-state.dom.test.js': 'b123ab442326a853403f7bf4f9c118cf1f7f7338',
  'tests/acceptance/card-30/AC5-ported-finding-query-specs.test.js': 'dc62882905312d7876879e8e1eaf89f1385e0d68',
  'tests/acceptance/card-30/AC5-search-domain-and-overdue-day.test.js': '2dcca72666eaea43d74bc13bfd5b164134d6118a',
  'tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js': 'f53a7ed61e832f0c2c20c0a0b9e0a38aab910f05',
  'tests/acceptance/card-31/AC1-search.test.js': '754530b11cd850801f3525682bdbd2f1753cf7b1',
  'tests/acceptance/card-31/AC2-clear-and-slash-key.test.js': 'bcb862ae849d42b6b999b61753647e25074c8c21',
  'tests/acceptance/card-31/AC3-severity-status-overdue.test.js': '8ef8c096a0b370db90dbe151d8e968ecd3395129',
  'tests/acceptance/card-31/AC4-reset-filters.test.js': '15c3059ddef570dc08f35c9f97c7ee0f01951bd6',
  'tests/acceptance/card-31/AC5-sort-with-filters.test.js': 'fa357eefb557bfbe605db8292827813812b4bdfd',
  'tests/acceptance/card-31/AC6-address-presets-filters.test.js': 'a5f07cb461ae8e2c2b72852786831f5850a8a9f1',
  'tests/acceptance/card-31/AC7-dashboard-links.test.js': '080f67269a9d326bcade4061565ed1d590b95f9b',
  'tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js': 'b38b0db74c87dda3bdb2f561db852e9d71205e02',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': 'ef1d5a5d53d6d95ac7c59e73a42ed7b69d32379b',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js': '4f2c24389bf04cb9ad4f7687a5fa667e1b546170',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js': 'b9174581048dcc7bc9341f9d87fb8563fe8aebf6',
  'tests/acceptance/card-42/AC3-workaround-gone.test.js': 'c7b0a747254fb8b130b68b3f23afe99a8de02a63',
  'tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js': 'e64c0ecfcc25aefea71adab19d330545aa3f6d11',
  'tests/acceptance/card-46/AC1-parallel-chrome-startup.test.js': '233f13f9bd8c3a4b5a3cbef599ae5b539c2811e0',
  'tests/acceptance/card-46/AC2-existing-tests-unchanged.test.js': '9cd6bbdee9aa240f7e07555297c2c2a844d42c08',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

describe('AC7 the app builds and type-checks, the existing tests are unchanged and pass, and the new tests pass, in the pipeline on Node 24', () => {
  it('AC7.1 the existing test files are unchanged', () => {
    const changed = Object.entries(EXISTING)
      .filter(([file, id]) => !existsSync(resolve(root, file)) || blobId(readFileSync(resolve(root, file))) !== id)
      .map(([file]) => file);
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
