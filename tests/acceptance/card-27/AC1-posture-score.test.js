import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openDashboard, normalised } from './dashboard.js';

// Scenario B1. Amber is Angular's SCORE_COLORS.fair, #e09b00 (scores 65-79), set as the score's text colour.
describe('AC1 the Dashboard shows "Security Posture Score" 75/100, the 75 in amber', () => {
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

  it('AC1.1 the posture block reads "Security Posture Score" and "75/100"', async () => {
    await openDashboard(app, setupError);
    expect(await app.page.eval(normalised(`document.querySelector('.posture .posture-label')`))).toBe('Security Posture Score');
    const value = await app.page.eval(normalised(`document.querySelector('.posture .posture-value')`));
    expect(value?.replace(/\s/g, '')).toBe('75/100');
  }, 60000);

  it('AC1.2 the 75 is amber, rgb(224, 155, 0), and the "/100" is not coloured with it', async () => {
    await openDashboard(app, setupError);
    const score = await app.page.eval(`(() => {
      const el = [...document.querySelectorAll('.posture .posture-value *')].find((e) => e.textContent.trim() === '75');
      return el ? { color: getComputedStyle(el).color } : null; })()`);
    expect(score, 'an element in .posture-value holding just "75"').not.toBeNull();
    expect(score.color).toBe('rgb(224, 155, 0)');
    const small = await app.page.eval(`(() => { const el = [...document.querySelectorAll('.posture .posture-value *')]
      .find((e) => e.textContent.trim() === '/100'); return el ? getComputedStyle(el).color : null; })()`);
    expect(small).not.toBe('rgb(224, 155, 0)');
  }, 60000);
});
