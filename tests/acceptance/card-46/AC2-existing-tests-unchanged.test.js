import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// Card #46, AC2: all existing tests pass unchanged. That they pass is read from the pipeline's full test
// run on the pull request; this test pins that they are unchanged.
//
// Every existing test file, shared helper and the test configuration, as git blob ids on main at 32f746b
// (after card #42's merge), brought up to main 6b1396a after card #30 merged (its tests and pin file, and
// day-month-year.test.ts, added at the blind reviewer's send-back of 2026-12-03). The pipeline checks out
// one commit only, so recorded ids are used, not a diff.
//
// The person's answers of 2026-12-02 and 2026-12-03 let the earlier cards' pins of the browser helper
// (cards #27, #28, #29 and #30) follow its new id, as on card #42. A pin file whose only change is such an
// id changes its own id too, and later pin files pin it, so the pin files are listed first, in the order
// they pin each other: each file's id on main is checked with every id that followed put back to its value
// on main.
const BROWSER = ['tests/acceptance/card-36/browser.js', 'e11bd51756a983ed61d0bb399e4965f0598fe37f'];

const PINS = [
  ['tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js', 'c75bef63a3615747289c144a9aa8e2a594e17645'],
  ['tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js', '1c11252170ad76c4dfd59ecfff470c3494245d3c'],
  ['tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js', 'c123e0e6c70cbbbba570d72f796b32aeab8a9d74'],
  ['tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js', '01c457f314c94e60faed7b753c35605d8b2dc58a'],
  ['tests/acceptance/card-30/AC6-builds-existing-tests-unchanged.test.js', 'b9721289754dc8ff5fb9e3f7774c960792dc8fc2'],
  // Card #31 (main c5f0239) pins the four pin files above, not the helper; the person's answer of
  // 2026-12-03 12:32Z lets those four ids follow.
  ['tests/acceptance/card-31/AC8-builds-existing-tests-unchanged.test.js', 'b2c1235b2548726a8cb749d161dca61c1d8698f1'],
];

// The pin files whose pin of the browser helper follows it (card #42's pins the helper as it was before
// card #42 and is unchanged; card #31's does not pin the helper).
const HELPER_PINS = PINS.filter(([file]) => !file.includes('/card-42/') && !file.includes('/card-31/'));

