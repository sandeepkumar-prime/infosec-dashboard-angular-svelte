import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenario A6: ☰ toggles the sidebar between full width and icons only (Angular: .sidebar.collapsed hides .nav-text).
const STATE = `(() => {
  const nav = document.querySelector('.sidebar');
  if (!nav) return null;
  const shown = (el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  const links = [...nav.querySelectorAll('a.nav-link')];
  return {
    collapsed: nav.classList.contains('collapsed'),
    width: Math.round(nav.getBoundingClientRect().width),
    labelsShown: links.map((a) => { const t = a.querySelector('.nav-label'); return !!t && shown(t); }),
    iconsShown: links.map((a) => { const i = a.querySelector('.nav-icon'); return !!i && shown(i); }),
    titles: links.map((a) => a.getAttribute('title')),
  };
})()`;

describe('AC4 the sidebar starts expanded; ☰ collapses it to icons only, and again expands it', () => {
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

  it('AC4.1 the sidebar starts expanded, collapses to icons on one click of ☰ and expands on the next', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const { page } = app;
    await page.goto(`${app.url}/dashboard`);
    await page.waitFor(`document.querySelector('.sidebar a.nav-link')`).catch(() => {});

    const start = await page.eval(STATE);
    expect(start).toMatchObject({
      collapsed: false,
      labelsShown: [true, true],
      iconsShown: [true, true],
      titles: [null, null],
    });

    await page.click('.header .menu-btn');
    await page.waitFor(`document.querySelector('.sidebar.collapsed')`).catch(() => {});
    await new Promise((ok) => setTimeout(ok, 400)); // the width transition (0.2s) ends
    const collapsed = await page.eval(STATE);
    expect(collapsed).toMatchObject({
      collapsed: true,
      labelsShown: [false, false],
      iconsShown: [true, true],
      titles: ['Security Dashboard', 'Security Reports'],
    });
    expect(collapsed.width).toBeLessThan(start.width);

    await page.click('.header .menu-btn');
    await page.waitFor(`!document.querySelector('.sidebar.collapsed')`).catch(() => {});
    await new Promise((ok) => setTimeout(ok, 400));
    const again = await page.eval(STATE);
    expect(again).toEqual(start);
  }, 60000);
});
