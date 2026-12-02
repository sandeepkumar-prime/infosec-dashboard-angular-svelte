import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readCard } from './dashboard.js';

// Scenarios B4 and B5.
describe('AC4 the Open Incidents card shows 5 and the Resolved Issues card shows 6', () => {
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

  it('AC4.1 the Open Incidents card reads 5', async () => {
    await openDashboard(app, setupError);
    expect((await readCard(app.page, 'Open Incidents'))?.value).toBe('5');
  }, 60000);

  it('AC4.2 the Resolved Issues card reads 6', async () => {
    await openDashboard(app, setupError);
    expect((await readCard(app.page, 'Resolved Issues'))?.value).toBe('6');
  }, 60000);
});
