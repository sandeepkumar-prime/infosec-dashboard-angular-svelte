import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readWorkflow, allSteps } from '../workflow.js';

// That the build, type check and every test pass on Node 24, and that the pin checks each take under 1 second,
// is read from the pipeline's run on the pull request (card file, Build). This test pins what the pipeline runs.
describe('AC6 the app builds and type-checks; the existing and new tests pass, in the pipeline on Node 24', () => {
  it('AC6.1 the pipeline runs on Node 24 and installs, builds, type-checks and runs every test', () => {
    const steps = allSteps(readWorkflow());
    const runs = steps.map((s) => s.run).filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) {
      expect(runs, cmd).toContain(cmd);
    }
    const node = steps
      .filter((s) => String(s.uses ?? '').startsWith('actions/setup-node'))
      .map((s) => s.with?.['node-version'] ?? (s.with?.['node-version-file'] && readFileSync(resolve(root, s.with['node-version-file']), 'utf8')))
      .map((v) => String(v).trim());
    expect(node, 'actions/setup-node on Node 24').toContain('24');
  });

  it('AC6.2 the new tests are there, one or more per criterion AC1-AC6', () => {
    const files = readdirSync(resolve(root, 'tests/acceptance/card-52')).filter((f) => f.endsWith('.test.js'));
    for (const n of [1, 2, 3, 4, 5, 6]) {
      expect(files.some((f) => f.startsWith(`AC${n}-`)), `a test file starting AC${n}-`).toBe(true);
    }
  });
});
