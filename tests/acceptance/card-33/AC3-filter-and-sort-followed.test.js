import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, choose, readIds, clickHeader, clickExport, clearDownloads, waitForDownload, SEVERITY, HEADER } from './export.js';

// Scenario F4: the file holds the rows the table shows, filtered and in the table's order.
const idsIn = (file) => file.bytes.toString('utf8').split('\r\n').slice(1).map((l) => l.split(',')[0]);

describe('AC3 the file follows the filter (Critical gives the 5 Critical rows) and the table order after a header click', () => {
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

  it('AC3.1 with Severity Critical the file holds the 5 Critical rows only', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'Critical');
    clearDownloads(app);
    await clickExport(app.page);
    const file = await waitForDownload(app);
    expect(file, 'a downloaded file').not.toBeNull();
    const lines = file.bytes.toString('utf8').split('\r\n');
    expect(lines[0]).toBe(HEADER);
    expect(idsIn(file)).toEqual(['F-1001', 'F-1002', 'F-1003', 'F-1004', 'F-1005']);
    expect(lines.slice(1).every((l) => l.split(',')[2] === 'Critical')).toBe(true);
  }, 60000);

  it('AC3.2 after a click on the CVSS header the file rows follow the table new order', async () => {
    await openAt(app, setupError);
    const before = await readIds(app.page);
    await clickHeader(app.page, 'CVSS');
    const shown = await readIds(app.page);
    expect(shown?.length).toBe(30);
    expect(shown, 'the click changed the order').not.toEqual(before);
    clearDownloads(app);
    await clickExport(app.page);
    const file = await waitForDownload(app);
    expect(file, 'a downloaded file').not.toBeNull();
    expect(idsIn(file)).toEqual(shown);
  }, 60000);

  it('AC3.3 Critical and a click on the Due Date header: the file rows are the 5 Critical rows in the table order', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'Critical');
    await clickHeader(app.page, 'Due Date');
    const shown = await readIds(app.page);
    expect(shown?.length).toBe(5);
    clearDownloads(app);
    await clickExport(app.page);
    const file = await waitForDownload(app);
    expect(file, 'a downloaded file').not.toBeNull();
    expect(idsIn(file)).toEqual(shown);
  }, 60000);
});
