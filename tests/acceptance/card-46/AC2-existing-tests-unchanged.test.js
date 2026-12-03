import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// Card #46, AC2: all existing tests pass unchanged. That they pass is read from the pipeline's full test
// run on the pull request; this test pins that they are unchanged.
//
// Every existing test file, shared helper and the test configuration, as git blob ids on main at 32f746b
// (after card #42's merge). The pipeline checks out one commit only, so recorded ids are used, not a diff.
//
// The person's answer of 2026-12-02 lets the earlier cards' pins of the browser helper follow its new id,
// as on card #42. A pin file whose only change is such an id changes its own id too, and later pin files
// pin it, so the pin files are listed first, in the order they pin each other: each file's id on main is
// checked with every id that followed put back to its value on main.
const BROWSER = ['tests/acceptance/card-36/browser.js', 'e11bd51756a983ed61d0bb399e4965f0598fe37f'];

const PINS = [
  ['tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js', 'c75bef63a3615747289c144a9aa8e2a594e17645'],
  ['tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js', '1c11252170ad76c4dfd59ecfff470c3494245d3c'],
  ['tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js', 'c123e0e6c70cbbbba570d72f796b32aeab8a9d74'],
  ['tests/acceptance/card-42/AC4-existing-tests-unchanged.test.js', '01c457f314c94e60faed7b753c35605d8b2dc58a'],
];

const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
  'src/lib/shared/charts.test.ts': 'fd70c4b698ea873b910d2295d7fdb36c6b8e4236',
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
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': '040131057e8592eee155330ade46fb6ef8834364',
  'tests/acceptance/card-42/AC1-close-waits-for-chrome.test.js': '4f2c24389bf04cb9ad4f7687a5fa667e1b546170',
  'tests/acceptance/card-42/AC2-profile-removal-retried.test.js': 'b9174581048dcc7bc9341f9d87fb8563fe8aebf6',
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
    for (const [file] of PINS.slice(0, 3)) {
      const pinned = read(file)
        .toString('utf8')
        .match(/'tests\/acceptance\/card-36\/browser\.js': '([0-9a-f]{40})'/)?.[1];
      expect(pinned, file).toBe(current);
    }
  });
});
