import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, choose, clickAt, readIds, readFilterBar, resultCount, SEVERITY, STATUS, OVERDUE } from './filters.js';

// Scenarios D10-D14. Each case starts from a freshly loaded /reports; rows keep the default order
// (Severity ▼, then ID ascending).
describe('AC3 Severity, Status and "Overdue only" filter the rows and combine', () => {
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

  it('AC3.1 the selects offer All plus each severity and status, as Angular', async () => {
    await openAt(app, setupError);
    const options = (sel) => app.page.eval(`[...(document.querySelector(${JSON.stringify(sel)})?.options ?? [])].map((o) => [o.value, o.textContent.trim()])`);
    expect(await options(SEVERITY)).toEqual([
      ['All', 'All severities'], ['Critical', 'Critical'], ['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low'],
    ]);
    expect(await options(STATUS)).toEqual([
      ['All', 'All statuses'], ['Open', 'Open'], ['In Progress', 'In Progress'], ['Resolved', 'Resolved'], ['Accepted Risk', 'Accepted Risk'],
    ]);
    const bar = await readFilterBar(app.page);
    expect([bar?.severity?.value, bar?.status?.value, bar?.overdueOnly]).toEqual(['All', 'All', false]);
  }, 60000);

  it('AC3.2 Severity Critical shows 5 rows', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'Critical');
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1002', 'F-1003', 'F-1004', 'F-1005']);
    expect(await resultCount(app.page)).toBe('Showing 5 of 30 findings');
  }, 60000);

  for (const [status, count] of [
    ['Open', 15],
    ['In Progress', 6],
    ['Resolved', 6],
    ['Accepted Risk', 3],
  ]) {
    it(`AC3.3 Status ${status} shows ${count} rows`, async () => {
      await openAt(app, setupError);
      await choose(app.page, STATUS, status);
      expect((await readIds(app.page))?.length).toBe(count);
      expect(await resultCount(app.page)).toBe(`Showing ${count} of 30 findings`);
    }, 60000);
  }

  it('AC3.4 Critical and Open show F-1001, F-1003', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'Critical');
    await choose(app.page, STATUS, 'Open');
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1003']);
  }, 60000);

  it('AC3.5 High and Open show F-1006, F-1008, F-1009, F-1011, F-1013', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'High');
    await choose(app.page, STATUS, 'Open');
    expect(await readIds(app.page)).toEqual(['F-1006', 'F-1008', 'F-1009', 'F-1011', 'F-1013']);
  }, 60000);

  it('AC3.6 "Overdue only" (a real click) and High show F-1006, F-1013', async () => {
    await openAt(app, setupError);
    await clickAt(app.page, `document.querySelector(${JSON.stringify(OVERDUE)})`);
    expect((await readFilterBar(app.page))?.overdueOnly).toBe(true);
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1006', 'F-1013', 'F-1020']);
    await choose(app.page, SEVERITY, 'High');
    expect(await readIds(app.page)).toEqual(['F-1006', 'F-1013']);
  }, 60000);
});
