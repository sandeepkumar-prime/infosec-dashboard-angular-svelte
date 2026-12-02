import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { SECURITY_FINDINGS } from '../../../src/lib/core/data/mock-security-data.ts';

// The Angular app's core/services/finding-query.service.spec.ts (7 tests), ported with the same expected
// values. The service becomes pure functions in src/lib/core/services/finding-query.ts (the card's design):
// filter -> filterFindings, sort -> sortFindings, apply -> applyQuery, nextSort and the two defaults keep
// their names. The overdue rule takes the app config, as Angular's injected SecurityDataService does; the
// default config holds the fixed reference date 2026-11-18T09:00Z.
const QUERY = resolve(root, 'src/lib/core/services/finding-query.ts');

async function query() {
  expect(existsSync(QUERY), 'src/lib/core/services/finding-query.ts').toBe(true);
  return import(QUERY);
}

const all = SECURITY_FINDINGS;
const ids = (list) => list.map((f) => f.id);

describe('AC5 the seven Angular finding-query specs have Svelte counterparts with the same expected values', () => {
  it('AC5.1 returns everything with the default filter', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    expect(filterFindings(all, DEFAULT_FILTER).length).toBe(30);
  });

  it('AC5.2 searches case-insensitively across id, title, asset, owner and domain', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    expect(ids(filterFindings(all, { ...DEFAULT_FILTER, search: 'SQL' }))).toEqual(['F-1005']);
    expect(filterFindings(all, { ...DEFAULT_FILTER, search: 'priya' }).length).toBe(6);
    expect(ids(filterFindings(all, { ...DEFAULT_FILTER, search: 'web-app' }))).toEqual(['F-1001', 'F-1011', 'F-1016', 'F-1029']);
    expect(filterFindings(all, { ...DEFAULT_FILTER, search: '  f-1010 ' }).length).toBe(1);
  });

  it('AC5.3 filters by severity and status', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    expect(filterFindings(all, { ...DEFAULT_FILTER, severity: 'Critical' }).length).toBe(5);
    expect(filterFindings(all, { ...DEFAULT_FILTER, status: 'Open' }).length).toBe(15);
    expect(ids(filterFindings(all, { ...DEFAULT_FILTER, severity: 'Critical', status: 'Open' }))).toEqual(['F-1001', 'F-1003']);
  });

  it('AC5.4 filters overdue only', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    expect(ids(filterFindings(all, { ...DEFAULT_FILTER, overdueOnly: true, severity: 'High' }))).toEqual(['F-1006', 'F-1013']);
  });

  it('AC5.5 default sort is severity descending with id tie-break', async () => {
    const { sortFindings, DEFAULT_SORT } = await query();
    const sorted = sortFindings(all, DEFAULT_SORT);
    expect(sorted[0].id).toBe('F-1001');
    expect(sorted[sorted.length - 1].id).toBe('F-1030');
    expect(sorted[0].severity).toBe('Critical');
  });

  it('AC5.6 sorts by CVSS descending', async () => {
    const { sortFindings } = await query();
    const sorted = sortFindings(all, { column: 'cvssScore', direction: 'desc' });
    expect(ids(sorted.slice(0, 3))).toEqual(['F-1001', 'F-1005', 'F-1002']);
  });

  it('AC5.7 toggles direction on the same column and resets to asc on a new column', async () => {
    const { nextSort } = await query();
    expect(nextSort({ column: 'title', direction: 'asc' }, 'title').direction).toBe('desc');
    expect(nextSort({ column: 'title', direction: 'desc' }, 'dueDate')).toEqual({ column: 'dueDate', direction: 'asc' });
  });

  it('AC5.8 applyQuery filters then sorts, and sorting returns a new array, leaving the input as it was', async () => {
    const { applyQuery, sortFindings, DEFAULT_FILTER } = await query();
    const before = ids(all);
    const sorted = sortFindings(all, { column: 'id', direction: 'desc' });
    expect(sorted).not.toBe(all);
    expect(ids(all)).toEqual(before);
    expect(ids(applyQuery(all, { ...DEFAULT_FILTER, severity: 'Critical' }, { column: 'cvssScore', direction: 'asc' }))).toEqual(
      ids([...all].filter((f) => f.severity === 'Critical').sort((a, b) => a.cvssScore - b.cvssScore || a.id.localeCompare(b.id))),
    );
  });

  it('AC5.10 ties are broken by id ascending whatever order the findings come in', async () => {
    const { sortFindings, DEFAULT_SORT } = await query();
    // The mock data is in id order, so a stable sort alone would pass the specs above; reversed input shows the tie-break.
    const reversed = [...all].reverse();
    for (const sort of [DEFAULT_SORT, { column: 'severity', direction: 'asc' }, { column: 'status', direction: 'desc' }]) {
      expect(ids(sortFindings(reversed, sort)), `${sort.column} ${sort.direction}`).toEqual(ids(sortFindings(all, sort)));
    }
    const critical = ids(sortFindings(reversed, DEFAULT_SORT)).slice(0, 5);
    expect(critical).toEqual(['F-1001', 'F-1002', 'F-1003', 'F-1004', 'F-1005']);
  });
});
