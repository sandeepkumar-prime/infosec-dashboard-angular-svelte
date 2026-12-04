import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TOAST_RGB } from '../card-29/alerts.js';
import { openApp, closeApp, openAt, readIds, clickExport, clearDownloads, waitForDownload, toastsAfter, utcDay, HEADER } from './export.js';

// Scenario F1, as the Angular app: with no filters, Export CSV downloads security-findings-<today>.csv (today is
// the UTC day of the machine's clock, not the app's fixed reference date) with the header and the 30 rows in the
// table's order, and a green toast names the count and the file.
describe('AC1 Export CSV with no filters downloads security-findings-<today>.csv with the header and 30 rows in table order, and a green toast confirms it', () => {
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

  it('AC1.1 the file is named security-findings-<UTC today>.csv and holds the header plus the 30 rows in the order shown', async () => {
    await openAt(app, setupError);
    clearDownloads(app);
    const shown = await readIds(app.page);
    expect(shown?.length).toBe(30);
    const before = utcDay();
    await clickExport(app.page);
    const file = await waitForDownload(app);
    const after = utcDay();
    expect(file, 'a downloaded file').not.toBeNull();
    expect(file.count).toBe(1);
    // A run across midnight UTC may take either day.
    expect([`security-findings-${before}.csv`, `security-findings-${after}.csv`]).toContain(file.name);
    const lines = file.bytes.toString('utf8').split('\r\n');
    expect(lines.length).toBe(31);
    expect(lines[0]).toBe(HEADER);
    expect(lines.slice(1).map((l) => l.split(',')[0])).toEqual(shown);
  }, 60000);

  it('AC1.2 a green toast says "Exported 30 findings to <the file name>"', async () => {
    await openAt(app, setupError);
    clearDownloads(app);
    await clickExport(app.page);
    const file = await waitForDownload(app);
    expect(file, 'a downloaded file').not.toBeNull();
    const message = `Exported 30 findings to ${file.name}`;
    const toasts = await toastsAfter(app.page, message);
    expect(toasts.map((t) => [t.message, t.types, t.background])).toEqual([[message, ['toast-success'], TOAST_RGB.success]]);
  }, 60000);
});
