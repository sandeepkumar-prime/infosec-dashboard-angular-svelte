import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openReports, readHeaders, readIds, HEADERS } from './reports.js';

// Scenario D1. /reports shows Angular's page header, "Showing 30 of 30 findings", and the findings in the
// default order: Severity descending, ties by ID ascending (first F-1001, last F-1030). Only the Severity
// header is marked: ▼ and aria-sort "descending"; the others show ↕ and aria-sort "none".
describe('AC1 /reports shows its heading, "Showing 30 of 30 findings" and the default order Severity ▼ with ties by ID', () => {
  let app;
  let setupError;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => closeApp(app));

  it('AC1.1 the heading reads "Security Reports" with the subtitle "Detailed register of security findings across all domains"', async () => {
    await openReports(app, setupError);
    const header = await app.page.eval(`(() => ({
      title: document.querySelector('h1.page-title')?.textContent.trim() ?? null,
      subtitle: document.querySelector('.page-subtitle')?.textContent.trim() ?? null })) ()`);
    expect(header).toEqual({ title: 'Security Reports', subtitle: 'Detailed register of security findings across all domains' });
  }, 60000);

  it('AC1.2 the count reads "Showing 30 of 30 findings" and the table has 30 rows', async () => {
    await openReports(app, setupError);
    const count = await app.page.eval(`document.querySelector('.result-count')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
    expect(count).toBe('Showing 30 of 30 findings');
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);

  it('AC1.3 the first row is F-1001 and the last F-1030, every Critical before every High, Medium and Low, ties by ID', async () => {
    await openReports(app, setupError);
    const { SECURITY_FINDINGS } = await import('../../../src/lib/core/data/mock-security-data.ts');
    const rank = { Critical: 4, High: 3, Medium: 2, Low: 1 };
    const expected = [...SECURITY_FINDINGS]
      .sort((a, b) => rank[b.severity] - rank[a.severity] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((f) => f.id);
    const ids = await readIds(app.page);
    expect(ids?.[0]).toBe('F-1001');
    expect(ids?.[29]).toBe('F-1030');
    expect(ids).toEqual(expected);
  }, 60000);

  it('AC1.4 the headers are ID, Finding, Severity, Status, Domain, CVSS, Discovered, Due Date; Severity shows ▼, the others ↕', async () => {
    await openReports(app, setupError);
    const headers = await readHeaders(app.page);
    expect(headers?.map((h) => h.label)).toEqual(HEADERS);
    expect(headers.map((h) => [h.label, h.indicator, h.ariaSort, h.sorted])).toEqual(
      HEADERS.map((l) => (l === 'Severity' ? [l, '▼', 'descending', true] : [l, '↕', 'none', false])),
    );
  }, 60000);
});
