import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, choose, typeSearch, clickAt, readIds, readFilterBar, resultCount, address, SEVERITY, STATUS, OVERDUE } from './filters.js';

// The person's answer of 2026-12-03 (item 2, as Angular): opening /reports with severity, status or
// overdue=true presets the filters; an unknown value counts as All; search is not in the address; changing
// a control on the page does not change the address.
const state = (bar) => bar && { search: bar.search, severity: bar.severity?.value, status: bar.status?.value, overdueOnly: bar.overdueOnly };

describe('AC6 the address presets the filters; unknown values count as All; controls do not write the address', () => {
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

  it('AC6.1 ?severity=Critical presets Severity Critical: 5 rows', async () => {
    await openAt(app, setupError, '/reports?severity=Critical');
    expect(state(await readFilterBar(app.page))).toEqual({ search: '', severity: 'Critical', status: 'All', overdueOnly: false });
    expect(await resultCount(app.page)).toBe('Showing 5 of 30 findings');
  }, 60000);

  it('AC6.2 ?status=In%20Progress presets Status In Progress: 6 rows', async () => {
    await openAt(app, setupError, '/reports?status=In%20Progress');
    expect(state(await readFilterBar(app.page))).toEqual({ search: '', severity: 'All', status: 'In Progress', overdueOnly: false });
    expect((await readIds(app.page))?.length).toBe(6);
  }, 60000);

  it('AC6.3 ?overdue=true ticks "Overdue only": F-1001, F-1006, F-1013, F-1020', async () => {
    await openAt(app, setupError, '/reports?overdue=true');
    expect(state(await readFilterBar(app.page))).toEqual({ search: '', severity: 'All', status: 'All', overdueOnly: true });
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1006', 'F-1013', 'F-1020']);
  }, 60000);

  it('AC6.4 all three together combine: ?severity=High&status=Open&overdue=true shows F-1006, F-1013', async () => {
    await openAt(app, setupError, '/reports?severity=High&status=Open&overdue=true');
    expect(state(await readFilterBar(app.page))).toEqual({ search: '', severity: 'High', status: 'Open', overdueOnly: true });
    expect(await readIds(app.page)).toEqual(['F-1006', 'F-1013']);
  }, 60000);

  it('AC6.5 unknown values count as All: ?severity=Bogus&status=closed&overdue=yes shows all 30', async () => {
    await openAt(app, setupError, '/reports?severity=Bogus&status=closed&overdue=yes');
    expect(state(await readFilterBar(app.page))).toEqual({ search: '', severity: 'All', status: 'All', overdueOnly: false });
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);

  it('AC6.6 search is not in the address: ?search=sql leaves the box empty and shows 30 rows', async () => {
    await openAt(app, setupError, '/reports?search=sql');
    expect((await readFilterBar(app.page))?.search).toBe('');
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);

  it('AC6.7 changing the controls does not change the address', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'cloud');
    await choose(app.page, SEVERITY, 'High');
    await choose(app.page, STATUS, 'Open');
    await clickAt(app.page, `document.querySelector(${JSON.stringify(OVERDUE)})`);
    expect(state(await readFilterBar(app.page))).toEqual({ search: 'cloud', severity: 'High', status: 'Open', overdueOnly: true });
    expect(await address(app.page)).toBe('/reports');

    await openAt(app, setupError, '/reports?severity=Critical');
    await choose(app.page, SEVERITY, 'Low');
    expect((await readFilterBar(app.page))?.severity?.value).toBe('Low');
    expect((await readIds(app.page))?.length).toBe(6);
    expect(await address(app.page)).toBe('/reports?severity=Critical');
  }, 60000);
});
