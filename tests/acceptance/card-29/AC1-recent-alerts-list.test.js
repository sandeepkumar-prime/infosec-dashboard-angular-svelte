import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel, readAlerts, PANEL, ALERTS } from './alerts.js';

// Scenario B11. Times are relative to the app's fixed reference date, 2026-11-18T09:00Z.
describe('AC1 Recent Security Alerts: the 6 most recent alerts newest first, with badge, title and "source · asset · time", and "5 awaiting acknowledgement"', () => {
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

  it('AC1.1 the dashboard has a "Recent Security Alerts" panel, subtitle "Latest events from monitoring sources"', async () => {
    await openDashboard(app, setupError);
    expect(await inPanel(app.page, PANEL, `return text(panel.querySelector('.panel-subtitle'));`)).toBe(
      'Latest events from monitoring sources',
    );
  }, 60000);

  it('AC1.2 six alerts newest first, each with its title, severity badge and "source · asset · relative time"', async () => {
    await openDashboard(app, setupError);
    const panel = await readAlerts(app.page);
    expect(panel?.rows.map((r) => [r.title, r.severity, r.meta])).toEqual(ALERTS.map(([title, sev, meta]) => [title, sev, meta]));
    expect(panel.rows.map((r) => r.badge)).toEqual(ALERTS.map(([, sev]) => ['badge', `badge-${sev.toLowerCase()}`]));
  }, 60000);

  it('AC1.3 ALT-9908 shows "✔ Acknowledged" and is dimmed; the other five show an "Acknowledge" button', async () => {
    await openDashboard(app, setupError);
    const panel = await readAlerts(app.page);
    expect(panel?.rows.map((r) => [r.button, r.acked, r.dimmed, r.opacity])).toEqual(
      ALERTS.map(([, , , acked]) => (acked ? [null, '✔ Acknowledged', true, '0.65'] : ['Acknowledge', null, false, '1'])),
    );
  }, 60000);

  it('AC1.4 the panel header reads "5 awaiting acknowledgement"', async () => {
    await openDashboard(app, setupError);
    expect((await readAlerts(app.page))?.pending).toBe('5 awaiting acknowledgement');
  }, 60000);
});
