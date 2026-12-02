// Card #27's helpers for the dashboard's acceptance tests: open the built app at /dashboard in headless
// Chrome (card #36's helper) and read the KPI cards by their label, as Angular's markup names them
// (.stat-card, .stat-label, .stat-value, .stat-caption).
import { expect } from 'vitest';
import { openApp } from '../card-36/browser.js';

export { openApp };

// Closes the app (nothing when setup failed). Card #36's close() now waits for Chrome to exit before it
// removes the profile (card #42), so no retry is needed here; the name stays for the tests that import it.
export function closeApp(app) {
  return app?.close();
}

// Opens /dashboard and waits until the KPI cards are drawn (or 10 s pass; the assertions then say what is missing).
export async function openDashboard(app, setupError) {
  expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
  await app.page.goto(`${app.url}/dashboard`);
  await app.page.waitFor(`document.querySelectorAll('.stat-card').length >= 7`).catch(() => {});
}

// The text of an element, with runs of white space made one space and trimmed; null when it is missing.
export const normalised = (expr) => `(${expr})?.textContent.replace(/\\s+/g, ' ').trim() ?? null`;

// A JavaScript expression for the .stat-card whose label reads `label` (or null).
export const cardByLabel = (label) =>
  `[...document.querySelectorAll('.stat-card')].find((c) => c.querySelector('.stat-label')?.textContent.trim() === ${JSON.stringify(label)}) ?? null`;

// { value, caption } of the KPI card labelled `label`, as shown; null when there is no such card.
export function readCard(page, label) {
  return page.eval(`(() => { const c = ${cardByLabel(label)}; if (!c) return null;
    const t = (s) => c.querySelector(s)?.textContent.replace(/\\s+/g, ' ').trim() ?? null;
    return { value: t('.stat-value'), caption: t('.stat-caption') }; })()`);
}
