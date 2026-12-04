import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TOAST_RGB } from '../card-29/alerts.js';
import { openApp, closeApp, openAt, typeSearch, readIds, clickExport, clearDownloads, downloaded, toastsAfter } from './export.js';

// Scenario F5: with no rows the button stays enabled, a click downloads nothing and a red toast says so.
describe('AC4 with search "zzz" Export CSV downloads nothing and shows a red toast "No findings to export"', () => {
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

  it('AC4.1 no file is downloaded and a red toast says "No findings to export"', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'zzz');
    expect(await readIds(app.page)).toEqual([]);
    clearDownloads(app);
    await clickExport(app.page);
    const toasts = await toastsAfter(app.page, 'No findings to export');
    expect(toasts.map((t) => [t.message, t.types, t.background])).toEqual([['No findings to export', ['toast-error'], TOAST_RGB.error]]);
    // Long enough for a download to have started and finished had there been one.
    await new Promise((ok) => setTimeout(ok, 2000));
    expect(downloaded(app)).toEqual([]);
  }, 60000);
});
