import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenario A7: "<route data.title> | <appName>" (Angular AppComponent).
const DASHBOARD = 'Security Dashboard | SecureScope 360';
const REPORTS = 'Security Reports | SecureScope 360';

describe('AC5 the tab title names the page and the app', () => {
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

  async function titleAt(path, want) {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}${path}`);
    await app.page.waitFor(`document.title === ${JSON.stringify(want)}`).catch(() => {});
    return app.page.eval('document.title');
  }

  it('AC5.1 the tab title on the Dashboard is "Security Dashboard | SecureScope 360"', async () => {
    expect(await titleAt('/dashboard', DASHBOARD)).toBe(DASHBOARD);
  }, 60000);

  it('AC5.2 the tab title on Reports is "Security Reports | SecureScope 360"', async () => {
    expect(await titleAt('/reports', REPORTS)).toBe(REPORTS);
  }, 60000);

  it('AC5.3 the tab title follows the page when moving between them with the sidebar links', async () => {
    await titleAt('/dashboard', DASHBOARD);
    await app.page.click('.sidebar a.nav-link[href="/reports"]');
    await app.page.waitFor(`document.title === ${JSON.stringify(REPORTS)}`).catch(() => {});
    expect(await app.page.eval('document.title')).toBe(REPORTS);
    await app.page.click('.sidebar a.nav-link[href="/dashboard"]');
    await app.page.waitFor(`document.title === ${JSON.stringify(DASHBOARD)}`).catch(() => {});
    expect(await app.page.eval('document.title')).toBe(DASHBOARD);
  }, 60000);
});
