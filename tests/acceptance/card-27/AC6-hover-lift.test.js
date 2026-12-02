import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, cardByLabel } from './dashboard.js';

// Scenario C9. The mouse is moved over each card in headless Chrome (a real hover); after the 0.15 s
// transition the card's computed transform is read. A lift is a negative vertical translation.
const CLICKABLE = ['Critical Risks', 'High Risks', 'Medium Risks', 'Low Risks', 'Resolved Issues'];
const NOT_CLICKABLE = ['Total Assets Monitored', 'Open Incidents'];

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

// The vertical translation in px of the card's computed transform while the mouse is over it (0 for none).
async function liftWhenHovered(page, label) {
  const box = await page.eval(`(() => { const c = ${cardByLabel(label)}; if (!c) return null;
    const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!box) return null;
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  await sleep(400);
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
  await sleep(400);
  const transform = await page.eval(`getComputedStyle(${cardByLabel(label)}).transform`);
  if (transform === 'none') return 0;
  const m = transform.match(/^matrix\(([^)]+)\)$/);
  return m ? Number(m[1].split(',')[5]) : NaN;
}

describe('AC6 hovering a clickable KPI card lifts it; Total Assets Monitored and Open Incidents do not react', () => {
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

  it('AC6.1 the four risk cards and Resolved Issues lift when hovered', async () => {
    await openDashboard(app, setupError);
    const lifts = {};
    for (const label of CLICKABLE) lifts[label] = await liftWhenHovered(app.page, label);
    for (const label of CLICKABLE) {
      expect(lifts[label], `${label}: ${JSON.stringify(lifts)}`).toBeLessThan(0);
    }
  }, 60000);

  it('AC6.2 Total Assets Monitored and Open Incidents do not move when hovered', async () => {
    await openDashboard(app, setupError);
    const lifts = {};
    for (const label of NOT_CLICKABLE) lifts[label] = await liftWhenHovered(app.page, label);
    expect(lifts).toEqual({ 'Total Assets Monitored': 0, 'Open Incidents': 0 });
  }, 60000);
});
