import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readCard } from '../card-27/dashboard.js';
import { inPanel } from '../card-28/panels.js';
import { readToasts, TOAST_RGB } from '../card-29/alerts.js';
import { readRows } from '../card-30/reports.js';
import {
  openApp,
  closeApp,
  openAt,
  clickRow,
  clickAt,
  choose,
  typeComment,
  readDrawer,
  readForm,
  markWindow,
  sameWindow,
  address,
  UPDATE_BUTTON,
  CLOSE_BUTTON,
  DRAWER,
} from './drawer.js';

// Scenarios E11-E13, one person's session in order: resolve F-1001 from the drawer, look at the table, go to
// the Dashboard by the sidebar (no reload, so the change is still in memory), then reload: the mock data
// comes back (nothing is saved).
const COMMENT = 'Patched Struts to 2.5.33';
const TOAST = 'Finding F-1001 updated to "Resolved"';

const bannerMessage = (page) =>
  page.eval(`(() => { const b = document.querySelector('.overdue-banner'); if (!b) return null;
    const c = b.cloneNode(true); c.querySelectorAll('button').forEach((x) => x.remove());
    return c.textContent.replace(/\\s+/g, ' ').trim(); })()`);

const donutCentre = (page) =>
  inPanel(page, 'Risk Distribution', `
    const donut = [...panel.querySelectorAll('*')].find((e) => getComputedStyle(e).backgroundImage.startsWith('conic-gradient'));
    return donut ? text(donut) : null; `);

// The open-findings line of the Application Security card in the Security Domain Overview.
const appSecOpen = (page) =>
  inPanel(page, 'Security Domain Overview', `
    const card = [...panel.querySelectorAll('*')].filter((e) => /^Application Security/.test(text(e)) && /controls passing/.test(e.innerText))
      .sort((a, b) => a.innerText.length - b.innerText.length)[0];
    return card ? (card.innerText.match(/\\d+ open findings?/) ?? [null])[0] : null; `);

const row = async (page, id) => (await readRows(page))?.find((r) => r.id === id) ?? null;

