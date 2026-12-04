import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, readDrawer, readIds, address } from './drawer.js';

// Scenario E5: an unknown ID opens the drawer with "Finding not found"; the address stays (it is not sent to
// the Dashboard as an unknown path is).
describe('AC3 /reports/F-9999 shows "Finding not found" and "No finding exists with ID F-9999."', () => {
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

  it('AC3.1 the drawer reads "Finding not found" and "No finding exists with ID F-9999.", with its × to close', async () => {
    await openAt(app, setupError, '/reports/F-9999');
    expect(await address(app.page)).toBe('/reports/F-9999');
    const d = await readDrawer(app.page);
    expect(d && { title: d.title, body: d.body, close: d.close, id: d.id, history: d.history }).toEqual({
      title: 'Finding not found',
      body: 'No finding exists with ID F-9999.',
      close: { text: '×', label: 'Close' },
      id: null,
      history: [],
    });
  }, 60000);

  it('AC3.2 the table is still shown behind it, all 30 rows, none highlighted', async () => {
    await openAt(app, setupError, '/reports/F-9999');
    expect((await readIds(app.page))?.length).toBe(30);
    expect(await app.page.eval(`document.querySelectorAll('table.findings-table tbody tr.selected').length`)).toBe(0);
  }, 60000);
});
