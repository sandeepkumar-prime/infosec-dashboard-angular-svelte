import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, readCard } from './dashboard.js';

// Scenario B3: open findings (status Open or In Progress) by severity in the mock data.
describe('AC3 the Critical, High, Medium and Low Risks cards show 4, 6, 7 and 4 open findings', () => {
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

  it('AC3.1 Critical Risks 4, High Risks 6, Medium Risks 7, Low Risks 4, each captioned "Open findings"', async () => {
    await openDashboard(app, setupError);
    const shown = {};
    for (const label of ['Critical Risks', 'High Risks', 'Medium Risks', 'Low Risks']) {
      shown[label] = await readCard(app.page, label);
    }
    expect(shown).toEqual({
      'Critical Risks': { value: '4', caption: 'Open findings' },
      'High Risks': { value: '6', caption: 'Open findings' },
      'Medium Risks': { value: '7', caption: 'Open findings' },
      'Low Risks': { value: '4', caption: 'Open findings' },
    });
  }, 60000);
});
