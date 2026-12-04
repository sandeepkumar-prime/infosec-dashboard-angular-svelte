import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, typeSearch, choose, readIds, EXPORT_BUTTON, SEVERITY } from './export.js';

// The button as in Angular reports.component.html:6: <button type="button" class="btn btn-primary">⭳ Export CSV</button>
// as the page header's second child, to the right of the title block, and never disabled.
const readButton = (page) =>
  page.eval(`(() => { const b = ${EXPORT_BUTTON}; if (!b) return null;
    const title = document.querySelector('.page-header .page-title');
    const cs = getComputedStyle(b); const r = b.getBoundingClientRect(); const t = title?.getBoundingClientRect();
    const header = document.querySelector('.page-header').getBoundingClientRect();
    return {
      text: b.textContent.trim(), type: b.getAttribute('type'), disabled: b.disabled,
      classes: [...b.classList].filter((c) => c.startsWith('btn')).sort(),
      background: cs.backgroundColor, color: cs.color,
      rightOfTitle: !!t && r.left >= t.right, atHeaderRight: Math.abs(header.right - r.right) <= 1,
      headerChild: b.parentElement === document.querySelector('.page-header'),
    }; })()`);

describe('AC6 the button reads "⭳ Export CSV", has the primary style, sits at the right of the page title and is always enabled', () => {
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

  it('AC6.1 one "⭳ Export CSV" button of type button with the primary style (dark navy, white text)', async () => {
    await openAt(app, setupError);
    const count = await app.page.eval(`[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === '⭳ Export CSV').length`);
    expect(count).toBe(1);
    const b = await readButton(app.page);
    expect(b && [b.text, b.type, b.classes, b.background, b.color]).toEqual([
      '⭳ Export CSV', 'button', ['btn', 'btn-primary'], 'rgb(11, 37, 69)', 'rgb(255, 255, 255)',
    ]);
  }, 60000);

  it('AC6.2 it sits in the page header at the right of the page title', async () => {
    await openAt(app, setupError);
    const b = await readButton(app.page);
    expect(b && [b.headerChild, b.rightOfTitle, b.atHeaderRight]).toEqual([true, true, true]);
  }, 60000);

  it('AC6.3 it is enabled with all rows, with a filter, and with no rows', async () => {
    await openAt(app, setupError);
    expect((await readButton(app.page))?.disabled).toBe(false);
    await choose(app.page, SEVERITY, 'Critical');
    expect((await readButton(app.page))?.disabled).toBe(false);
    await openAt(app, setupError);
    await typeSearch(app.page, 'zzz');
    expect(await readIds(app.page)).toEqual([]);
    expect((await readButton(app.page))?.disabled).toBe(false);
  }, 60000);
});