describe('AC6 submitting Resolved on F-1001: green toast, badge, history, reset form, table and Dashboard change; a reload restores the data', () => {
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

  it('AC6.0 before: F-1001 is Open and overdue in the table; the Dashboard reads Critical 4, Resolved 6, banner 4, donut 21, Application Security 5', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}/dashboard`);
    await app.page.waitFor(`document.querySelectorAll('.panel').length >= 5`).catch(() => {});
    expect((await readCard(app.page, 'Critical Risks'))?.value).toBe('4');
    expect((await readCard(app.page, 'Resolved Issues'))?.value).toBe('6');
    expect(await bannerMessage(app.page)).toBe('4 open findings are past their remediation due date.');
    expect(await donutCentre(app.page)).toBe('21 OPEN RISKS');
    expect(await appSecOpen(app.page)).toBe('5 open findings');
  }, 60000);

  it('AC6.1 submitting shows the green toast, Resolved badge without overdue styling, a new top history entry and a reset form', async () => {
    await openAt(app, setupError, '/reports');
    await markWindow(app.page);
    await clickRow(app.page, 'F-1001');
    await choose(app.page, '#status-select', 'Resolved');
    await typeComment(app.page, COMMENT);
    expect((await readForm(app.page))?.disabled).toBe(false);
    await clickAt(app.page, UPDATE_BUTTON);
    await app.page.waitFor(`document.querySelectorAll('.toast').length >= 1`, 3000).catch(() => {});

    const { toasts } = await readToasts(app.page);
    expect(toasts.map((t) => [t.message, t.types, t.background])).toEqual([[TOAST, ['toast-success'], TOAST_RGB.success]]);

    const d = await readDrawer(app.page);
    expect(d && { id: d.id, status: d.status, dueOverdue: d.dueOverdue }).toEqual({ id: 'F-1001', status: 'Resolved', dueOverdue: false });
    expect(d?.history.length).toBe(2);
    expect(d?.history[0] && { status: d.history[0].status, comment: d.history[0].comment, by: d.history[0].by }).toEqual({
      status: 'Resolved',
      comment: COMMENT,
      by: 'by Security Analyst',
    });
    expect(d?.history[1]?.status).toBe('Open');

    expect(await readForm(app.page)).toEqual({
      status: 'Resolved',
      options: ['Open', 'In Progress', 'Resolved', 'Accepted Risk'],
      comment: '',
      maxLength: 300,
      errors: [],
      counter: '0/300',
      disabled: true,
    });
    expect(await address(app.page)).toBe('/reports/F-1001');
    expect(await sameWindow(app.page)).toBe('same document');
  }, 60000);

  it('AC6.2 the table row of F-1001 now shows Resolved and is no longer marked overdue', async () => {
    const r = await row(app.page, 'F-1001');
    expect(r && { status: r.status, overdueClass: r.overdueClass, overdueTag: r.overdueTag }).toEqual({ status: 'Resolved', overdueClass: false, overdueTag: null });
  }, 60000);

  it('AC6.3 the Dashboard, reached by the sidebar, reads Critical 3, Resolved Issues 7, banner 3, donut 20, Application Security 4 open findings', async () => {
    expect(setupError).toBeUndefined();
    // Close the drawer first: its backdrop covers the sidebar, as in Angular (the person's answer, 2026-12-03).
    await clickAt(app.page, CLOSE_BUTTON);
    await app.page.waitFor(`!document.querySelector('${DRAWER}') && location.pathname === '/reports'`, 5000).catch(() => {});
    await clickAt(app.page, `document.querySelector('a[href="/dashboard"]')`);
    await app.page.waitFor(`location.pathname === '/dashboard'`, 5000).catch(() => {});
    await app.page.waitFor(`document.querySelectorAll('.panel').length >= 5`, 5000).catch(() => {});
    expect(await sameWindow(app.page)).toBe('same document');
    expect((await readCard(app.page, 'Critical Risks'))?.value).toBe('3');
    expect((await readCard(app.page, 'Resolved Issues'))?.value).toBe('7');
    expect(await bannerMessage(app.page)).toBe('3 open findings are past their remediation due date.');
    expect(await donutCentre(app.page)).toBe('20 OPEN RISKS');
    expect(await appSecOpen(app.page)).toBe('4 open findings');
  }, 60000);

  it('AC6.4 a reload restores the data: Dashboard Critical 4, Resolved 6; F-1001 Open with one history entry', async () => {
    expect(setupError).toBeUndefined();
    await app.page.send('Page.reload', {});
    await app.page.waitFor(`window.__card32 === undefined && document.readyState === 'complete' && document.querySelectorAll('.stat-card').length >= 7 && document.querySelectorAll('.panel').length >= 5 && !![...document.querySelectorAll('.stat-card')].find((c) => c.querySelector('.stat-label')?.textContent.trim() === 'Critical Risks')?.querySelector('.stat-value')?.textContent.trim()`, 10000).catch(() => {});
    expect(await sameWindow(app.page)).toBeNull();
    expect((await readCard(app.page, 'Critical Risks'))?.value).toBe('4');
    expect((await readCard(app.page, 'Resolved Issues'))?.value).toBe('6');
    expect(await donutCentre(app.page)).toBe('21 OPEN RISKS');

    await openAt(app, setupError, '/reports/F-1001');
    const d = await readDrawer(app.page);
    expect(d && { status: d.status, due: d.due, dueOverdue: d.dueOverdue, history: d.history.length }).toEqual({
      status: 'Open',
      due: 'Overdue by 7 days',
      dueOverdue: true,
      history: 1,
    });
    expect((await row(app.page, 'F-1001'))?.status).toBe('Open');
  }, 60000);
});
