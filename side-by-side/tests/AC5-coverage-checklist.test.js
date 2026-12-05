import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, angularDir } from './helpers.js';

const COVERAGE = resolve(root, 'docs/cards/#34/coverage.md');
const cells = (line) => line.split('|').slice(1, -1).map((c) => c.trim());

// Body rows of every table in a Markdown file: the rows after each "|---" separator.
export function tableRows(md) {
  const rows = [];
  let inBody = false;
  for (const line of md.split('\n')) {
    if (!line.startsWith('|')) inBody = false;
    else if (/^\|\s*-{3}/.test(line)) inBody = true;
    else if (inBody) rows.push(cells(line));
  }
  return rows;
}

describe('AC5 every row of ANGULAR_FEATURE_COVERAGE.md is in docs/cards/#34/coverage.md with the Svelte file that provides it, or why it does not apply', () => {
  it('AC5.1 every reference row is listed once, with a Svelte file that exists or a reason', () => {
    const reference = tableRows(readFileSync(resolve(angularDir(), 'docs/ANGULAR_FEATURE_COVERAGE.md'), 'utf8')).map((c) => c[0]);
    expect(reference.length).toBeGreaterThan(50);
    expect(existsSync(COVERAGE), COVERAGE).toBe(true);
    const listed = tableRows(readFileSync(COVERAGE, 'utf8'));
    const problems = [];
    for (const construct of reference) {
      const hits = listed.filter((c) => c[0] === construct);
      if (hits.length !== 1) {
        problems.push(`${construct}: listed ${hits.length} times`);
        continue;
      }
      const where = hits[0][1] ?? '';
      if (/^does not apply:\s*\S/i.test(where)) continue;
      const files = [...where.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
      if (files.length === 0) problems.push(`${construct}: no Svelte file and no reason`);
      for (const f of files) if (!existsSync(resolve(root, f))) problems.push(`${construct}: ${f} does not exist`);
    }
    expect(problems).toEqual([]);
  });
});
