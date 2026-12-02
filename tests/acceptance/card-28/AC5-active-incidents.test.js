import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel } from './panels.js';

// Scenario B13. Incidents not Closed, in the data's order. Titles longer than 38 characters are cut as Angular's
// truncate pipe cuts them (first 38 characters, trimmed, then "…"). Angular's date pipe reads "2026-11-16" as a
// local date, so "16 Nov" shows in every time zone; the test opens the page in three far-apart zones.
const cut = (t) => (t.length <= 38 ? t : t.substring(0, 38).trim() + '…');
const INCIDENTS = [
  ['INC-2041', 'Credential stuffing against customer portal', 'Critical', 'Investigating', 'pill-blue', '16 Nov'],
  ['INC-2038', 'Malware detected on finance workstation', 'High', 'Contained', 'pill-green', '12 Nov'],
  ['INC-2036', 'Suspicious outbound traffic from build server', 'High', 'Open', 'pill-red', '10 Nov'],
  ['INC-2033', 'Phishing campaign targeting HR mailbox', 'Medium', 'Open', 'pill-red', '07 Nov'],
  ['INC-2024', 'Brute-force attempts on VPN gateway', 'Medium', 'Investigating', 'pill-blue', '25 Oct'],
];
const ZONES = ['America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Kiritimati'];

describe('AC5 Active Security Incidents: "5 incidents not closed", five rows with id, cut title, severity badge, status pill and opened date', () => {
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

  const readRows = () =>
    inPanel(app.page, 'Active Security Incidents', `
      return [...panel.querySelectorAll('tbody tr')].map((tr) => {
        const cells = [...tr.querySelectorAll('td')];
        const badge = tr.querySelector('.badge');
        const pill = tr.querySelector('.pill');
        return { cells: cells.map(text), badge: badge ? [...badge.classList].filter((c) => c.startsWith('badge')).sort() : null,
          pill: pill ? [...pill.classList].filter((c) => c.startsWith('pill-')) : null };
      }); `);

  it('AC5.1 the subtitle reads "5 incidents not closed"', async () => {
    await openDashboard(app, setupError);
    expect(await inPanel(app.page, 'Active Security Incidents', `return text(panel.querySelector('.panel-subtitle'));`)).toBe(
      '5 incidents not closed',
    );
  }, 60000);

  it('AC5.2 five rows INC-2041, INC-2038, INC-2036, INC-2033, INC-2024 with the title cut to 38 characters, severity, status and date', async () => {
    await openDashboard(app, setupError);
    const rows = await readRows();
    expect(rows?.map((r) => r.cells)).toEqual(INCIDENTS.map(([id, title, sev, status, , date]) => [id, cut(title), sev, status, date]));
  }, 60000);

  it('AC5.3 each severity is a badge, and the status pills are Investigating blue, Contained green, Open red', async () => {
    await openDashboard(app, setupError);
    const rows = await readRows();
    expect(rows?.map((r) => r.badge)).toEqual(INCIDENTS.map(([, , sev]) => ['badge', `badge-${sev.toLowerCase()}`]));
    expect(rows.map((r) => r.pill)).toEqual(INCIDENTS.map(([, , , , pill]) => [pill]));
  }, 60000);

  it.each(ZONES)('AC5.4 the opened dates read 16 Nov, 12 Nov, 10 Nov, 07 Nov, 25 Oct in time zone %s', async (zone) => {
    await openDashboard(app, setupError, zone);
    expect(await app.page.eval('Intl.DateTimeFormat().resolvedOptions().timeZone')).toBe(zone);
    const rows = await readRows();
    expect(rows?.map((r) => r.cells[4])).toEqual(INCIDENTS.map((i) => i[5]));
  }, 60000);
});
