import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// The existing tests as they were before this card (git blob ids at card #35's db38e46), apart from card #35's
// title-page test, which the person retired on this card (tests/acceptance/AC2-root-shows-app-name.test.js).
// The build itself is run by AC1-AC6 and by the earlier cards' tests; type-checking is the pipeline's step.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js',
  'tests/acceptance/AC1-workflow-triggers.test.js',
  'tests/acceptance/AC2-install-build-test.test.js',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh',
  'tests/acceptance/AC4-minimal-app.test.js',
  'tests/acceptance/AC5-required-check-on-main.sh',
];

describe('AC8 the app builds and type-checks in the pipeline on Node 24; the existing tests are unchanged', () => {
  it('AC8.1 the existing tests, apart from card #35 title-page test, are unchanged', () => {
    const changed = changedAgainstPins(EXISTING);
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
