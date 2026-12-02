import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, inPanel, RGB } from './panels.js';

// Scenario B12. Coverage = monitored / total, shown to one decimal; below the 95% target the percent is orange
// (--sev-high) and so is the bar; otherwise the percent is green (--success) and the bar teal (--accent).
const ASSETS = [
  ['Workstations', '2,104 / 2,180', '96.5%', 2104 / 2180],
  ['Cloud Workloads', '512 / 538', '95.2%', 512 / 538],
  ['Servers', '409 / 412', '99.3%', 409 / 412],
  ['Network Devices', '139 / 146', '95.2%', 139 / 146],
  ['Applications', '81 / 87', '93.1%', 81 / 87],
  ['Databases', '64 / 64', '100.0%', 1],
];

describe('AC4 Asset Coverage: six categories with monitored / total and percent; Applications 93.1% in orange; the 95% target note', () => {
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

  // One entry per category: the smallest element holding a "n / m" count and a bar.
  const readRows = () =>
    inPanel(app.page, 'Asset Coverage', `
      const isRow = (e) => /\\d \\/ \\d/.test(e.innerText) && /%/.test(e.innerText)
        && [...e.querySelectorAll('*')].some((f) => f.children.length === 0 && bg(f) !== 'rgba(0, 0, 0, 0)');
      const rows = [...panel.querySelectorAll('*')].filter((e) => isRow(e) && ![...e.children].some(isRow));
      return rows.map((r) => {
        const all = [...r.querySelectorAll('*')];
        const pct = all.find((e) => /^\\d+\\.\\d%$/.test(text(e)) && e.children.length === 0);
        const fill = all.find((e) => e.children.length === 0 && e.getBoundingClientRect().height > 0
          && !['rgba(0, 0, 0, 0)', 'rgb(230, 235, 242)'].includes(bg(e)));
        return { text: text(r), pctColour: color(pct), fill: bg(fill),
          share: fill ? fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width : null };
      }); `);

  it('AC4.1 six categories with monitored / total and percent to one decimal (Applications 81 / 87 93.1%, Databases 64 / 64 100.0%)', async () => {
    await openDashboard(app, setupError);
    const rows = await readRows();
    expect(rows?.map((r) => r.text)).toEqual(ASSETS.map(([name, count, pct]) => `${name} ${count} ${pct}`));
  }, 60000);

  it('AC4.2 Applications is orange in text and bar; the others are green in text and teal in bar; bars fill to the coverage', async () => {
    await openDashboard(app, setupError);
    const rows = await readRows();
    expect(rows?.length).toBe(6);
    rows.forEach((r, i) => {
      const [name, , , share] = ASSETS[i];
      const below = share < 0.95;
      expect([name, r.pctColour, r.fill]).toEqual([name, below ? RGB.orange : RGB.green, below ? RGB.orange : RGB.teal]);
      expect(Math.abs(r.share - share), `${name}: bar filled to ${(share * 100).toFixed(1)}%`).toBeLessThan(0.01);
    });
  }, 60000);

  it('AC4.3 the 95% target note is shown', async () => {
    await openDashboard(app, setupError);
    const body = await inPanel(app.page, 'Asset Coverage', `return text(panel.querySelector('.panel-body'));`);
    expect(body).toContain('Target coverage: 95%. Categories below target are highlighted.');
  }, 60000);
});
