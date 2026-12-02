import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenario A8: the sidebar links change the page in place, and each feature page loads its own code
// on first use, as Angular's lazy modules do.
const SCRIPTS = `performance.getEntriesByType('resource')
  .map((e) => new URL(e.name).pathname)
  .filter((p) => p.endsWith('.js'))`;
const settle = () => new Promise((ok) => setTimeout(ok, 1000));

describe('AC6 the sidebar links change the page without a full reload; each page is its own file', () => {
  let app;
  let setupError;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => app?.close());

  async function clickTo(href) {
    await app.page.click(`.sidebar a.nav-link[href="${href}"]`);
    await app.page.waitFor(`location.pathname === ${JSON.stringify(href)}`).catch(() => {});
  }

  it('AC6.1 clicking Security Reports, then Security Dashboard, changes the page without a full reload', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const { page } = app;
    await page.goto(`${app.url}/dashboard`);
    await page.waitFor(`document.querySelector('.sidebar a.nav-link')`).catch(() => {});
    // A full reload starts a new window and drops this marker.
    await page.eval(`window.__card36 = 'same document'`);

    await clickTo('/reports');
    expect(await page.path()).toBe('/reports');
    expect(await page.eval(`document.querySelector('.sidebar a.nav-link.active')?.getAttribute('href') ?? null`)).toBe('/reports');
    expect(await page.eval('window.__card36 ?? null')).toBe('same document');

    await clickTo('/dashboard');
    expect(await page.path()).toBe('/dashboard');
    expect(await page.eval('window.__card36 ?? null')).toBe('same document');
  }, 60000);

  it('AC6.2 each page loads its own script file when first opened from the other page', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const { page } = app;
    for (const [from, to] of [
      ['/dashboard', '/reports'],
      ['/reports', '/dashboard'],
    ]) {
      await page.goto(`${app.url}${from}`);
      await page.waitFor(`document.querySelector('.sidebar a.nav-link.active')`).catch(() => {});
      await settle();
      const before = new Set(await page.eval(SCRIPTS));
      await clickTo(to);
      await settle();
      expect(await page.path()).toBe(to);
      const added = (await page.eval(SCRIPTS)).filter((p) => !before.has(p));
      expect(
        added.some((p) => p.includes('/_app/immutable/nodes/')),
        `scripts first loaded on the way ${from} -> ${to}: ${JSON.stringify(added)}`,
      ).toBe(true);
    }
  }, 60000);
});
