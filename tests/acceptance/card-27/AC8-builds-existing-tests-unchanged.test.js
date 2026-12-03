import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';

// The existing tests and their helpers as they were before this card (git blob ids on main at a067531,
// after card #36's merge). That the build, type-check and tests pass on Node 24 is read from the pipeline
// on the pull request; this test pins what the pipeline runs and that the earlier tests are untouched.
const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'src/lib/core/layout/layout.test.ts': '7a3c5e16af97b69bc0873850375ec409b82b098a',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js': 'c1790283f0c854c5d5e35cc0bd65b2fb08b9e1e5',
  'tests/acceptance/AC1-workflow-triggers.test.js': 'caea6f4f985108aa2633f902215d6304d841e23a',
  'tests/acceptance/AC2-install-build-test.test.js': 'acd49c6654fcfa81290fea1968f92f2e2f320c8d',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh': 'ca42bdbe0b0ad8894426c53213e6b038148590f7',
  'tests/acceptance/AC4-minimal-app.test.js': '77b68750d000c9ace416ab0054962988d29ee23a',
  'tests/acceptance/AC5-required-check-on-main.sh': '62dd43fbd50d75f2fe2c081e65b6bd83cfed9dfc',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js': '9422bc8111b9dbc40490123dcfe252b8de8202c3',
  'tests/acceptance/card-36/AC2-header.test.js': '96b21174c2e721b3be239f9c90037b3ae17a7251',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js': 'ba4e8590e0476e4ee1b5c5692c4a057d8e04f252',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js': 'd8245cdfd55ecc6a45352efa873857e76126f806',
  'tests/acceptance/card-36/AC5-tab-titles.test.js': '3b2a479b08a07f49891d8b7227c2774c0c3dd706',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js': 'b8eb800e1c0b305425c03f90973bf96d08a87bec',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js': '0db255fc71846749e9ac00b1354dfff2b8cad459',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js': '040131057e8592eee155330ade46fb6ef8834364',
  'tests/acceptance/card-36/browser.js': '003e6edc141d6caf74d43b3efbb70a6c5f1a5cf4',
  'tests/acceptance/kit-build.js': '84306ffece2dfe4769978cdca05df3f44ee100cd',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

describe('AC8 the app builds and type-checks; the existing tests are unchanged and pass, and the new tests pass, in the pipeline on Node 24', () => {
  it('AC8.1 the existing tests and their helpers are unchanged', () => {
    const changed = Object.entries(EXISTING)
      .filter(([file, id]) => !existsSync(resolve(root, file)) || blobId(readFileSync(resolve(root, file))) !== id)
      .map(([file]) => file);
    expect(changed).toEqual([]);
  });

  it('AC8.2 the pipeline runs on Node 24 and builds, type-checks and tests the app', () => {
    expect(readFileSync(resolve(root, '.nvmrc'), 'utf8').trim()).toMatch(/^24(\.|$)/);
    const runs = allSteps(readWorkflow())
      .map((s) => s.run)
      .filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) {
      expect(runs, cmd).toContain(cmd);
    }
  });
});
