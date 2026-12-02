import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readAlerts, acknowledge, toggleFilter, ALERTS, ALT_9908, ALT_9921 } from './alerts.js';

// Scenario C6.
const ALL = ALERTS.map(([title]) => title);
const PENDING = ALERTS.filter(([, , , acked]) => !acked).map(([title]) => title);

describe('AC3 "Unacknowledged only" hides the acknowledged alerts (ALT-9908 at first, leaving 5); unticking shows all 6 again', () => {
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

  const titles = async () => (await readAlerts(app.page))?.rows.map((r) => r.title);
  const rowCount = (n) => app.page.waitFor(`document.querySelectorAll('.alert-item').length === ${n}`, 3000).catch(() => {});

  it('AC3.1 the "Unacknowledged only" box starts unticked with all 6 alerts shown', async () => {
    await openDashboard(app, setupError);
    const panel = await readAlerts(app.page);
    expect(panel?.filter).toEqual({ label: 'Unacknowledged only', checked: false });
    expect(panel.rows.map((r) => r.title)).toEqual(ALL);
  }, 60000);

  it('AC3.2 ticking it hides ALT-9908 and leaves the 5 pending alerts in order', async () => {
    await openDashboard(app, setupError);
    await toggleFilter(app.page);
    await rowCount(5);
    expect((await readAlerts(app.page))?.filter?.checked).toBe(true);
    expect(await titles()).toEqual(PENDING);
    expect(await titles()).not.toContain(ALT_9908);
  }, 60000);

  it('AC3.3 unticking it brings all 6 back, newest first', async () => {
    await openDashboard(app, setupError);
    await toggleFilter(app.page);
    await rowCount(5);
    await toggleFilter(app.page);
    await rowCount(6);
    expect((await readAlerts(app.page))?.filter?.checked).toBe(false);
    expect(await titles()).toEqual(ALL);
  }, 60000);

  it('AC3.4 with the box ticked, an alert acknowledged then is hidden too (4 left)', async () => {
    await openDashboard(app, setupError);
    await toggleFilter(app.page);
    await rowCount(5);
    await acknowledge(app.page, ALT_9921);
    await rowCount(4);
    expect(await titles()).toEqual(PENDING.filter((t) => t !== ALT_9921));
  }, 60000);
});
