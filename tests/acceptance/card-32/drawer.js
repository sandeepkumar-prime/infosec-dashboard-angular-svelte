// Card #32's helpers for the finding detail drawer's acceptance tests. They open the built app in headless
// Chrome (card #36's helper through cards #30 and #31) and read the drawer as Angular's markup names it
// (features/reports/components/finding-detail): div.backdrop, aside.drawer[role=dialog][aria-label="Finding
// details"], .drawer-id, .drawer-title, .drawer-badges (.badge, .status, .due), button.close-btn ("×",
// aria-label "Close"), dl.facts (dt/dd), the sections' h3 and p, select#status-select, textarea#comment, .error,
// .counter, the "Update status" button and ol.timeline (.tl-head .status, .tl-date, .tl-comment, .tl-by).
import { expect } from 'vitest';
import { openApp, closeApp, readIds, clickAt, choose, readFilterBar, typeSearch, address } from '../card-31/filters.js';

export { openApp, closeApp, readIds, clickAt, choose, readFilterBar, typeSearch, address };

export const DRAWER = 'aside.drawer';
export const BACKDROP = '.backdrop';
export const STATUS_SELECT = '#status-select';
export const COMMENT = '#comment';
export const UPDATE_BUTTON = `[...document.querySelectorAll('${DRAWER} button')].find((b) => b.textContent.trim() === 'Update status') ?? null`;
export const CLOSE_BUTTON = `document.querySelector('${DRAWER} button.close-btn')`;

export const settle = (ms = 300) => new Promise((ok) => setTimeout(ok, ms));

// The row of the findings table whose ID cell reads `id`, as a JavaScript expression (or null).
export const rowById = (id) =>
  `[...document.querySelectorAll('table.findings-table tbody tr.sev-row')].find((tr) => tr.querySelector('td')?.innerText.trim() === ${JSON.stringify(id)}) ?? null`;

// Opens `path` as a fresh load (optionally in a time zone) and waits until the table has rows and, for a
// /reports/<id> path, until the drawer is drawn, or the time passes; the assertions then say what is missing.
export async function openAt(app, setupError, path = '/reports', timezoneId) {
  expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
  if (timezoneId) await app.page.send('Emulation.setTimezoneOverride', { timezoneId });
  await app.page.goto(`${app.url}${path}`);
  await app.page.waitFor(`document.querySelectorAll('table.findings-table tbody tr').length >= 1`).catch(() => {});
  if (/^\/reports\/[^/?]+/.test(path)) await app.page.waitFor(`document.querySelector('${DRAWER}')`, 5000).catch(() => {});
  await settle();
}

// Marks the window, so a later read can tell that no full page load happened since.
export const markWindow = (page) => page.eval(`window.__card32 = 'same document'`);
export const sameWindow = (page) => page.eval(`window.__card32 ?? null`);

// Clicks the row of finding `id` and waits for the drawer.
export async function clickRow(page, id) {
  await clickAt(page, `(${rowById(id)})?.querySelector('td')`);
  await page.waitFor(`document.querySelector('${DRAWER}')`, 5000).catch(() => {});
  await settle();
}

