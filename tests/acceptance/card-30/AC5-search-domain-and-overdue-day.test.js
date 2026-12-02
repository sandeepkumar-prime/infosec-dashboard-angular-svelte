import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { SECURITY_FINDINGS } from '../../../src/lib/core/data/mock-security-data.ts';

// Added in Build after Verify (Tess) found two gaps in AC5's tests: a search that skipped the domain field
// and an overdue filter that counted the due day itself both passed AC5.1-AC5.10. Angular's
// FindingQueryService searches id, title, asset, owner and domain, and a finding is overdue only when its
// due date is before the reference day (2026-11-18 in the default config).
const QUERY = resolve(root, 'src/lib/core/services/finding-query.ts');

async function query() {
  expect(existsSync(QUERY), 'src/lib/core/services/finding-query.ts').toBe(true);
  return import(QUERY);
}

const all = SECURITY_FINDINGS;
const ids = (list) => list.map((f) => f.id);

describe('AC5 search covers the domain field, and the overdue filter leaves out a finding due on the reference day', () => {
  it('AC5.11 a search that only the domain matches finds those findings', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    // "Endpoint Security" is in no id, title, asset or owner: only the domain field can match it.
    expect(ids(filterFindings(all, { ...DEFAULT_FILTER, search: 'endpoint security' }))).toEqual(['F-1010', 'F-1013', 'F-1019', 'F-1024', 'F-1028']);
  });

  it('AC5.12 overdue only leaves out F-1017, due on 18 Nov 2026, and takes it in when due a day earlier', async () => {
    const { filterFindings, DEFAULT_FILTER } = await query();
    const overdue = { ...DEFAULT_FILTER, overdueOnly: true };
    expect(ids(filterFindings(all, overdue))).toEqual(['F-1001', 'F-1006', 'F-1013', 'F-1020']);
    const f1017 = all.find((f) => f.id === 'F-1017');
    expect(f1017.dueDate).toBe('2026-11-18');
    expect(ids(filterFindings([{ ...f1017, dueDate: '2026-11-17' }], overdue))).toEqual(['F-1017']);
    expect(ids(filterFindings([{ ...f1017, dueDate: '2026-11-19' }], overdue))).toEqual([]);
  });
});
