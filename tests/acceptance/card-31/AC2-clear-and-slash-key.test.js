import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, typeSearch, pressKey, clickAt, readIds, readFilterBar, SEARCH, CLEAR } from './filters.js';

// Scenarios D8 and D9. The × button shows only while the search box has text; it clears the search and keeps
// focus in the box. "/" outside a text field focuses the search box; inside a field it types normally.
const ACTIVE_ID = `document.activeElement?.id ?? null`;

describe('AC2 the × button clears the search and keeps focus; "/" focuses the search box', () => {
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

  it('AC2.1 × is hidden while the search box is empty and shows once it has text', async () => {
    await openAt(app, setupError);
    expect((await readFilterBar(app.page))?.clearShown).toBe(false);
    await typeSearch(app.page, 'sql');
    expect((await readFilterBar(app.page))?.clearShown).toBe(true);
  }, 60000);

  it('AC2.2 clicking × clears the search, shows 30 rows, keeps focus in the box and hides ×', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'sql');
    expect(await readIds(app.page)).toEqual(['F-1005']);
    await clickAt(app.page, `document.querySelector(${JSON.stringify(SEARCH)})?.parentElement?.querySelector(${JSON.stringify(CLEAR)})`);
    const bar = await readFilterBar(app.page);
    expect(bar?.search).toBe('');
    expect(bar?.clearShown).toBe(false);
    expect((await readIds(app.page))?.length).toBe(30);
    expect(await app.page.eval(ACTIVE_ID)).toBe('search');
  }, 60000);

  it('AC2.3 "/" pressed on the page (no field focused) focuses the search box and types nothing', async () => {
    await openAt(app, setupError);
    await app.page.eval(`document.activeElement?.blur(); document.body.focus(); true`);
    expect(await app.page.eval(ACTIVE_ID)).not.toBe('search');
    await pressKey(app.page, '/', 'Slash');
    expect(await app.page.eval(ACTIVE_ID)).toBe('search');
    expect((await readFilterBar(app.page))?.search).toBe('');
    expect((await readIds(app.page))?.length).toBe(30);
  }, 60000);

  it('AC2.4 "/" typed in the search box types a slash', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'a');
    await pressKey(app.page, '/', 'Slash');
    expect((await readFilterBar(app.page))?.search).toBe('a/');
    expect(await app.page.eval(ACTIVE_ID)).toBe('search');
  }, 60000);
});
