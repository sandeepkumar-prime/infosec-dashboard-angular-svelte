import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import { root, ANGULAR_COMMIT, PIXEL_LIMIT } from './helpers.js';

const WORKFLOW = resolve(root, '.github/workflows/side-by-side.yml');
const readWf = () => {
  if (!existsSync(WORKFLOW)) throw new Error(`No workflow at ${WORKFLOW}`);
  return parse(readFileSync(WORKFLOW, 'utf8'));
};
const steps = (wf) => Object.values(wf.jobs ?? {}).flatMap((j) => j.steps ?? []);
const runs = (wf) => steps(wf).map((s) => s.run).filter(Boolean);

// The run's judge: `node side-by-side/run.mjs --judge <file>` reads recorded results and exits 1 on any difference.
function judge(scenarios) {
  const dir = mkdtempSync(join(tmpdir(), 'sbs-judge-'));
  const file = join(dir, 'results.json');
  writeFileSync(file, JSON.stringify({ scenarios }));
  return spawnSync(process.execPath, [resolve(root, 'side-by-side/run.mjs'), '--judge', file], { encoding: 'utf8' }).status;
}
const reading = (title) => ({ address: '/dashboard', title, text: ['SecureScope 360'], extra: {}, timing: { toastGoneMs: Math.random() } });
const scenario = (over = {}) => ({
  id: 'A2',
  readings: { angular: reading('Security Dashboard | SecureScope 360'), svelte: reading('Security Dashboard | SecureScope 360') },
  checks: [{ name: 'address', ok: true }],
  screenshots: [{ state: 'dashboard', ratio: 0 }],
  ...over,
});

describe('AC6 the pipeline runs the side-by-side on every pull request and on main, and fails on any difference or over AC3\'s limit', () => {
  it('AC6.1 a workflow runs on every pull request (no filters) and every push to main', () => {
    const on = readWf().on;
    expect(on).toHaveProperty('pull_request');
    for (const f of ['branches', 'branches-ignore', 'paths', 'paths-ignore']) expect(on.pull_request?.[f], f).toBeUndefined();
    expect(on.push?.branches).toContain('main');
    expect(on.push?.paths).toBeUndefined();
    expect(on.push?.['paths-ignore']).toBeUndefined();
  });

  it('AC6.2 it checks out the Angular reference at 9b6a76d and builds it on Node 18', () => {
    const s = steps(readWf());
    const co = s.find((x) => String(x.uses ?? '').startsWith('actions/checkout') && x.with?.repository === 'sandeepkumar-prime/infosec-dashboard-angular');
    expect(co, 'checkout of the Angular repository').toBeDefined();
    expect(co.with.ref).toBe(ANGULAR_COMMIT);
    const setups = s.filter((x) => String(x.uses ?? '').startsWith('actions/setup-node'));
    const versions = setups.map((x) => x.with?.['node-version'] ?? x.with?.['node-version-file']);
    expect(versions.some((v) => String(v) === '18' || /angular.*\.nvmrc$/.test(String(v))), 'Node 18 for the Angular build').toBe(true);
    expect(s.some((x) => /\bnpm run build:prod\b/.test(String(x.run ?? ''))), 'Angular build:prod').toBe(true);
  });

  it('AC6.3 it builds the Svelte app on Node 24, runs "npm run side-by-side" and then these acceptance tests', () => {
    const wf = readWf();
    const r = runs(wf);
    expect(steps(wf).some((x) => x.with?.['node-version-file'] === '.nvmrc')).toBe(true);
    expect(readFileSync(resolve(root, '.nvmrc'), 'utf8').trim()).toMatch(/^24(\.|$)/);
    const at = (re) => r.findIndex((x) => re.test(x));
    expect(at(/\bnpm run build\b(?!:)/)).toBeGreaterThanOrEqual(0);
    expect(at(/\bnpm run side-by-side\b/)).toBeGreaterThan(at(/\bnpm run build\b(?!:)/));
    expect(at(/vitest run --config side-by-side\/vitest\.config\.js/)).toBeGreaterThan(at(/\bnpm run side-by-side\b/));
  });

  it('AC6.4 no step hides a failure', () => {
    const wf = readWf();
    for (const job of Object.values(wf.jobs)) {
      expect(job['continue-on-error']).not.toBe(true);
      for (const s of job.steps ?? []) {
        expect(s['continue-on-error']).not.toBe(true);
        if (typeof s.run === 'string') expect(s.run).not.toMatch(/\|\|\s*(true|:|exit 0)/);
      }
    }
  });

  it('AC6.5 the run passes when both apps read the same (timing aside), within the limit', () => {
    expect(judge([scenario()])).toBe(0);
  });

  it('AC6.6 the run fails when one reading differs between the apps', () => {
    const s = scenario();
    s.readings.svelte.title = 'Dashboard | SecureScope 360';
    expect(judge([s])).toBe(1);
  });

  it('AC6.7 the run fails when an expected result does not hold', () => {
    expect(judge([scenario({ checks: [{ name: 'address', ok: false }] })])).toBe(1);
  });

  it('AC6.8 the run fails when a screenshot pair differs in more than 0.5% of its pixels', () => {
    expect(judge([scenario({ screenshots: [{ state: 'dashboard', ratio: PIXEL_LIMIT + 0.0001 }] })])).toBe(1);
    expect(judge([scenario({ screenshots: [{ state: 'dashboard', ratio: PIXEL_LIMIT }] })])).toBe(0);
  });
});
