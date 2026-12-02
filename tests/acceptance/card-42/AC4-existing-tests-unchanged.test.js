import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// Card #42, AC4: every existing test passes unchanged. That they pass is read from the pipeline's full
// test run on the pull request; this test pins that they are unchanged.
//
// The existing tests and the shared helpers they use, as git blob ids on main at d35d4a0 (after card #27's
// merge). The pipeline checks out one commit only, so a git diff against main cannot run there; recorded
// ids can.
const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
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
  'tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js': '0dfb666ef9a983a8bb928cfe7d52d632ad9f98d1',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': 'ef1d5a5d53d6d95ac7c59e73a42ed7b69d32379b',
  'tests/acceptance/kit-build.js': 'eb8816edca154bcd049212deee1b190278294727',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
};

// The two helpers this card changes, with their ids on main at d35d4a0. Some existing tests pin these ids
// (card #27's AC8 pins browser.js). The person's answer of 2026-12-02 allows exactly that pin to follow the
// fixed helper and nothing else: so a test file counts as unchanged when, with each helper's current id put
// back to its id on main, it is byte for byte the file on main.
const HELPERS = {
  'tests/acceptance/card-36/browser.js': '72b2df4a1afb806fc60e3996b786a19c817b9426',
  'tests/acceptance/card-27/dashboard.js': '529a77f61e8d06a7d256b6c3ad26b343a07dbedf',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const read = (file) => readFileSync(resolve(root, file));

describe('AC4 every existing test passes unchanged', () => {
  it('AC4.1 every existing test file and shared helper is unchanged, apart from pins of the two fixed helpers', () => {
    const current = Object.entries(HELPERS).map(([file, mainId]) => [blobId(read(file)), mainId]);
    const changed = Object.entries(EXISTING)
      .filter(([file, id]) => {
        if (!existsSync(resolve(root, file))) return true;
        let text = read(file).toString('utf8');
        for (const [now, onMain] of current) text = text.replaceAll(now, onMain);
        return blobId(Buffer.from(text, 'utf8')) !== id;
      })
      .map(([file]) => file);
    expect(changed).toEqual([]);
  });

  it("AC4.2 card #27's pin of the browser helper names the helper as it is now", () => {
    const pinned = read('tests/acceptance/card-27/AC8-builds-existing-tests-unchanged.test.js')
      .toString('utf8')
      .match(/'tests\/acceptance\/card-36\/browser\.js': '([0-9a-f]{40})'/)?.[1];
    expect(pinned).toBe(blobId(read('tests/acceptance/card-36/browser.js')));
  });
});
