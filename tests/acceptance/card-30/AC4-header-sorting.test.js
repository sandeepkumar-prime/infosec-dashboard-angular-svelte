import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openReports, readHeaders, readIds, clickHeader, HEADERS } from './reports.js';

// Scenarios D17-D21. Clicking a header sorts by it ascending (▲, aria-sort "ascending"); clicking it again
// sorts descending (▼, "descending"). Each case starts from a fresh load of /reports (default Severity ▼).
// The expected orders are the ones MIGRATION_VALIDATION.md records from the Angular app in Chrome.
describe('AC4 clicking a header sorts by it ascending (▲), clicking again descending (▼), and aria-sort says so', () => {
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

  const marked = async () => (await readHeaders(app.page))?.filter((h) => h.indicator !== '↕').map((h) => [h.label, h.indicator, h.ariaSort, h.sorted]);

  it('AC4.1 CVSS once: ascending, F-1028 then F-1030 first, CVSS shows ▲ and is the only marked header', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'CVSS');
    expect((await readIds(app.page))?.slice(0, 2)).toEqual(['F-1028', 'F-1030']);
    expect(await marked()).toEqual([['CVSS', '▲', 'ascending', true]]);
  }, 60000);

  it('AC4.2 CVSS twice: descending, F-1001, F-1005, F-1002 first, CVSS shows ▼', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'CVSS');
    await clickHeader(app.page, 'CVSS');
    expect((await readIds(app.page))?.slice(0, 3)).toEqual(['F-1001', 'F-1005', 'F-1002']);
    expect(await marked()).toEqual([['CVSS', '▼', 'descending', true]]);
  }, 60000);

  it('AC4.3 Finding once: F-1029 then F-1011 first and F-1008 last', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'Finding');
    const ids = await readIds(app.page);
    expect(ids?.slice(0, 2)).toEqual(['F-1029', 'F-1011']);
    expect(ids?.[ids.length - 1]).toBe('F-1008');
    expect(await marked()).toEqual([['Finding', '▲', 'ascending', true]]);
  }, 60000);

  it('AC4.4 Due Date once: F-1014, F-1018, F-1004 first', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'Due Date');
    expect((await readIds(app.page))?.slice(0, 3)).toEqual(['F-1014', 'F-1018', 'F-1004']);
    expect(await marked()).toEqual([['Due Date', '▲', 'ascending', true]]);
  }, 60000);

  it('AC4.5 ID twice: descending, F-1030 first and F-1001 last', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'ID');
    expect((await readIds(app.page))?.[0]).toBe('F-1001');
    await clickHeader(app.page, 'ID');
    const ids = await readIds(app.page);
    expect(ids?.[0]).toBe('F-1030');
    expect(ids?.[ids.length - 1]).toBe('F-1001');
    expect(await marked()).toEqual([['ID', '▼', 'descending', true]]);
  }, 60000);

  it('AC4.6 Severity, the active column, toggles to ascending on the first click: Low first, ties still by ID ascending', async () => {
    await openReports(app, setupError);
    await clickHeader(app.page, 'Severity');
    const headers = await readHeaders(app.page);
    expect(headers?.map((h) => h.label)).toEqual(HEADERS);
    expect(await marked()).toEqual([['Severity', '▲', 'ascending', true]]);
    const ids = await readIds(app.page);
    expect(ids?.slice(0, 6)).toEqual(['F-1025', 'F-1026', 'F-1027', 'F-1028', 'F-1029', 'F-1030']);
    expect(ids?.slice(-5)).toEqual(['F-1001', 'F-1002', 'F-1003', 'F-1004', 'F-1005']);
  }, 60000);
});
