import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openReports, readRows, SEVERITY_RGB } from './reports.js';
import { SECURITY_FINDINGS } from '../../../src/lib/core/data/mock-security-data.ts';

// Scenario D2. Each row shows, in order: ID; Finding (the title cut to 48 characters as Angular's truncate
// pipe cuts it, and "asset · owner" under it); a severity badge; a status badge; the domain; CVSS with one
// decimal (Angular's number:'1.1-1'); Discovered and Due Date as dd MMM yyyy. Angular's date pipe reads a
// plain "yyyy-MM-dd" as a local date, so the day never moves with the time zone; the test opens the page in
// three far-apart zones. The first cell's left border is 4px in the severity's colour (severity-highlight).
// The expected values are worked out here from the fixed mock data, independently of the app's code.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dmy = (iso) => `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
const cut = (t) => (t.length <= 48 ? t : t.substring(0, 48).trim() + '…');
const STATUS_CLASS = { Open: 'status-open', 'In Progress': 'status-progress', Resolved: 'status-resolved', 'Accepted Risk': 'status-accepted' };
const ZONES = ['America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Kiritimati'];

const byId = (rows) => Object.fromEntries((rows ?? []).map((r) => [r.id, r]));

describe('AC2 each row shows ID, cut title with asset · owner, severity and status badges, domain, CVSS, dates as dd MMM yyyy, and a severity-coloured left border', () => {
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

  it('AC2.1 every finding has a row with its ID, title cut to 48 characters, "asset · owner", domain and CVSS to one decimal', async () => {
    await openReports(app, setupError);
    const rows = byId(await readRows(app.page));
    for (const f of SECURITY_FINDINGS) {
      const r = rows[f.id];
      expect(r, f.id).toBeDefined();
      expect([r.title, r.sub, r.domain, r.cvss], f.id).toEqual([cut(f.title), `${f.asset} · ${f.owner}`, f.domain, f.cvssScore.toFixed(1)]);
    }
  }, 60000);

  it('AC2.2 the severity is a badge (badge badge-<severity>) and the status a status badge with Angular\'s class', async () => {
    await openReports(app, setupError);
    const rows = byId(await readRows(app.page));
    for (const f of SECURITY_FINDINGS) {
      const r = rows[f.id];
      expect(r, f.id).toBeDefined();
      expect([r.severity, r.badgeClasses], f.id).toEqual([f.severity, ['badge', `badge-${f.severity.toLowerCase()}`]]);
      expect([r.status, r.statusClasses], f.id).toEqual([f.status, ['status', STATUS_CLASS[f.status]].sort()]);
    }
  }, 60000);

  it('AC2.3 F-1001 reads exactly as Angular shows it', async () => {
    await openReports(app, setupError);
    const r = byId(await readRows(app.page))['F-1001'];
    expect(r && [r.title, r.sub, r.severity, r.status, r.domain, r.cvss, r.discovered, r.due]).toEqual([
      'Remote code execution in Apache Struts', 'web-app-07 · Priya Sharma', 'Critical', 'Open', 'Application Security', '9.8',
      '28 Oct 2026', '11 Nov 2026',
    ]);
  }, 60000);

  it.each(ZONES)('AC2.4 Discovered and Due Date read dd MMM yyyy, the same day as the data, in time zone %s', async (zone) => {
    await openReports(app, setupError, zone);
    expect(await app.page.eval('Intl.DateTimeFormat().resolvedOptions().timeZone')).toBe(zone);
    const rows = byId(await readRows(app.page));
    for (const f of SECURITY_FINDINGS) {
      expect([rows[f.id]?.discovered, rows[f.id]?.due], f.id).toEqual([dmy(f.discoveredOn), dmy(f.dueDate)]);
    }
  }, 60000);

  it('AC2.5 each row\'s first cell has a 4px left border in its severity\'s colour', async () => {
    await openReports(app, setupError);
    const rows = byId(await readRows(app.page));
    for (const f of SECURITY_FINDINGS) {
      const r = rows[f.id];
      expect(r, f.id).toBeDefined();
      expect([r.dataSeverity, r.borderLeftWidth, r.borderLeft], f.id).toEqual([f.severity.toLowerCase(), '4px', SEVERITY_RGB[f.severity]]);
    }
  }, 60000);
});
