import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { clickHeader, readHeaders } from '../card-30/reports.js';
import { openApp, closeApp, openAt, choose, typeSearch, readIds, SEVERITY, STATUS } from './filters.js';

// Scenario D22. Sorting applies to the filtered rows, and changing a filter keeps the current sort.
// CVSS of the mock findings: High F-1012 7.0, F-1011 7.1, F-1010 7.2, F-1008 7.4, F-1014 7.5, F-1006 7.8,
// F-1009 7.9, F-1013 8.0, F-1007 8.1; Critical F-1004 8.6, F-1003 9.0, F-1002 9.1, F-1005 9.4, F-1001 9.8.
const marked = async (page) => (await readHeaders(page))?.filter((h) => h.indicator !== '↕').map((h) => [h.label, h.indicator]);

describe('AC5 sorting applies to the filtered rows, and changing a filter keeps the current sort', () => {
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

  it('AC5.1 Severity High, then CVSS ▲: the 9 High rows by CVSS ascending', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'High');
    await clickHeader(app.page, 'CVSS');
    expect(await readIds(app.page)).toEqual(['F-1012', 'F-1011', 'F-1010', 'F-1008', 'F-1014', 'F-1006', 'F-1009', 'F-1013', 'F-1007']);
    expect(await marked(app.page)).toEqual([['CVSS', '▲']]);
  }, 60000);

  it('AC5.2 then Status Open: the sort stays CVSS ▲ over the 5 rows left', async () => {
    await openAt(app, setupError);
    await choose(app.page, SEVERITY, 'High');
    await clickHeader(app.page, 'CVSS');
    await choose(app.page, STATUS, 'Open');
    expect(await readIds(app.page)).toEqual(['F-1011', 'F-1008', 'F-1006', 'F-1009', 'F-1013']);
    expect(await marked(app.page)).toEqual([['CVSS', '▲']]);
  }, 60000);

  it('AC5.3 CVSS ▼ first, then Severity Critical: the 5 Critical rows by CVSS descending', async () => {
    await openAt(app, setupError);
    await clickHeader(app.page, 'CVSS');
    await clickHeader(app.page, 'CVSS');
    await choose(app.page, SEVERITY, 'Critical');
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1005', 'F-1002', 'F-1003', 'F-1004']);
    expect(await marked(app.page)).toEqual([['CVSS', '▼']]);
  }, 60000);

  it('AC5.4 a search keeps the sort too: CVSS ▲, then "web-app"', async () => {
    await openAt(app, setupError);
    await clickHeader(app.page, 'CVSS');
    await typeSearch(app.page, 'web-app');
    // F-1029 3.4, F-1016 5.3, F-1011 7.1, F-1001 9.8
    expect(await readIds(app.page)).toEqual(['F-1029', 'F-1016', 'F-1011', 'F-1001']);
    expect(await marked(app.page)).toEqual([['CVSS', '▲']]);
  }, 60000);
});
