import { describe, it, expect } from 'vitest';
import { readReport, SCENARIO_IDS } from './helpers.js';
import { failedChecks, canon } from './expected.js';

// What is compared between the apps: everything recorded except timing (C5's toast time varies run to run).
const compared = ({ timing, ...rest }) => canon(rest);

describe('AC2 every scenario A1-F6 passes on the Svelte app: expected result holds, and it matches the Angular app', () => {
  const r = readReport();
  const byId = new Map((r.scenarios ?? []).map((s) => [s.id, s]));

  it.each(SCENARIO_IDS)('AC2 %s: the expected result holds on the Svelte app', (id) => {
    expect(failedChecks(id, byId.get(id)?.readings?.svelte)).toEqual([]);
  });

  it.each(SCENARIO_IDS)('AC2 %s: address, title, visible text, readings and file match the Angular app', (id) => {
    const s = byId.get(id);
    expect(s, id).toBeDefined();
    const { angular, svelte } = s.readings;
    if (id !== 'A1') for (const k of ['address', 'title', 'text']) expect(svelte, `${id} records ${k}`).toHaveProperty(k);
    if (id.startsWith('F')) expect(svelte, `${id} records the downloaded file`).toHaveProperty('file');
    expect(compared(svelte)).toBe(compared(angular));
  });

  it('AC2 the report says every scenario passed', () => {
    expect((r.scenarios ?? []).filter((s) => !s.pass).map((s) => `${s.id}: ${s.difference}`)).toEqual([]);
    expect(r.scenarios?.length).toBe(71);
  });
});
