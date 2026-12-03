import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openReports, readRows, SEVERITY_RGB } from './reports.js';

// Scenario D3. With "now" fixed at 2026-11-18T09:00Z, F-1001, F-1006, F-1013 and F-1020 are overdue (open and
// due before 18 Nov 2026): their Due Date is red (Angular's --sev-critical) and carries an "Overdue" tag.
// F-1017 is due on 18 Nov 2026 itself, so it is not overdue; no other row is.
const OVERDUE = ['F-1001', 'F-1006', 'F-1013', 'F-1020'];

describe('AC3 F-1001, F-1006, F-1013 and F-1020 show a red due date and an "Overdue" tag; F-1017 and every other row show neither', () => {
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

  it('AC3.1 exactly F-1001, F-1006, F-1013 and F-1020 carry the "Overdue" tag', async () => {
    await openReports(app, setupError);
    const rows = await readRows(app.page);
    expect(rows?.length).toBe(30);
    expect(rows.filter((r) => r.overdueTag === 'Overdue').map((r) => r.id).sort()).toEqual(OVERDUE);
    expect(rows.filter((r) => r.overdueTag !== null && r.overdueTag !== 'Overdue')).toEqual([]);
  }, 60000);

  it('AC3.2 those four due dates are red and marked overdue; no other due date is', async () => {
    await openReports(app, setupError);
    const rows = await readRows(app.page);
    expect(rows?.length).toBe(30);
    for (const r of rows) {
      const overdue = OVERDUE.includes(r.id);
      expect(r.overdueClass, r.id).toBe(overdue);
      if (overdue) expect(r.dueColor, r.id).toBe(SEVERITY_RGB.Critical);
      else expect(r.dueColor, r.id).not.toBe(SEVERITY_RGB.Critical);
    }
  }, 60000);

  it('AC3.3 F-1017, due 18 Nov 2026, shows its date with no tag and not in red', async () => {
    await openReports(app, setupError);
    const r = (await readRows(app.page))?.find((x) => x.id === 'F-1017');
    expect(r && [r.due, r.dueText, r.overdueTag, r.overdueClass]).toEqual(['18 Nov 2026', '18 Nov 2026', null, false]);
    expect(r.dueColor).not.toBe(SEVERITY_RGB.Critical);
  }, 60000);
});