const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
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
  'tests/acceptance/card-27/dashboard.js': '1613f3b507f7a2b62e1ac1aa515680282ad67056',
  'tests/acceptance/card-28/AC1-risk-distribution.test.js': 'e22874d5ebe992a67d4f416dcf86e808e6df40b3',
  'tests/acceptance/card-28/AC2-findings-trend.test.js': 'c8042964a89056bb6f27cceca412b95da9b60d96',
  'tests/acceptance/card-28/AC3-domain-overview.test.js': 'e5b9aa6a4422a3a581c6fb8248fda75c185f3a52',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js': '4dacd0279dcbff0fdf0aa79d85ca09f26e96155f',
  'tests/acceptance/card-28/AC5-active-incidents.test.js': '146892adffc3d78ae311382cda5d12ea12403f4b',
  'tests/acceptance/card-28/AC6-panel-layout.test.js': '18678ada1b49e6fcf121d4d692c2c601fcead902',
  'tests/acceptance/card-28/panels.js': '129619b2b76c0b25f7f4e4f5290bba2a79035cc8',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js': '5c009d937151cf5a424ef44e6ca506469e6d7ea8',
  'tests/acceptance/card-29/AC2-acknowledge.test.js': 'ee38ff51034ae2367773599c5ab85313ed453e4e',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js': 'c0d12ba9add59d0c79306aea2bc1f846a6d265b9',
  'tests/acceptance/card-29/AC4-empty-state.test.js': 'da9cfd026e7e379ceeeb35d9eeca1c5d6b1e360f',
  'tests/acceptance/card-29/AC5-toast-store.test.js': '77a26403773a442aeb7908b7664629e26ec8bfe2',
  'tests/acceptance/card-29/AC5-toasts.test.js': '4cdb48f1a6833168c0c48028e92054ae8da6a114',
  'tests/acceptance/card-29/alerts.js': 'a1f67a346ceacec2d6f6a1fec06063bb7cc5be75',
  'tests/acceptance/card-30/AC1-count-and-default-order.test.js': 'cbbabc9114e35b44910af46ebd303d6739d48ec3',
  'tests/acceptance/card-30/AC2-row-contents.test.js': 'e96bb0bb4e5bcbde3567710494bd95a3859c3dd3',
  'tests/acceptance/card-30/AC2-row-title-and-overdue-spacing.test.js': '0207b84b73dc889e35acfbc0895df0868815a3bd',
  'tests/acceptance/card-30/AC3-overdue-rows.test.js': 'c16681fa22c3d9765820736fcb7904e02a3994be',
  'tests/acceptance/card-30/AC4-header-sorting.test.js': 'e2acf2e923289a1807cf2a23ce31dbadc6f5b9fd',
  'tests/acceptance/card-30/AC5-empty-state.dom.test.js': 'b123ab442326a853403f7bf4f9c118cf1f7f7338',
  'tests/acceptance/card-30/AC5-ported-finding-query-specs.test.js': 'dc62882905312d7876879e8e1eaf89f1385e0d68',
  'tests/acceptance/card-30/AC5-search-domain-and-overdue-day.test.js': '2dcca72666eaea43d74bc13bfd5b164134d6118a',
  'tests/acceptance/card-30/reports.js': '8097100c6d0be3de024017226dae8967d28bc393',
  // Card #31, merged at main c5f0239.
  'src/lib/core/services/finding-query.test.ts': 'd72dd4682da3fd56eca059071a6f5890f3197690',
  'tests/acceptance/card-31/AC1-search.test.js': '754530b11cd850801f3525682bdbd2f1753cf7b1',
  'tests/acceptance/card-31/AC2-clear-and-slash-key.test.js': 'bcb862ae849d42b6b999b61753647e25074c8c21',
  'tests/acceptance/card-31/AC3-severity-status-overdue.test.js': '8ef8c096a0b370db90dbe151d8e968ecd3395129',
  'tests/acceptance/card-31/AC4-reset-filters.test.js': '15c3059ddef570dc08f35c9f97c7ee0f01951bd6',
  'tests/acceptance/card-31/AC5-sort-with-filters.test.js': 'fa357eefb557bfbe605db8292827813812b4bdfd',
  'tests/acceptance/card-31/AC6-address-presets-filters.test.js': 'a5f07cb461ae8e2c2b72852786831f5850a8a9f1',
  'tests/acceptance/card-31/AC7-dashboard-links.test.js': '080f67269a9d326bcade4061565ed1d590b95f9b',
  'tests/acceptance/card-31/filters.js': '194ed4fffc468f8eaf5c2f44b9000007f8f4e08a',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': '040131057e8592eee155330ade46fb6ef8834364',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js': '4f2c24389bf04cb9ad4f7687a5fa667e1b546170',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js': '70a843407135ef3264f080179b72a30b1d83c9fe',
  'tests/acceptance/card-42/AC3-workaround-gone.test.js': 'c7b0a747254fb8b130b68b3f23afe99a8de02a63',
  'tests/acceptance/kit-build.js': '84306ffece2dfe4769978cdca05df3f44ee100cd',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
  // Not tests, but where a fix that only limits parallel test files would go: kept as on main.
  'vite.config.js': '753e109e68a2303a057f80810c42bee72a9b9fb3',
  '.github/workflows/ci.yml': '3f3dc251bb5171a292cb092d799f07a1ffb90570',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const read = (file) => readFileSync(resolve(root, file));

describe('AC2 all existing tests pass unchanged', () => {
  it('AC2.1 every existing test file, shared helper and the test configuration is unchanged, apart from pins that follow the browser helper', () => {
    // Ids that followed the browser helper, as now -> on main.
    const followed = new Map([[blobId(read(BROWSER[0])), BROWSER[1]]]);
    const changed = [];
    for (const [file, onMain] of [...PINS, ...Object.entries(EXISTING)]) {
      if (!existsSync(resolve(root, file))) {
        changed.push(`${file} (missing)`);
        continue;
      }
      const now = read(file);
      let text = now.toString('utf8');
      for (const [id, mainId] of followed) text = text.replaceAll(id, mainId);
      if (blobId(Buffer.from(text, 'utf8')) !== onMain) changed.push(file);
      else followed.set(blobId(now), onMain);
    }
    expect(changed).toEqual([]);
  });

  it("AC2.2 the earlier cards' pins of the browser helper name the helper as it is now", () => {
    const current = blobId(read(BROWSER[0]));
    expect(HELPER_PINS.length).toBe(4);
    for (const [file] of HELPER_PINS) {
      const pinned = read(file)
        .toString('utf8')
        .match(/'tests\/acceptance\/card-36\/browser\.js': '([0-9a-f]{40})'/)?.[1];
      expect(pinned, file).toBe(current);
    }
  });
});
