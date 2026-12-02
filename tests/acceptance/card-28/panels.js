// Card #28's helpers for the dashboard panels' acceptance tests. They open the built app at /dashboard in
// headless Chrome (card #36's helper, card #27's closeApp) and read the panels by their title, as Angular's
// markup names them (.panel, .panel-title, .panel-subtitle; #27's Panel component keeps those classes).
import { expect } from 'vitest';
import { openApp, closeApp } from '../card-27/dashboard.js';

export { openApp, closeApp };

// Colours as the browser reports them (getComputedStyle), named after Angular's palette.
export const RGB = {
  red: 'rgb(198, 40, 40)', // --sev-critical, SEVERITY_COLORS.Critical, SCORE_COLORS.poor
  orange: 'rgb(239, 108, 0)', // --sev-high, SEVERITY_COLORS.High
  yellow: 'rgb(242, 182, 0)', // --sev-medium, SEVERITY_COLORS.Medium
  green: 'rgb(46, 125, 50)', // --success, --sev-low, SEVERITY_COLORS.Low, SCORE_COLORS.good
  amber: 'rgb(224, 155, 0)', // SCORE_COLORS.fair
  teal: 'rgb(46, 196, 182)', // --accent, the Resolved series
  blue: 'rgb(63, 111, 181)', // the Detected series
};

// Opens /dashboard (optionally in a given time zone) and waits until the panels are drawn, or 10 s pass;
// the assertions then say what is missing.
export async function openDashboard(app, setupError, timezoneId) {
  expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
  if (timezoneId) await app.page.send('Emulation.setTimezoneOverride', { timezoneId });
  await app.page.goto(`${app.url}/dashboard`);
  await app.page.waitFor(`document.querySelectorAll('.panel').length >= 5`).catch(() => {});
}

// A JavaScript expression for the .panel whose title reads `title` (or null).
export const panelByTitle = (title) =>
  `([...document.querySelectorAll('.panel')].find((p) => p.querySelector('.panel-title')?.textContent.trim() === ${JSON.stringify(title)}) ?? null)`;

// Runs `body` in the page with `panel` bound to the panel titled `title`; null when there is no such panel.
export function inPanel(page, title, body) {
  return page.eval(`(() => { const panel = ${panelByTitle(title)}; if (!panel) return null;
    const text = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : null;
    const color = (el) => el ? getComputedStyle(el).color : null;
    const bg = (el) => el ? getComputedStyle(el).backgroundColor : null;
    ${body} })()`);
}
