// Card #31's helpers for the filter bar's acceptance tests. They open the built app in headless Chrome (card #36's
// helper through card #30's) and drive the filter bar as Angular's markup names it: input#search with a
// button.clear (aria-label "Clear search"), select#severity, select#status, input[name="overdueOnly"] and the
// "Reset filters" button. Rows and the result count are read from the findings table (card #30).
import { expect } from 'vitest';
import { openApp, closeApp, readIds } from '../card-30/reports.js';

export { openApp, closeApp, readIds };

export const SEARCH = '#search';
export const SEVERITY = '#severity';
export const STATUS = '#status';
export const OVERDUE = 'input[name="overdueOnly"]';
export const CLEAR = 'button.clear';

const settle = (ms = 300) => new Promise((ok) => setTimeout(ok, ms));

// Opens `path` (default /reports) as a fresh load and waits until the table has rows and the filter bar is
// drawn, or 10 s pass; the assertions then say what is missing.
export async function openAt(app, setupError, path = '/reports') {
  expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
  await app.page.goto(`${app.url}${path}`);
  await app.page.waitFor(`document.querySelectorAll('table.findings-table tbody tr').length >= 1`).catch(() => {});
  await app.page.waitFor(`document.querySelector(${JSON.stringify(SEARCH)})`, 3000).catch(() => {});
  await settle();
}

// "Showing N of 30 findings", white space made single.
export function resultCount(page) {
  return page.eval(`document.querySelector('.result-count')?.textContent.replace(/\\s+/g, ' ').trim() ?? null`);
}

// The text of the empty-state cell, or null.
export function emptyState(page) {
  return page.eval(`document.querySelector('table.findings-table td.empty-state')?.textContent.trim() ?? null`);
}

// A real mouse click at the centre of the element a JavaScript expression returns, scrolled into view first
// (a click outside the 1280x800 window reaches nothing, as for a person who has not scrolled).
export async function clickAt(page, expression) {
  expect(await page.eval(`!!(${expression})`), `an element for ${expression}`).toBe(true);
  const box = await page.waitFor(
    `(() => { const el = ${expression}; if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`,
    5000,
  );
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
  await settle();
}

// Clicks into the search box and types `text` as a person would (one input event per character).
// Fails at once when there is no search box, so a missing filter bar fails fast.
export async function typeSearch(page, text) {
  expect(await page.eval(`!!document.querySelector(${JSON.stringify(SEARCH)})`), 'the search box input#search').toBe(true);
  await page.click(SEARCH);
  for (const ch of text) await page.send('Input.insertText', { text: ch });
  await settle();
}

// Presses a key that types a character (for example "/") on whatever has focus.
export async function pressKey(page, key, code) {
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text: key, unmodifiedText: key });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
  await settle();
}

// Picks an option of a select as the browser does when a person chooses one: the value changes, then
// "input" and "change" fire. Fails if the select or the option is missing.
export async function choose(page, selector, value) {
  const ok = await page.eval(`(() => { const s = document.querySelector(${JSON.stringify(selector)});
    if (!s || ![...s.options].some((o) => o.value === ${JSON.stringify(value)})) return false;
    s.focus(); s.value = ${JSON.stringify(value)};
    s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
    return true; })()`);
  expect(ok, `${selector} has an option ${value}`).toBe(true);
  await settle();
}

// The filter bar as shown: search text, the two selects' values and the selected option's text, the
// checkbox, whether × shows and whether Reset is disabled. null when the bar is missing.
export function readFilterBar(page) {
  return page.eval(`(() => { const q = (s) => document.querySelector(s);
    if (!q(${JSON.stringify(SEARCH)})) return null;
    const sel = (s) => q(s) ? { value: q(s).value, text: q(s).selectedOptions[0]?.textContent.trim() ?? null } : null;
    const reset = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Reset filters');
    return {
      search: q(${JSON.stringify(SEARCH)}).value,
      severity: sel(${JSON.stringify(SEVERITY)}),
      status: sel(${JSON.stringify(STATUS)}),
      overdueOnly: q(${JSON.stringify(OVERDUE)})?.checked ?? null,
      clearShown: !!q(${JSON.stringify(SEARCH)}).parentElement?.querySelector(${JSON.stringify(CLEAR)}),
      resetDisabled: reset ? reset.disabled : null,
    }; })()`);
}

export const RESET_BUTTON = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Reset filters')`;

// The address's path and query.
export function address(page) {
  return page.eval('location.pathname + location.search');
}
