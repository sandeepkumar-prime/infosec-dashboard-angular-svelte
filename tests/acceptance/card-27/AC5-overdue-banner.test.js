import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard } from './dashboard.js';

// Scenario B6: open findings past their due date at the reference date 2026-11-18.
describe('AC5 the banner reads "4 open findings are past their remediation due date."', () => {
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

  it('AC5.1 the overdue banner reads "4 open findings are past their remediation due date."', async () => {
    await openDashboard(app, setupError);
    // The banner's message, without its "Review overdue findings" button (wired by card #31).
    const message = await app.page.eval(`(() => { const b = document.querySelector('.overdue-banner'); if (!b) return null;
      const c = b.cloneNode(true); c.querySelectorAll('button').forEach((x) => x.remove());
      return c.textContent.replace(/\\s+/g, ' ').trim(); })()`);
    expect(message).toBe('4 open findings are past their remediation due date.');
  }, 60000);
});
