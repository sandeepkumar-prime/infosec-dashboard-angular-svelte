import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readAlerts, readToasts, acknowledge, ALERTS, ALT_9921, TOAST_RGB } from './alerts.js';

// Scenario C5. Acknowledge on ALT-9921, the first and newest alert.
describe('AC2 Acknowledge on ALT-9921: "✔ Acknowledged", row dimmed, "4 awaiting acknowledgement", blue toast "Alert ALT-9921 acknowledged"', () => {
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

  it('AC2.1 the button becomes "✔ Acknowledged", the row is dimmed, and the other rows are unchanged', async () => {
    await openDashboard(app, setupError);
    await acknowledge(app.page, ALT_9921);
    await app.page.waitFor(`document.querySelector('.alert-item')?.classList.contains('acked')`, 3000).catch(() => {});
    const panel = await readAlerts(app.page);
    expect(panel?.rows.map((r) => [r.title, r.button, r.acked, r.dimmed, r.opacity])).toEqual(
      ALERTS.map(([title, , , acked], i) =>
        acked || i === 0 ? [title, null, '✔ Acknowledged', true, '0.65'] : [title, 'Acknowledge', null, false, '1'],
      ),
    );
  }, 60000);

  it('AC2.2 the header changes from "5" to "4 awaiting acknowledgement"', async () => {
    await openDashboard(app, setupError);
    expect((await readAlerts(app.page))?.pending).toBe('5 awaiting acknowledgement');
    await acknowledge(app.page, ALT_9921);
    await app.page.waitFor(`document.querySelector('.pending')?.textContent.trim().startsWith('4')`, 3000).catch(() => {});
    expect((await readAlerts(app.page)).pending).toBe('4 awaiting acknowledgement');
  }, 60000);

  it('AC2.3 one blue toast reads "Alert ALT-9921 acknowledged"', async () => {
    await openDashboard(app, setupError);
    await acknowledge(app.page, ALT_9921);
    await app.page.waitFor(`document.querySelectorAll('.toast').length > 0`, 3000).catch(() => {});
    const { toasts } = await readToasts(app.page);
    expect(toasts.map((t) => [t.message, t.types, t.background])).toEqual([
      ['Alert ALT-9921 acknowledged', ['toast-info'], TOAST_RGB.info],
    ]);
  }, 60000);
});
