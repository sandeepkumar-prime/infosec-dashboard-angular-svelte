import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';
import { changedAgainstPins } from '../pins.js';

// The existing tests and their helpers as they were before this card (git blob ids on main at a067531,
// after card #36's merge). That the build, type-check and tests pass on Node 24 is read from the pipeline
// on the pull request; this test pins what the pipeline runs and that the earlier tests are untouched.
// Since card #52 the ids are in tests/acceptance/pins.json (npm run pins:refresh), and the shared helpers are
// checked by what they export (card #52's AC5), so a helper fix changes no test file.
const EXISTING = [
  'src/lib/core/config/app-config.test.ts',
  'src/lib/core/layout/layout.test.ts',
  'tests/acceptance/AC1-sveltekit-static-spa.test.js',
  'tests/acceptance/AC1-workflow-triggers.test.js',
  'tests/acceptance/AC2-install-build-test.test.js',
  'tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh',
  'tests/acceptance/AC4-minimal-app.test.js',
  'tests/acceptance/AC5-required-check-on-main.sh',
  'tests/acceptance/card-36/AC1-root-and-unknown-paths-go-to-dashboard.test.js',
  'tests/acceptance/card-36/AC2-header.test.js',
  'tests/acceptance/card-36/AC3-sidebar-links-and-highlight.test.js',
  'tests/acceptance/card-36/AC4-sidebar-collapse.test.js',
  'tests/acceptance/card-36/AC5-tab-titles.test.js',
  'tests/acceptance/card-36/AC6-navigation-without-reload.test.js',
  'tests/acceptance/card-36/AC7-ported-angular-shell-tests.test.js',
  'tests/acceptance/card-36/AC8-builds-existing-tests-unchanged.test.js',
];

describe('AC8 the app builds and type-checks; the existing tests are unchanged and pass, and the new tests pass, in the pipeline on Node 24', () => {
  it('AC8.1 the existing tests and their helpers are unchanged', () => {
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
