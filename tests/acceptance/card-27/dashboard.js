// Card #27's helpers for the dashboard's acceptance tests: open the built app at /dashboard in headless
// Chrome (card #36's helper) and read the KPI cards by their label, as Angular's markup names them
// (.stat-card, .stat-label, .stat-value, .stat-caption).
import { expect } from 'vitest';
import { openApp } from '../card-36/browser.js';

export { openApp };

// Closes the app. Card #36's close() kills Chrome and at once removes its profile folder; Chrome, still
// writing as it dies, can make that removal fail with ENOTEMPTY (seen in the pipeline). Chrome is dead by the
// next try, so close() is called again after a short wait. A real failure still throws after three tries.
export async function closeApp(app) {
  if (!app) return;
  for (let attempt = 1; ; attempt++) {
    try {
      app.close();
      return;
    } catch (e) {
      if (e?.code !== 'ENOTEMPTY' || attempt === 3) throw e;
      await new Promise((ok) => setTimeout(ok, 500));
    }
  }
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
