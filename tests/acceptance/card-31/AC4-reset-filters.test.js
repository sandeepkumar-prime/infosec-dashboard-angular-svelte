import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  openApp, closeApp, openAt, typeSearch, choose, clickAt, readIds, readFilterBar, address, RESET_BUTTON, SEVERITY, STATUS, OVERDUE,
} from './filters.js';

// Scenario D16. "Reset filters" is disabled while no filter is set; after any filter it clears every filter,
// shows all 30 rows and removes the query parameters from the address.
const CLEARED = { search: '', severity: 'All', status: 'All', overdueOnly: false };
const state = (bar) => bar && { search: bar.search, severity: bar.severity?.value, status: bar.status?.value, overdueOnly: bar.overdueOnly };

describe('AC4 "Reset filters" is disabled with no filter set, and clears every filter and the query parameters', () => {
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

  it('AC4.1 on a fresh /reports the button shows and is disabled', async () => {
    await openAt(app, setupError);
    const bar = await readFilterBar(app.page);
    expect(state(bar)).toEqual(CLEARED);
    expect(bar?.resetDisabled).toBe(true);
  }, 60000);

  it('AC4.2 after a search, Severity, Status and "Overdue only" it is enabled; clicking it clears all and shows 30 rows', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'priya');
    expect((await readFilterBar(app.page))?.resetDisabled).toBe(false);
    await choose(app.page, SEVERITY, 'High');
    await choose(app.page, STATUS, 'Open');
    await clickAt(app.page, `document.querySelector(${JSON.stringify(OVERDUE)})`);
    expect((await readIds(app.page))?.length).toBeLessThan(30);
    await clickAt(app.page, RESET_BUTTON);
    const bar = await readFilterBar(app.page);
    expect(state(bar)).toEqual(CLEARED);
    expect(bar?.resetDisabled).toBe(true);
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);

  for (const [what, set] of [
    ['Severity alone', (p) => choose(p, SEVERITY, 'Low')],
    ['Status alone', (p) => choose(p, STATUS, 'Resolved')],
    ['"Overdue only" alone', (p) => clickAt(p, `document.querySelector(${JSON.stringify(OVERDUE)})`)],
  ]) {
    it(`AC4.3 ${what} enables the button`, async () => {
      await openAt(app, setupError);
      await set(app.page);
      expect((await readFilterBar(app.page))?.resetDisabled).toBe(false);
    }, 60000);
  }

  it('AC4.4 opened with query parameters, Reset clears the filters and removes the parameters from the address', async () => {
    await openAt(app, setupError, '/reports?severity=Critical&status=Open&overdue=true');
    expect((await readFilterBar(app.page))?.resetDisabled).toBe(false);
    await clickAt(app.page, RESET_BUTTON);
    await app.page.waitFor(`location.search === ''`, 5000).catch(() => {});
    expect(await address(app.page)).toBe('/reports');
    expect(state(await readFilterBar(app.page))).toEqual(CLEARED);
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);
});
