import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenario A5: the Angular sidebar (core/layout/sidebar), routerLinkActive="active".
const LINKS = `[...document.querySelectorAll('.sidebar a.nav-link')].map((a) => ({
  href: a.getAttribute('href'),
  label: a.querySelector('.nav-label')?.textContent.trim() ?? null,
  description: a.querySelector('.nav-desc')?.textContent.trim() ?? null,
  active: a.classList.contains('active'),
}))`;

const expected = (activeHref) => [
  { href: '/dashboard', label: 'Security Dashboard', description: 'Posture overview', active: activeHref === '/dashboard' },
  { href: '/reports', label: 'Security Reports', description: 'Findings register', active: activeHref === '/reports' },
];

describe('AC3 the sidebar shows two links with descriptions, the current page highlighted', () => {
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

  async function linksAt(path) {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}${path}`);
    await app.page.waitFor(`document.querySelector('.sidebar a.nav-link.active')`).catch(() => {});
    return app.page.eval(LINKS);
  }

  it('AC3.1 on the Dashboard, both links show with their descriptions and Security Dashboard is highlighted', async () => {
    expect(await linksAt('/dashboard')).toEqual(expected('/dashboard'));
  }, 60000);

  it('AC3.2 on Reports, both links show with their descriptions and Security Reports is highlighted', async () => {
    expect(await linksAt('/reports')).toEqual(expected('/reports'));
  }, 60000);
});
