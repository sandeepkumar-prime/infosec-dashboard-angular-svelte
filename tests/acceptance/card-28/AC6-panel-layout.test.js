import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { openApp, closeApp, openDashboard } from './panels.js';

// Angular's dashboard (dashboard.component.html lines 45-95): below the KPI row, a two-column charts row, a
// wide domains row (its second panel, the alerts, comes with card #29), then a two-column assets and incidents
// row, each panel in the shared panel with its title and subtitle. The charts are CSS, not a chart library.
const ROWS = [
  { grid: 'grid-2', panels: [['Risk Distribution', 'Open findings by severity'], ['Findings Trend', 'Detected vs. resolved, last 6 months']] },
  { grid: 'grid-wide', panels: [['Security Domain Overview', 'Control compliance score by domain'],
    ['Recent Security Alerts', 'Latest events from monitoring sources']] }, // second panel added by card #29 (the person's answer A)
  { grid: 'grid-2', panels: [['Asset Coverage', 'Monitored assets by category'], ['Active Security Incidents', '5 incidents not closed']] },
];

// The dependencies before this card (package.json at 37b6b3c). A chart library would be a new one.
const DEPENDENCIES = [
  '@sveltejs/adapter-static',
  '@sveltejs/kit',
  '@sveltejs/vite-plugin-svelte',
  'jsdom',
  'svelte',
  'svelte-check',
  'typescript',
  'vite',
  'vitest',
  'yaml',
];

describe("AC6 the panels sit in Angular's three rows inside the shared panel with Angular's titles and subtitles; no chart library", () => {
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

  it('AC6.1 three rows after the KPI row: charts (two columns), domains (wide), assets and incidents (two columns), with these titles and subtitles', async () => {
    await openDashboard(app, setupError);
    const rows = await app.page.eval(`[...document.querySelectorAll('.grid')]
      .filter((g) => g.querySelector('.panel'))
      .map((g) => ({ grid: ['grid-2', 'grid-wide'].find((c) => g.classList.contains(c)) ?? null,
        panels: [...g.querySelectorAll('.panel')].map((p) => [
          p.querySelector('.panel-title')?.textContent.trim() ?? null,
          p.querySelector('.panel-subtitle')?.textContent.trim() ?? null]) }))`);
    expect(rows).toEqual(ROWS);
  }, 60000);

  it('AC6.2 the rows come after the KPI row', async () => {
    await openDashboard(app, setupError);
    const after = await app.page.eval(`(() => { const kpi = document.querySelector('.kpi-grid'); const first = document.querySelector('.grid');
      return !!(kpi && first && (kpi.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING)); })()`);
    expect(after).toBe(true);
  }, 60000);

  it('AC6.3 no chart library: no canvas or svg in the panels, and no new dependency', async () => {
    await openDashboard(app, setupError);
    expect(await app.page.eval(`document.querySelectorAll('.panel').length`)).toBeGreaterThanOrEqual(5);
    expect(await app.page.eval(`document.querySelectorAll('.panel canvas, .panel svg').length`)).toBe(0);
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    expect(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).sort()).toEqual(DEPENDENCIES);
  }, 60000);
});
