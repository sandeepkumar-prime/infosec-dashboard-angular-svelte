import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { cardByLabel } from '../card-27/dashboard.js';
import { openApp, closeApp, openAt, clickAt, readIds, readFilterBar, resultCount, address } from './filters.js';

// Scenarios C1-C4 and C8. From the dashboard, each link lands on /reports with the filter in the address,
// without a full page reload (a reload starts a new window and drops the marker set before the click).
const state = (bar) => bar && { search: bar.search, severity: bar.severity?.value, status: bar.status?.value, overdueOnly: bar.overdueOnly };
const NONE = { search: '', severity: 'All', status: 'All', overdueOnly: false };

describe('AC7 the dashboard cards, banner, legend and "All findings →" open filtered reports without a reload', () => {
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

  // Opens the dashboard, marks the window, clicks the element and waits for /reports to show rows.
  async function follow(expression, to) {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const { page } = app;
    await page.goto(`${app.url}/dashboard`);
    await page.waitFor(`document.querySelectorAll('.stat-card').length >= 7`).catch(() => {});
    await page.eval(`window.__card31 = 'same document'`);
    await clickAt(page, expression);
    await page.waitFor(`location.pathname + location.search === ${JSON.stringify(to)}`, 5000).catch(() => {});
    await page.waitFor(`document.querySelectorAll('table.findings-table tbody tr').length >= 1`, 5000).catch(() => {});
    await page.waitFor(`document.querySelector('#search')`, 3000).catch(() => {});
    expect(await address(page)).toBe(to);
    expect(await page.eval('window.__card31 ?? null')).toBe('same document');
  }

  it('AC7.1 "Critical Risks" goes to ?severity=Critical: Severity shows Critical, "Showing 5 of 30 findings"', async () => {
    await follow(cardByLabel('Critical Risks'), '/reports?severity=Critical');
    const bar = await readFilterBar(app.page);
    expect(bar?.severity).toEqual({ value: 'Critical', text: 'Critical' });
    expect(state(bar)).toEqual({ ...NONE, severity: 'Critical' });
    expect(await resultCount(app.page)).toBe('Showing 5 of 30 findings');
  }, 60000);

  for (const [label, severity, count] of [
    ['High Risks', 'High', 9],
    ['Medium Risks', 'Medium', 10],
    ['Low Risks', 'Low', 6],
  ]) {
    it(`AC7.2 "${label}" goes to ?severity=${severity}: ${count} rows`, async () => {
      await follow(cardByLabel(label), `/reports?severity=${severity}`);
      expect(state(await readFilterBar(app.page))).toEqual({ ...NONE, severity });
      expect((await readIds(app.page))?.length).toBe(count);
    }, 60000);
  }

  it('AC7.3 "Resolved Issues" goes to ?status=Resolved: 6 rows', async () => {
    await follow(cardByLabel('Resolved Issues'), '/reports?status=Resolved');
    expect(state(await readFilterBar(app.page))).toEqual({ ...NONE, status: 'Resolved' });
    expect((await readIds(app.page))?.length).toBe(6);
  }, 60000);

  it('AC7.4 "Review overdue findings →" goes to ?overdue=true, "Overdue only" ticked: F-1001, F-1006, F-1013, F-1020', async () => {
    await follow(
      `[...document.querySelectorAll('.overdue-banner button')].find((b) => b.textContent.trim() === 'Review overdue findings →') ?? null`,
      '/reports?overdue=true',
    );
    expect(state(await readFilterBar(app.page))).toEqual({ ...NONE, overdueOnly: true });
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1006', 'F-1013', 'F-1020']);
  }, 60000);

  it('AC7.5 the "High" row of the Risk Distribution legend goes to ?severity=High: 9 rows', async () => {
    await follow(
      `[...document.querySelectorAll('.legend-row')].find((r) => r.querySelector('.legend-label')?.textContent.trim() === 'High') ?? null`,
      '/reports?severity=High',
    );
    expect(state(await readFilterBar(app.page))).toEqual({ ...NONE, severity: 'High' });
    expect((await readIds(app.page))?.length).toBe(9);
  }, 60000);

  it('AC7.6 "All findings →" goes to /reports with no filter: 30 rows', async () => {
    await follow(`[...document.querySelectorAll('a')].find((a) => a.textContent.trim() === 'All findings →') ?? null`, '/reports');
    expect(state(await readFilterBar(app.page))).toEqual(NONE);
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);
});
