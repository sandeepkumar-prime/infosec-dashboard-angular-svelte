import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { readWorkflow, allSteps, root } from './workflow.js';

const runIndex = (steps, pattern) => steps.findIndex((s) => typeof s.run === 'string' && pattern.test(s.run));

describe('AC2 the workflow installs with npm ci on Node 24, builds the app and runs its tests', () => {
  it('AC2.1 it sets up Node 24', () => {
    const setup = allSteps(readWorkflow()).find((s) => String(s.uses ?? '').startsWith('actions/setup-node'));
    expect(setup, 'an actions/setup-node step').toBeDefined();
    const w = setup.with ?? {};
    const version = w['node-version-file']
      ? readFileSync(resolve(root, w['node-version-file']), 'utf8').trim()
      : String(w['node-version'] ?? '');
    expect(version).toMatch(/^v?24(\.|$)/);
  });

  it('AC2.2 it runs npm ci, then the build, then the tests, in that order', () => {
    const steps = allSteps(readWorkflow());
    const ci = runIndex(steps, /\bnpm ci\b/);
    const build = runIndex(steps, /\bnpm run build\b/);
    const test = runIndex(steps, /\bnpm (run )?test\b/);
    expect(ci, 'npm ci step').toBeGreaterThanOrEqual(0);
    expect(build, 'npm run build step').toBeGreaterThan(ci);
    expect(test, 'npm test step').toBeGreaterThan(build);
  });

  it('AC2.3 the build and test scripts are the app build and the test runner', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    expect(pkg.scripts.build).toMatch(/\bvite build\b/);
    expect(pkg.scripts.test).toMatch(/\bvitest run\b/);
  });

  it('AC2.4 no step hides a failure (no continue-on-error, no "|| true")', () => {
    const wf = readWorkflow();
    for (const job of Object.values(wf.jobs)) {
      expect(job['continue-on-error']).not.toBe(true);
      for (const s of job.steps ?? []) {
        expect(s['continue-on-error']).not.toBe(true);
        if (typeof s.run === 'string') expect(s.run).not.toMatch(/\|\|\s*(true|:|exit 0)/);
      }
    }
  });
});
