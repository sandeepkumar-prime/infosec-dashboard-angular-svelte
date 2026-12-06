import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { root, readReport, reportDir, angularDir, ANGULAR_COMMIT, SCENARIO_IDS, scenarioIdsInDoc } from './helpers.js';

describe('AC1 one command builds or takes both apps, runs A1-F6 on both from fresh page loads at 1440 px, and writes a report', () => {
  it('AC1.1 "npm run side-by-side" is the command', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    expect(pkg.scripts['side-by-side']).toMatch(/\bnode side-by-side\/run\.mjs\b/);
  });

  it('AC1.2 the scenario list is the reference document\'s, A1 to F6 (71)', () => {
    const doc = readFileSync(resolve(angularDir(), 'docs/MIGRATION_VALIDATION.md'), 'utf8');
    expect(scenarioIdsInDoc(doc)).toEqual(SCENARIO_IDS);
    expect(SCENARIO_IDS.length).toBe(71);
  });

  it('AC1.3 the report names both apps: Angular at 9b6a76d on Node 18, this commit of the Svelte app on Node 24', () => {
    const r = readReport();
    expect(r.angular?.commit).toBe(ANGULAR_COMMIT);
    expect(String(r.angular?.node)).toMatch(/^v?18\./);
    expect(String(r.svelte?.node)).toMatch(/^v?24\./);
    const head = process.env.GITHUB_SHA ?? execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    expect(r.svelte?.commit, 'the report is for the commit under test').toBe(head);
  });

  it('AC1.4 headless Chrome at 1440 px', () => {
    const r = readReport();
    expect(r.browser?.headless).toBe(true);
    expect(r.viewport?.width).toBe(1440);
  });

  it('AC1.5 every scenario A1-F6 is in the report, in order, each from a fresh page load, with pass or the difference', () => {
    const r = readReport();
    expect((r.scenarios ?? []).map((s) => s.id)).toEqual(SCENARIO_IDS);
    for (const s of r.scenarios) {
      expect(typeof s.pass, s.id).toBe('boolean');
      if (!s.pass) expect(String(s.difference ?? ''), `${s.id} names its difference`).not.toBe('');
      if (s.id !== 'A1') expect(s.freshLoad, `${s.id} starts from a fresh page load`).toBe(true);
      for (const app of ['angular', 'svelte']) expect(s.readings?.[app], `${s.id} ${app} reading`).toBeTypeOf('object');
    }
  });

  it('AC1.6 the readable report lists each scenario by number with pass or the difference', () => {
    const file = resolve(reportDir(), 'report.md');
    expect(existsSync(file), file).toBe(true);
    const md = readFileSync(file, 'utf8');
    const r = readReport();
    for (const s of r.scenarios) {
      const line = md.split('\n').find((l) => new RegExp(`^\\|\\s*${s.id}\\s*\\|`).test(l));
      expect(line, `a report row for ${s.id}`).toBeDefined();
      expect(line).toMatch(s.pass ? /\bpass\b/i : /\bdiffer/i);
    }
  });
});
