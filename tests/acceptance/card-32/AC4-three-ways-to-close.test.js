import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { clickHeader } from '../card-30/reports.js';
import {
  openApp,
  closeApp,
  openAt,
  clickRow,
  clickAt,
  clickPoint,
  pressKey,
  typeSearch,
  readFilterBar,
  readIds,
  readDrawer,
  readSelected,
  markWindow,
  sameWindow,
  address,
  CLOSE_BUTTON,
} from './drawer.js';

// Scenario E6. Before opening, the person narrows the table (severity from the address, a typed search, a
// sort by CVSS); closing by ×, by the backdrop or by Esc returns to /reports with the same query string,
// without a reload, and the table, the filter bar and the sort are as they were.
const WAYS = {
  '×': (page) => clickAt(page, CLOSE_BUTTON),
  'the backdrop': (page) => clickPoint(page, 200, 400), // left of the 480 px drawer in a 1280 px window
  Esc: (page) => pressKey(page, 'Escape', 27),
};

describe('AC4 ×, the backdrop and Esc each close the drawer and return to /reports with the same query string; the table is unchanged', () => {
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

  for (const [way, close] of Object.entries(WAYS)) {
    it(`AC4.1 closing by ${way} returns to /reports?severity=Critical with the search, sort and rows kept`, async () => {
      await openAt(app, setupError, '/reports?severity=Critical');
      await typeSearch(app.page, 'in');
      await clickHeader(app.page, 'CVSS');
      const bar = await readFilterBar(app.page);
      const rows = await readIds(app.page);
      expect(rows?.length, 'rows left after the search').toBeGreaterThan(1);
      const id = rows[rows.length - 1];

      await markWindow(app.page);
      await clickRow(app.page, id);
      expect((await readDrawer(app.page))?.id).toBe(id);
      expect(await address(app.page)).toBe(`/reports/${id}?severity=Critical`);

      await close(app.page);
      await app.page.waitFor(`!document.querySelector('aside.drawer')`, 5000).catch(() => {});
      expect(await readDrawer(app.page)).toBeNull();
      expect(await app.page.eval(`!!document.querySelector('.backdrop')`)).toBe(false);
      expect(await address(app.page)).toBe('/reports?severity=Critical');
      expect(await sameWindow(app.page)).toBe('same document');
      expect(await readFilterBar(app.page)).toEqual(bar);
      expect(await readIds(app.page)).toEqual(rows);
      expect(await readSelected(app.page)).toEqual([]);
    }, 60000);
  }

  it('AC4.2 with no query string, × returns to /reports exactly', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    await clickAt(app.page, CLOSE_BUTTON);
    await app.page.waitFor(`!document.querySelector('aside.drawer')`, 5000).catch(() => {});
    expect(await address(app.page)).toBe('/reports');
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);
});
