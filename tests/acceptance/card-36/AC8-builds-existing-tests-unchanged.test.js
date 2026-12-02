import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';

// The existing tests as they were before this card (git blob ids at card #35's db38e46), apart from card #35's
// title-page test, which the person retired on this card (tests/acceptance/AC2-root-shows-app-name.test.js).
// The build itself is run by AC1-AC6 and by the earlier cards' tests; type-checking is the pipeline's step.
const EXISTING = {
  'src/lib/core/config/app-config.test.ts': 'def43674cd22db10fc9b738963c6789ba2a795a9',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js': 'c1790283f0c854c5d5e35cc0bd65b2fb08b9e1e5',
  'tests/acceptance/AC1-workflow-triggers.test.js': 'caea6f4f985108aa2633f902215d6304d841e23a',
  'tests/acceptance/AC2-install-build-test.test.js': 'acd49c6654fcfa81290fea1968f92f2e2f320c8d',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh': 'ca42bdbe0b0ad8894426c53213e6b038148590f7',
  'tests/acceptance/AC4-minimal-app.test.js': '77b68750d000c9ace416ab0054962988d29ee23a',
  'tests/acceptance/AC5-required-check-on-main.sh': '62dd43fbd50d75f2fe2c081e65b6bd83cfed9dfc',
  'tests/acceptance/kit-build.js': 'eb8816edca154bcd049212deee1b190278294727',
  'tests/acceptance/workflow.js': '3912861cc8691985912a6d4697143dae1740da3f',
};

const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

describe('AC8 the app builds and type-checks in the pipeline on Node 24; the existing tests are unchanged', () => {
  it('AC8.1 the existing tests, apart from card #35 title-page test, are unchanged', () => {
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
