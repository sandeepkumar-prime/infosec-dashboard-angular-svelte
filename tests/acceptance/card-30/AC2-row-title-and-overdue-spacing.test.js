import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openReports } from './reports.js';

// Added in Build after Verify (Tess) compared the rows with Angular's: Angular's severity-highlight directive
// gives each row the tooltip "<Severity> severity", and its template puts a space between the due date and
// the "Overdue" tag ("11 Nov 2026 Overdue").
const OVERDUE_DUE = { 'F-1001': '11 Nov 2026', 'F-1006': '14 Nov 2026', 'F-1013': '12 Nov 2026', 'F-1020': '13 Nov 2026' };

function readRowParts(page) {
  return page.eval(`[...document.querySelectorAll('table.findings-table tbody tr.sev-row')].map((tr) => {
    const td = [...tr.querySelectorAll('td')];
    return {
      id: td[0]?.innerText.trim(),
      severity: td[2]?.querySelector('.badge')?.innerText.trim(),
      title: tr.getAttribute('title'),
      dueText: td[7]?.textContent.replace(/\\s+/g, ' ').trim(),
    };
  })`);
}

describe('AC2 each row carries its severity as a tooltip, and the Overdue tag is set apart from the date', () => {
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

  it('AC2.6 every row has the tooltip "<Severity> severity"', async () => {
    await openReports(app, setupError);
    const rows = await readRowParts(app.page);
    expect(rows?.length).toBe(30);
    for (const r of rows) expect(r.title, r.id).toBe(`${r.severity} severity`);
  }, 60000);

  it('AC2.7 an overdue due date reads "<date> Overdue", with a space before the tag', async () => {
    await openReports(app, setupError);
    const rows = await readRowParts(app.page);
    expect(rows?.length).toBe(30);
    const overdue = Object.fromEntries(rows.filter((r) => r.dueText.endsWith('Overdue')).map((r) => [r.id, r.dueText]));
    expect(overdue).toEqual(Object.fromEntries(Object.entries(OVERDUE_DUE).map(([id, d]) => [id, `${d} Overdue`])));
  }, 60000);
});
