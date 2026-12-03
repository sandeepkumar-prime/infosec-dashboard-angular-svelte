import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { SECURITY_FINDINGS } from '../../../src/lib/core/data/mock-security-data.ts';

// Scenario F6: the Angular app's core/services/csv-export.service.spec.ts (3 tests), ported with the same
// expected values. The service becomes pure functions in src/lib/core/services/csv-export.ts (the card's
// design): toCsv, escape and buildFileName keep their names.
const CSV = resolve(root, 'src/lib/core/services/csv-export.ts');

async function csv() {
  expect(existsSync(CSV), 'src/lib/core/services/csv-export.ts').toBe(true);
  return import(CSV);
}

describe('AC5 the three Angular CSV export unit tests have Svelte counterparts that pass', () => {
  it('AC5.1 writes a header row plus one row per finding', async () => {
    const { toCsv } = await csv();
    const lines = toCsv(SECURITY_FINDINGS.slice(0, 3)).split('\r\n');
    expect(lines.length).toBe(4);
    expect(lines[0]).toBe('ID,Title,Severity,Status,Domain,Asset,Owner,CVSS,Discovered On,Due Date');
    expect(lines[1]).toBe(
      'F-1001,Remote code execution in Apache Struts,Critical,Open,Application Security,web-app-07,Priya Sharma,9.8,2026-10-28,2026-11-11',
    );
  });

  it('AC5.2 escapes commas and quotes', async () => {
    const { escape } = await csv();
    expect(escape('a,b')).toBe('"a,b"');
    expect(escape('say "hi"')).toBe('"say ""hi"""');
    expect(escape('plain')).toBe('plain');
  });

  it('AC5.3 builds a dated file name', async () => {
    const { buildFileName } = await csv();
    expect(buildFileName(new Date('2026-11-18T09:00:00Z'))).toBe('security-findings-2026-11-18.csv');
  });
});
