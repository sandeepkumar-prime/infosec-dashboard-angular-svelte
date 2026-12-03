import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';

// The existing tests and their helpers as they were before this card (git blob ids at dbc0897, main when
// the card's branch was made, brought up to main e735fd7 after card #29 merged: card #29 changed card-28's
// AC6 test with the person's answer and added its own tests, pinned here as well; then to main 32f746b after
// card #42 merged: its fix of the shared browser helpers moved card-36/browser.js, card-27/dashboard.js and the
// pin tests of cards #27, #28 and #29, the person's answer of 2026-12-02; then card #46's fix of card-36/browser.js and the pin tests of cards #27, #28 and
// #29 that follow it, the person's answer of 2026-12-03). That the build, type-check and tests pass is read from the pipeline on the
// pull request; this test pins what the pipeline runs and that the earlier tests are untouched.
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
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js': 'd66ac90307903d629381a28a46cea47d2d012036',
  'tests/acceptance/card-27/dashboard.js': '1613f3b507f7a2b62e1ac1aa515680282ad67056',
  'tests/acceptance/card-28/AC1-risk-distribution.test.js': 'e22874d5ebe992a67d4f416dcf86e808e6df40b3',
  'tests/acceptance/card-28/AC2-findings-trend.test.js': 'c8042964a89056bb6f27cceca412b95da9b60d96',
  'tests/acceptance/card-28/AC3-domain-overview.test.js': 'e5b9aa6a4422a3a581c6fb8248fda75c185f3a52',
  'tests/acceptance/card-28/AC4-asset-coverage.test.js': '4dacd0279dcbff0fdf0aa79d85ca09f26e96155f',
  'tests/acceptance/card-28/AC5-active-incidents.test.js': '146892adffc3d78ae311382cda5d12ea12403f4b',
  'tests/acceptance/card-28/AC6-panel-layout.test.js': '18678ada1b49e6fcf121d4d692c2c601fcead902',
  'tests/acceptance/card-28/AC7-builds-existing-tests-unchanged.test.js': '4c80908a9b36f4f708832f367e0ad6db3a73df82',
  'tests/acceptance/card-28/panels.js': '129619b2b76c0b25f7f4e4f5290bba2a79035cc8',
  'tests/acceptance/card-29/AC1-recent-alerts-list.test.js': '5c009d937151cf5a424ef44e6ca506469e6d7ea8',
  'tests/acceptance/card-29/AC2-acknowledge.test.js': 'ee38ff51034ae2367773599c5ab85313ed453e4e',
  'tests/acceptance/card-29/AC3-unacknowledged-only.test.js': 'c0d12ba9add59d0c79306aea2bc1f846a6d265b9',
  'tests/acceptance/card-29/AC4-empty-state.test.js': 'da9cfd026e7e379ceeeb35d9eeca1c5d6b1e360f',
  'tests/acceptance/card-29/AC5-toast-store.test.js': '77a26403773a442aeb7908b7664629e26ec8bfe2',
  'tests/acceptance/card-29/AC5-toasts.test.js': '4cdb48f1a6833168c0c48028e92054ae8da6a114',
  'tests/acceptance/card-29/AC6-builds-existing-tests-unchanged.test.js': '7f33ce70fe1552db730346f19849a284548b82f9',
  'tests/acceptance/card-29/alerts.js': 'a1f67a346ceacec2d6f6a1fec06063bb7cc5be75',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': 'ef1d5a5d53d6d95ac7c59e73a42ed7b69d32379b',
  'tests/acceptance/card-36/browser.js': '0b40197813eb0c79a6735ad3461c08162ff955d4',
  'tests/acceptance/kit-build.js': 'eb8816edca154bcd049212deee1b190278294727',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

describe('AC6 the existing tests are unchanged and pass, the new tests pass, the check has no errors, the build succeeds, and the pipeline passes', () => {
  it('AC6.1 the existing tests and their helpers are unchanged', () => {
    const changed = Object.entries(EXISTING)
      .filter(([file, id]) => !existsSync(resolve(root, file)) || blobId(readFileSync(resolve(root, file))) !== id)
      .map(([file]) => file);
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
