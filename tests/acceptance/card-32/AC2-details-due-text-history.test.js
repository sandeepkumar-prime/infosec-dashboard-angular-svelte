import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, readDrawer } from './drawer.js';

// Scenarios E2 and E3, against the fixed reference date 2026-11-18T09:00Z. Dates are calendar dates and the
// history time is shown in UTC (Angular's date pipe with 'UTC'), so they read the same in every time zone.
const ZONES = ['UTC', 'America/Los_Angeles', 'Asia/Tokyo', 'Pacific/Kiritimati'];
const CRITICAL_RGB = 'rgb(198, 40, 40)';

const F_1001 = {
  id: 'F-1001',
  title: 'Remote code execution in Apache Struts',
  severity: 'Critical',
  status: 'Open',
  due: 'Overdue by 7 days',
  dueOverdue: true,
  facts: {
    Domain: 'Application Security',
    Asset: 'web-app-07',
    Owner: 'Priya Sharma',
    'CVSS Score': '9.8',
    Discovered: '28 Oct 2026',
    'Due Date': '11 Nov 2026',
  },
  description: 'Outdated Struts library exposes the application to remote code execution via crafted Content-Type headers.',
  remediation: 'Upgrade Apache Struts to the latest patched release and redeploy the application.',
  history: [{ status: 'Open', date: '28 Oct 2026, 10:00', comment: 'Finding identified during scheduled assessment.', by: 'by Automated Scanner' }],
};

const shown = (d) =>
  d && {
    id: d.id,
    title: d.title,
    severity: d.severity,
    status: d.status,
    due: d.due,
    dueOverdue: d.dueOverdue,
    facts: d.facts,
    description: d.description,
    remediation: d.remediation,
    history: d.history,
  };

describe('AC2 the drawer shows the finding, its due text and its history newest first, the same in every time zone', () => {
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

  for (const zone of ZONES) {
    it(`AC2.1 F-1001 in ${zone}: ID, title, Critical, Open, "Overdue by 7 days", facts, description, remediation, one history entry`, async () => {
      await openAt(app, setupError, '/reports/F-1001', zone);
      expect(shown(await readDrawer(app.page))).toEqual(F_1001);
    }, 60000);
  }

  it('AC2.2 the overdue due text is red, and there is an × labelled "Close"', async () => {
    await openAt(app, setupError, '/reports/F-1001', 'UTC');
    const d = await readDrawer(app.page);
    expect(d?.dueColor).toBe(CRITICAL_RGB);
    expect(d?.close).toEqual({ text: '×', label: 'Close' });
  }, 60000);

  for (const [id, due] of [
    ['F-1003', 'Due in 1 day'],
    ['F-1017', 'Due today'],
    ['F-1002', 'Due in 2 days'],
  ]) {
    it(`AC2.3 ${id} reads "${due}", not overdue`, async () => {
      await openAt(app, setupError, `/reports/${id}`, 'UTC');
      const d = await readDrawer(app.page);
      expect(d && { id: d.id, due: d.due, dueOverdue: d.dueOverdue }).toEqual({ id, due, dueOverdue: false });
    }, 60000);
  }

  for (const zone of ['UTC', 'America/Los_Angeles']) {
    it(`AC2.4 history is newest first: F-1002 (In Progress) in ${zone}`, async () => {
      await openAt(app, setupError, '/reports/F-1002', zone);
      expect((await readDrawer(app.page))?.history).toEqual([
        { status: 'In Progress', date: '02 Nov 2026, 16:30', comment: 'Status updated by asset owner.', by: 'by Michael Chen' },
        { status: 'Open', date: '02 Nov 2026, 10:00', comment: 'Finding identified during scheduled assessment.', by: 'by Automated Scanner' },
      ]);
    }, 60000);
  }
});
