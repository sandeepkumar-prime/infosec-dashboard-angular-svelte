import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, clickRow, readDrawer, readLayout, readSelected, readIds, markWindow, sameWindow, address } from './drawer.js';

// Scenarios E1 and E4. Angular's drawer: a fixed aside 480 px wide at the window's right edge, over a fixed
// backdrop covering the window in rgba(11, 37, 69, 0.35); the selected row's background is #e3f2fd.
const BACKDROP_RGB = 'rgba(11, 37, 69, 0.35)';
const SELECTED_RGB = 'rgb(227, 242, 253)';

describe('AC1 a row click opens /reports/<id> with the query string kept: a drawer over a dimmed backdrop, the row highlighted; /reports/<id> opens directly', () => {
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

  it('AC1.1 clicking row F-1001 on /reports?severity=Critical goes to /reports/F-1001?severity=Critical without a reload', async () => {
    await openAt(app, setupError, '/reports?severity=Critical');
    await markWindow(app.page);
    await clickRow(app.page, 'F-1001');
    expect(await address(app.page)).toBe('/reports/F-1001?severity=Critical');
    expect(await sameWindow(app.page)).toBe('same document');
    const drawer = await readDrawer(app.page);
    expect(drawer && { role: drawer.role, label: drawer.label, id: drawer.id }).toEqual({ role: 'dialog', label: 'Finding details', id: 'F-1001' });
  }, 60000);

  it('AC1.2 the drawer sits at the right edge, 480 px wide, over a dimmed backdrop covering the window', async () => {
    await openAt(app, setupError, '/reports?severity=Critical');
    await clickRow(app.page, 'F-1001');
    const { window: win, drawer, backdrop } = await readLayout(app.page);
    expect(drawer, 'aside.drawer').toBeTruthy();
    expect(backdrop, 'div.backdrop').toBeTruthy();
    expect(drawer.position).toBe('fixed');
    expect(Math.abs(drawer.right - win.width)).toBeLessThanOrEqual(1);
    expect(drawer.width).toBe(480);
    expect([drawer.top, Math.round(drawer.bottom)]).toEqual([0, win.height]);
    expect(backdrop.position).toBe('fixed');
    expect([backdrop.left, backdrop.top, Math.round(backdrop.right), Math.round(backdrop.bottom)]).toEqual([0, 0, win.width, win.height]);
    expect(backdrop.background).toBe(BACKDROP_RGB);
    expect(drawer.zIndex).toBeGreaterThan(backdrop.zIndex);
  }, 60000);

  it('AC1.3 the table stays behind the drawer, with its rows, and only row F-1001 is highlighted', async () => {
    await openAt(app, setupError, '/reports?severity=Critical');
    const before = await readIds(app.page);
    await clickRow(app.page, 'F-1001');
    expect(await readIds(app.page)).toEqual(before);
    expect(before?.length).toBe(5);
    expect(await readSelected(app.page)).toEqual([{ id: 'F-1001', background: SELECTED_RGB }]);
  }, 60000);

  it('AC1.4 opening /reports/F-1001 directly shows the table (30 rows) with the drawer open on F-1001 and its row highlighted', async () => {
    await openAt(app, setupError, '/reports/F-1001');
    expect(await address(app.page)).toBe('/reports/F-1001');
    expect((await readIds(app.page))?.length).toBe(30);
    expect((await readDrawer(app.page))?.id).toBe('F-1001');
    expect((await readSelected(app.page)).map((r) => r.id)).toEqual(['F-1001']);
  }, 60000);
});
