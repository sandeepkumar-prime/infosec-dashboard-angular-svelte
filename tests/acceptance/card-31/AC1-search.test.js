import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, typeSearch, readIds, resultCount, emptyState } from './filters.js';

// Scenarios D4-D7 and D15 (Angular docs/MIGRATION_VALIDATION.md). Each case types into the search box of a
// freshly loaded /reports; the rows keep the default order (Severity ▼, then ID).
describe('AC1 search on /reports matches ID, title, asset, owner or domain, ignoring case', () => {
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

  it('AC1.1 "sql" shows only F-1005', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'sql');
    expect(await readIds(app.page)).toEqual(['F-1005']);
    expect(await resultCount(app.page)).toBe('Showing 1 of 30 findings');
  }, 60000);

  it('AC1.2 "PRIYA" shows 6 rows (case ignored)', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'PRIYA');
    expect((await readIds(app.page))?.length).toBe(6);
    expect(await resultCount(app.page)).toBe('Showing 6 of 30 findings');
  }, 60000);

  it('AC1.3 "web-app" shows F-1001, F-1011, F-1016, F-1029', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'web-app');
    expect(await readIds(app.page)).toEqual(['F-1001', 'F-1011', 'F-1016', 'F-1029']);
  }, 60000);

  it('AC1.4 "cloud" shows 5 rows (matches on domain)', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'cloud');
    expect((await readIds(app.page))?.length).toBe(5);
    expect(await resultCount(app.page)).toBe('Showing 5 of 30 findings');
  }, 60000);

  it('AC1.5 "zzz" shows "Showing 0 of 30 findings" and "No findings match the current filters."', async () => {
    await openAt(app, setupError);
    await typeSearch(app.page, 'zzz');
    expect(await readIds(app.page)).toEqual([]);
    expect(await resultCount(app.page)).toBe('Showing 0 of 30 findings');
    expect(await emptyState(app.page)).toBe('No findings match the current filters.');
  }, 60000);
});
