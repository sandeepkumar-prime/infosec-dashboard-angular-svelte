import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from './browser.js';

// Scenario A4: the Angular header (core/layout/header) with the default app config.
const textOf = (selector) =>
  `document.querySelector(${JSON.stringify(`.header ${selector}`)})?.textContent.replace(/\\s+/g, ' ').trim() ?? null`;

describe('AC2 the header shows the app name, organisation, data date, avatar and user', () => {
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

  async function openDashboard() {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}/dashboard`);
    await app.page.waitFor(`document.querySelector('.header')`).catch(() => {});
  }

  it('AC2.1 the header shows "SecureScope 360" and "Northwind Global Services"', async () => {
    await openDashboard();
    expect(await app.page.eval(textOf('.brand-name'))).toBe('SecureScope 360');
    expect(await app.page.eval(textOf('.brand-org'))).toBe('Northwind Global Services');
  }, 60000);

  it('AC2.2 the header shows "Data as of 18 Nov 2026, 09:00 UTC"', async () => {
    await openDashboard();
    expect(await app.page.eval(textOf('.as-of'))).toBe('Data as of 18 Nov 2026, 09:00 UTC');
  }, 60000);

  it('AC2.3 the header shows the avatar "SA" and "Security Analyst"', async () => {
    await openDashboard();
    expect(await app.page.eval(textOf('.avatar'))).toBe('SA');
    expect(await app.page.eval(textOf('.user-name'))).toBe('Security Analyst');
  }, 60000);

  it('AC2.4 the header has the menu button "Toggle navigation"', async () => {
    await openDashboard();
    expect(await app.page.eval(`document.querySelector('.header button')?.getAttribute('aria-label') ?? null`)).toBe(
      'Toggle navigation',
    );
  }, 60000);
});
