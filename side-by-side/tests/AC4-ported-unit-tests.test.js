import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { root, readReport, angularDir } from './helpers.js';

// MIGRATION_VALIDATION.md G: the 24 Angular unit tests, by spec file.
const SPECS = {
  'security-data.service.spec.ts': 7,
  'finding-query.service.spec.ts': 7,
  'csv-export.service.spec.ts': 3,
  'pipes.spec.ts': 3,
  'stat-card.component.spec.ts': 2,
  'app.component.spec.ts': 2,
};
const MAP = resolve(root, 'side-by-side/ported-tests.json');
const readMap = () => {
  if (!existsSync(MAP)) throw new Error(`No map at ${MAP}`);
  return JSON.parse(readFileSync(MAP, 'utf8'));
};
const findFile = (dir, name) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      const f = findFile(p, name);
      if (f) return f;
    } else if (e.name === name) return p;
  }
  return null;
};
const key = (e) => `${e.svelteFile} :: ${e.svelteTest}`;

describe('AC4 each of the 24 Angular unit tests has a named Svelte counterpart, listed one to one, and all pass in the pipeline', () => {
  it('AC4.1 the map lists 24 Angular tests, by spec as in G', () => {
    const map = readMap();
    expect(map.length).toBe(24);
    const counts = {};
    for (const e of map) counts[e.spec] = (counts[e.spec] ?? 0) + 1;
    expect(counts).toEqual(SPECS);
    expect(new Set(map.map((e) => `${e.spec} :: ${e.angularTest}`)).size, 'Angular tests listed once each').toBe(24);
    expect(new Set(map.map(key)).size, 'Svelte counterparts one to one').toBe(24);
  });

  it('AC4.2 every Angular test named is in its spec file, and the spec has no other test', () => {
    const map = readMap();
    for (const spec of Object.keys(SPECS)) {
      const file = findFile(resolve(angularDir(), 'src'), spec);
      expect(file, spec).not.toBeNull();
      const names = [...readFileSync(file, 'utf8').matchAll(/\bit\(\s*(['"`])(.*?)\1/g)].map((m) => m[2]);
      expect(names.length, `${spec} test count`).toBe(SPECS[spec]);
      expect(map.filter((e) => e.spec === spec).map((e) => e.angularTest).sort()).toEqual([...names].sort());
    }
  });

  it('AC4.3 every Svelte counterpart exists, by name, in a test file the main pipeline job runs', () => {
    for (const e of readMap()) {
      const file = resolve(root, e.svelteFile);
      expect(existsSync(file), e.svelteFile).toBe(true);
      expect(e.svelteFile, 'outside side-by-side/, so "npm test" runs it').toMatch(/^(src|tests)\//);
      expect(readFileSync(file, 'utf8').includes(e.svelteTest), `${e.svelteFile} names "${e.svelteTest}"`).toBe(true);
    }
  });

  it('AC4.4 the report lists the 24 counterparts one to one, all passed', () => {
    const ported = readReport().ported ?? [];
    expect(ported.map(key).sort()).toEqual(readMap().map(key).sort());
    expect(ported.filter((p) => p.status !== 'passed').map(key)).toEqual([]);
  });
});
