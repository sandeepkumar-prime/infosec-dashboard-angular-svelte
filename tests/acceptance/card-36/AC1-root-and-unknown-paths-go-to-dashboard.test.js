import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenarios A2 and A3: '' and '**' redirect to /dashboard in the Angular app.
const ON_DASHBOARD = `location.pathname === '/dashboard'
  && document.querySelector('.sidebar a.nav-link.active')?.getAttribute('href') === '/dashboard'`;

describe('AC1 opening / or an unknown path shows the Dashboard page at /dashboard', () => {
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

  async function landsOnDashboard(path) {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}${path}`);
    await app.page.waitFor(ON_DASHBOARD).catch(() => {});
    expect(await app.page.path()).toBe('/dashboard');
    expect(await app.page.eval(`document.querySelector('.sidebar a.nav-link.active')?.getAttribute('href') ?? null`)).toBe(
      '/dashboard',
    );
  }

  it('AC1.1 opening / shows the Dashboard page at /dashboard', () => landsOnDashboard('/'), 60000);

  it('AC1.2 opening /does-not-exist shows the Dashboard page at /dashboard', () => landsOnDashboard('/does-not-exist'), 60000);

  it('AC1.3 opening a deeper unknown path, /no/such/page, shows the Dashboard page at /dashboard', () =>
    landsOnDashboard('/no/such/page'), 60000);
});