// The drawer as shown, or null when there is none.
export function readDrawer(page) {
  return page.eval(`(() => {
    const d = document.querySelector('${DRAWER}'); if (!d) return null;
    const text = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : null;
    const q = (s) => d.querySelector(s);
    const facts = {};
    for (const div of d.querySelectorAll('dl.facts > div')) facts[text(div.querySelector('dt'))] = text(div.querySelector('dd'));
    const section = (title) => {
      // Capitals ignored: Angular's CSS shows the headings in upper case (the person's answer, 2026-12-03).
      const h = [...d.querySelectorAll('h3')].find((x) => text(x)?.toLowerCase() === title.toLowerCase());
      return h ? text(h.parentElement.querySelector('p')) : null;
    };
    const due = q('.drawer-badges .due');
    return {
      role: d.getAttribute('role'),
      label: d.getAttribute('aria-label'),
      id: text(q('.drawer-id')),
      title: text(q('.drawer-title')),
      severity: text(q('.drawer-badges .badge')),
      status: text(q('.drawer-badges .status')),
      due: text(due),
      dueOverdue: due ? due.classList.contains('overdue') : null,
      dueColor: due ? getComputedStyle(due).color : null,
      close: q('button.close-btn') ? { text: text(q('button.close-btn')), label: q('button.close-btn').getAttribute('aria-label') } : null,
      facts,
      description: section('Description'),
      remediation: section('Recommended Remediation'),
      history: [...d.querySelectorAll('ol.timeline > li')].map((li) => ({
        status: text(li.querySelector('.tl-head .status')),
        date: text(li.querySelector('.tl-date')),
        comment: text(li.querySelector('.tl-comment')),
        by: text(li.querySelector('.tl-by')),
      })),
      body: text(q('.drawer-body')),
    };
  })()`);
}

// Where the drawer and the backdrop sit in the window, and their colours.
export function readLayout(page) {
  return page.eval(`(() => {
    const d = document.querySelector('${DRAWER}'); const b = document.querySelector('${BACKDROP}');
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, position: cs.position, zIndex: Number(cs.zIndex), background: cs.backgroundColor }; };
    return { window: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }, drawer: box(d), backdrop: box(b) };
  })()`);
}

// The IDs of the rows with the `selected` class, and the background of each.
export function readSelected(page) {
  return page.eval(`[...document.querySelectorAll('table.findings-table tbody tr.sev-row.selected')].map((tr) => ({
    id: tr.querySelector('td')?.innerText.trim(), background: getComputedStyle(tr).backgroundColor }))`);
}

// The status form as shown: the select's value and options, the comment, the visible errors, the counter
// and whether "Update status" is disabled. null when there is no form.
export function readForm(page) {
  return page.eval(`(() => {
    const d = document.querySelector('${DRAWER}'); if (!d) return null;
    const sel = d.querySelector('${STATUS_SELECT}'); const ta = d.querySelector('${COMMENT}');
    if (!sel || !ta) return null;
    const btn = ${UPDATE_BUTTON};
    return {
      status: sel.value,
      options: [...sel.options].map((o) => o.textContent.trim()),
      comment: ta.value,
      maxLength: ta.maxLength,
      errors: [...d.querySelectorAll('.update .error')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).filter(Boolean),
      counter: d.querySelector('.update .counter')?.innerText.trim() ?? null,
      disabled: btn ? btn.disabled : null,
    };
  })()`);
}

// Clicks into the comment box and types `text` as a person would (one input event per character).
export async function typeComment(page, text) {
  expect(await page.eval(`!!document.querySelector('${DRAWER} ${COMMENT}')`), 'the comment box textarea#comment').toBe(true);
  await clickAt(page, `document.querySelector('${DRAWER} ${COMMENT}')`);
  for (const ch of text) await page.send('Input.insertText', { text: ch });
  await settle();
}

// Pastes `text` into the comment box at once (one input event), as a person pasting would.
export async function pasteComment(page, text) {
  await clickAt(page, `document.querySelector('${DRAWER} ${COMMENT}')`);
  await page.send('Input.insertText', { text });
  await settle();
}

// Presses a key with no character (Escape, Backspace) on whatever has focus.
export async function pressKey(page, key, keyCode) {
  const base = { key, code: key, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  await settle(100);
}

// Selects all of the comment and deletes it with Backspace, as a person clearing the box would.
export async function clearComment(page) {
  await page.eval(`(() => { const t = document.querySelector('${DRAWER} ${COMMENT}'); t.focus(); t.select(); })()`);
  await pressKey(page, 'Backspace', 8);
  await settle();
}

// A real mouse click at a point of the window.
export async function clickPoint(page, x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  await settle();
}
