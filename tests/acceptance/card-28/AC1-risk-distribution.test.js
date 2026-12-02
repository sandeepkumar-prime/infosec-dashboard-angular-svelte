import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel, RGB } from './panels.js';

// Scenario B7. The donut is a CSS conic-gradient (no chart library); 21 open findings split 4 : 6 : 7 : 4, so
// the segment boundaries fall at 19.05%, 47.62% and 80.95%. "OPEN RISKS" is how the label reads on screen.
describe('AC1 Risk Distribution: donut with 21 "OPEN RISKS", segments red, orange, yellow, green 4 : 6 : 7 : 4, and its legend', () => {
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

  it('AC1.1 the donut centre shows 21 and "OPEN RISKS"', async () => {
    await openDashboard(app, setupError);
    const centre = await inPanel(app.page, 'Risk Distribution', `
      const donut = [...panel.querySelectorAll('*')].find((e) => getComputedStyle(e).backgroundImage.startsWith('conic-gradient'));
      return donut ? text(donut) : 'no conic-gradient donut'; `);
    expect(centre).toBe('21 OPEN RISKS');
  }, 60000);

  it('AC1.2 the segments run red, orange, yellow, green in proportion 4 : 6 : 7 : 4', async () => {
    await openDashboard(app, setupError);
    const image = await inPanel(app.page, 'Risk Distribution', `
      const donut = [...panel.querySelectorAll('*')].find((e) => getComputedStyle(e).backgroundImage.startsWith('conic-gradient'));
      return donut ? getComputedStyle(donut).backgroundImage : null; `);
    expect(image, 'a conic-gradient donut in the Risk Distribution panel').toBeTruthy();
    const colours = image.match(/rgb\([^)]*\)/g).filter((c, i, all) => c !== all[i - 1]);
    expect(colours).toEqual([RGB.red, RGB.orange, RGB.yellow, RGB.green]);
    const stops = image.match(/[\d.]+%/g).map((s) => parseFloat(s));
    for (const boundary of [0, 19.05, 47.62, 80.95, 100]) {
      expect(stops.some((s) => Math.abs(s - boundary) < 0.01), `a stop at ${boundary}%`).toBe(true);
    }
  }, 60000);

  it('AC1.3 the legend reads Critical 4 19%, High 6 29%, Medium 7 33%, Low 4 19%, each with a swatch and a bar in its colour', async () => {
    await openDashboard(app, setupError);
    const rows = await inPanel(app.page, 'Risk Distribution', `
      return [...panel.querySelectorAll('li')].map((li) => ({
        text: text(li),
        bars: [...li.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().width > 0)
          .map((e) => ({ bg: bg(e), width: e.getBoundingClientRect().width, parent: e.parentElement.getBoundingClientRect().width })),
      })); `);
    expect(rows?.map((r) => r.text)).toEqual(['Critical 4 19%', 'High 6 29%', 'Medium 7 33%', 'Low 4 19%']);
    const expected = [
      [RGB.red, 4 / 21],
      [RGB.orange, 6 / 21],
      [RGB.yellow, 7 / 21],
      [RGB.green, 4 / 21],
    ];
    rows.forEach((row, i) => {
      const [colour, share] = expected[i];
      const painted = row.bars.filter((b) => b.bg === colour);
      expect(painted.length, `${row.text}: a swatch and a bar in ${colour}`).toBeGreaterThanOrEqual(2);
      // The bar: an element in that colour whose width is the severity's share of its track.
      expect(
        painted.some((b) => b.parent > 0 && Math.abs(b.width / b.parent - share) < 0.02),
        `${row.text}: a bar filled to ${(share * 100).toFixed(1)}% of its track`,
      ).toBe(true);
    });
  }, 60000);
});
