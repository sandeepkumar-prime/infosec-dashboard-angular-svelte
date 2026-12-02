import { describe, it, expect, beforeEach } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// The Angular app's core/services/security-data.service.spec.ts (7 tests), ported with the same expected
// values. Where the store lands and its shape are the card's design (docs/cards/#27.md, "Design"):
// a class with the findings, getters for the summary and the severity distribution, and the same methods.
const STORE = resolve(root, 'src/lib/core/services/security-data.svelte.ts');
const MOCK_DATA = resolve(root, 'src/lib/core/data/mock-security-data.ts');
// SHA-256 of the Angular repository's src/app/core/data/mock-security-data.ts at 9b6a76d.
const ANGULAR_MOCK_DATA_SHA256 = 'c075b2ab2c665c3e76044b48275286877213acc1921b8c991c05a0dee9acb865';

describe('AC7 the Angular data store unit tests have Svelte counterparts with the same expected values', () => {
  let store;

  beforeEach(async () => {
    expect(existsSync(STORE), 'src/lib/core/services/security-data.svelte.ts').toBe(true);
    const { SecurityDataStore } = await import(STORE);
    store = new SecurityDataStore();
  });

  it('AC7.1 loads 30 findings from mock data', () => {
    expect(store.findings.length).toBe(30);
  });

  it('AC7.2 computes dashboard KPIs from mock data', () => {
    const s = store.summary;
    expect(s.totalAssets).toBe(3427);
    expect(s.monitoredAssets).toBe(3309);
    expect(s.openBySeverity).toEqual({ Critical: 4, High: 6, Medium: 7, Low: 4 });
    expect(s.openFindings).toBe(21);
    expect(s.openIncidents).toBe(5);
    expect(s.resolvedIssues).toBe(6);
    expect(s.overdueFindings).toBe(4);
    expect(s.postureScore).toBe(75);
  });

  it('AC7.3 computes severity distribution of open findings', () => {
    const dist = store.severityDistribution;
    expect(dist.map((d) => d.count)).toEqual([4, 6, 7, 4]);
    expect(dist[2].percent).toBeCloseTo(7 / 21, 5);
  });

  it('AC7.4 flags overdue findings relative to the reference date', () => {
    const overdue = store.findings.filter((f) => store.isOverdue(f)).map((f) => f.id);
    expect(overdue).toEqual(['F-1001', 'F-1006', 'F-1013', 'F-1020']);
  });

  it('AC7.5 updates finding status, appends history and refreshes KPIs', () => {
    const updated = store.updateFindingStatus('F-1001', 'Resolved', 'Patched Struts to latest');
    expect(updated.status).toBe('Resolved');
    expect(updated.history.length).toBe(2);
    expect(updated.history[1].comment).toBe('Patched Struts to latest');

    const s = store.summary;
    expect(s.openBySeverity.Critical).toBe(3);
    expect(s.resolvedIssues).toBe(7);
    expect(s.overdueFindings).toBe(3);
  });

  it('AC7.6 returns undefined when updating an unknown finding', () => {
    expect(store.updateFindingStatus('F-9999', 'Resolved', 'nothing here')).toBeUndefined();
  });

  it('AC7.7 returns the 6 most recent alerts and acknowledges one', () => {
    expect(store.recentAlerts(6).map((a) => a.id)).toEqual(['ALT-9921', 'ALT-9919', 'ALT-9914', 'ALT-9908', 'ALT-9902', 'ALT-9897']);

    store.acknowledgeAlert('ALT-9921');
    expect(store.recentAlerts(1)[0].acknowledged).toBe(true);
  });
});

describe('AC7 the expected values come from the same data: the mock data is copied unchanged', () => {
  it('AC7.13 src/lib/core/data/mock-security-data.ts is byte for byte the Angular file at 9b6a76d', () => {
    expect(existsSync(MOCK_DATA), 'src/lib/core/data/mock-security-data.ts').toBe(true);
    expect(createHash('sha256').update(readFileSync(MOCK_DATA)).digest('hex')).toBe(ANGULAR_MOCK_DATA_SHA256);
  });
});
