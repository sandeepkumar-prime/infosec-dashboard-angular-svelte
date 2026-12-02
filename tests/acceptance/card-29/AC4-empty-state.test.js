import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readAlerts, acknowledge, toggleFilter, ALERTS } from './alerts.js';

// Scenario C7.
const PENDING = ALERTS.filter(([, , , acked]) => !acked).map(([title]) => title);

describe('AC4 with all 5 pending alerts acknowledged and "Unacknowledged only" ticked, the panel reads "No unacknowledged alerts. 🎉"', () => {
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

  async function acknowledgeAll() {
    for (const [i, title] of PENDING.entries()) {
      await acknowledge(app.page, title);
      await app.page
        .waitFor(`document.querySelector('.pending')?.textContent.trim().startsWith('${PENDING.length - i - 1} ')`, 3000)
        .catch(() => {});
    }
  }

  it('AC4.1 the empty state "No unacknowledged alerts. 🎉" shows in place of the list', async () => {
    await openDashboard(app, setupError);
    await acknowledgeAll();
    expect((await readAlerts(app.page))?.pending).toBe('0 awaiting acknowledgement');
    await toggleFilter(app.page);
    await app.page.waitFor(`document.querySelector('.empty-state')`, 3000).catch(() => {});
    const panel = await readAlerts(app.page);
    expect(panel?.empty).toBe('No unacknowledged alerts. 🎉');
    expect(panel.rows).toEqual([]);
  }, 90000);

  it('AC4.2 before the box is ticked there is no empty state, and all 6 show as "✔ Acknowledged"', async () => {
    await openDashboard(app, setupError);
    await acknowledgeAll();
    const panel = await readAlerts(app.page);
    expect(panel?.empty).toBeNull();
    expect(panel.rows.map((r) => [r.title, r.acked])).toEqual(ALERTS.map(([title]) => [title, '✔ Acknowledged']));
  }, 90000);
});
