import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readCard } from './dashboard.js';

// Scenario B2: Angular's `number` and `percent:'1.1-1'` formats in en-US.
describe('AC2 the Total Assets Monitored card shows 3,309 with the caption "96.6% of 3,427 assets"', () => {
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

  it('AC2.1 the Total Assets Monitored card reads 3,309 and "96.6% of 3,427 assets"', async () => {
    await openDashboard(app, setupError);
    expect(await readCard(app.page, 'Total Assets Monitored')).toEqual({ value: '3,309', caption: '96.6% of 3,427 assets' });
  }, 60000);
});
