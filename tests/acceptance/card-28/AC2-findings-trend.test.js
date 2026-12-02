import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel, RGB } from './panels.js';

// Scenario B8. Each bar carries Angular's tooltip "<series>: <value>" and shows its value; its height is the
// value over the largest value (51) of the plot's height. Net change = sum(detected - resolved) = +16.
const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const DETECTED = [42, 38, 51, 46, 33, 29];
const RESOLVED = [35, 40, 39, 44, 41, 24];

describe('AC2 Findings Trend: six groups Jun to Nov, Detected and Resolved bars, the legend, and the net change +16 in red', () => {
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

  const readBars = (series) =>
    inPanel(app.page, 'Findings Trend', `
      return [...panel.querySelectorAll('[title^="${series}: "]')].map((b) => ({
        title: b.getAttribute('title'), text: text(b), bg: bg(b), height: b.getBoundingClientRect().height })); `);

  it('AC2.1 the months Jun to Nov label six groups, in order', async () => {
    await openDashboard(app, setupError);
    const body = await inPanel(app.page, 'Findings Trend', `return text(panel.querySelector('.panel-body'));`);
    expect(body).toMatch(new RegExp(MONTHS.join('.*')));
  }, 60000);

  it('AC2.2 two bars a month: Detected 42/38/51/46/33/29 in blue, Resolved 35/40/39/44/41/24 in teal, each showing its value', async () => {
    await openDashboard(app, setupError);
    const detected = await readBars('Detected');
    const resolved = await readBars('Resolved');
    expect(detected?.map((b) => b.title)).toEqual(DETECTED.map((v) => `Detected: ${v}`));
    expect(resolved?.map((b) => b.title)).toEqual(RESOLVED.map((v) => `Resolved: ${v}`));
    expect(detected.map((b) => b.text)).toEqual(DETECTED.map(String));
    expect(resolved.map((b) => b.text)).toEqual(RESOLVED.map(String));
    expect(new Set(detected.map((b) => b.bg))).toEqual(new Set([RGB.blue]));
    expect(new Set(resolved.map((b) => b.bg))).toEqual(new Set([RGB.teal]));
  }, 60000);

  it('AC2.3 bar heights are in proportion to the largest value', async () => {
    await openDashboard(app, setupError);
    const bars = [...((await readBars('Detected')) ?? []), ...((await readBars('Resolved')) ?? [])];
    expect(bars.length).toBe(12);
    const tallest = Math.max(...bars.map((b) => b.height));
    expect(tallest).toBeGreaterThan(50);
    for (const b of bars) {
      const value = Number(b.title.split(': ')[1]);
      expect(Math.abs(b.height / tallest - value / 51), b.title).toBeLessThan(0.02);
    }
  }, 60000);

  it('AC2.4 the legend names Detected and Resolved with swatches in their colours', async () => {
    await openDashboard(app, setupError);
    const legend = await inPanel(app.page, 'Findings Trend', `
      const items = [...panel.querySelectorAll('*')].filter((e) => !e.hasAttribute('title') && ['Detected', 'Resolved'].includes(text(e)));
      return items.map((e) => ({ name: text(e), swatches: [...e.querySelectorAll('*')].map(bg) })); `);
    const byName = Object.fromEntries((legend ?? []).map((l) => [l.name, l.swatches]));
    expect(byName.Detected, 'a legend item "Detected"').toContain(RGB.blue);
    expect(byName.Resolved, 'a legend item "Resolved"').toContain(RGB.teal);
  }, 60000);

  it('AC2.5 "Net change over period: +16 findings", the "+16 findings" in red', async () => {
    await openDashboard(app, setupError);
    const net = await inPanel(app.page, 'Findings Trend', `
      const line = [...panel.querySelectorAll('*')].find((e) => /^Net change over period:/.test(text(e)) && e.children.length > 0);
      const value = line && [...line.querySelectorAll('*')].find((e) => text(e) === '+16 findings');
      return { line: text(line), color: color(value) }; `);
    expect(net?.line).toBe('Net change over period: +16 findings');
    expect(net.color).toBe(RGB.red);
  }, 60000);
});
