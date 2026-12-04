// Card #33's helpers for the Export CSV acceptance tests. They open /reports in headless Chrome (card #36's
// helper through cards #30 and #31), let Chrome save downloads into a fresh folder, click the page header's
// "⭳ Export CSV" button with a real mouse click and read the saved file as bytes, so line endings and a
// byte-order mark are seen as written. Toasts are read as card #29's tests read them.
//
// CARD33_APP_DIR: when set, the tests serve that already built app folder instead of building this one, so the
// same tests can be run against the Angular reference build (the card file's Test design says how).
import { expect } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openApp as openBuiltApp, closeApp, readIds } from '../card-31/filters.js';
import { openAt, choose, typeSearch, SEVERITY } from '../card-31/filters.js';
import { clickHeader } from '../card-30/reports.js';
import { readToasts } from '../card-29/alerts.js';
import { launchChrome } from '../card-36/browser.js';
import { serve } from '../kit-build.js';

export { closeApp, readIds, openAt, choose, typeSearch, clickHeader, readToasts, SEVERITY };

export const HEADER = 'ID,Title,Severity,Status,Domain,Asset,Owner,CVSS,Discovered On,Due Date';
export const F1001 =
  'F-1001,Remote code execution in Apache Struts,Critical,Open,Application Security,web-app-07,Priya Sharma,9.8,2026-10-28,2026-11-11';

// The export button: the page header's button whose text is "⭳ Export CSV".
export const EXPORT_BUTTON = `[...document.querySelectorAll('.page-header button')].find((b) => b.textContent.trim() === '⭳ Export CSV')`;

const settle = (ms) => new Promise((ok) => setTimeout(ok, ms));

// The built app (or CARD33_APP_DIR's) in headless Chrome, with a download folder of its own: { ...app, downloads }.
export async function openApp() {
  let app;
  if (process.env.CARD33_APP_DIR) {
    const server = await serve(resolve(process.env.CARD33_APP_DIR));
    const browser = await launchChrome().catch((e) => (server.close(), Promise.reject(e)));
    app = { url: server.url, page: browser.page, close: async () => (server.close(), await browser.close()) };
  } else {
    app = await openBuiltApp();
  }
  const downloads = mkdtempSync(join(tmpdir(), 'card33-downloads-'));
  try {
    await allowDownloads(app.page, downloads);
  } catch (e) {
    await app.close();
    rmSync(downloads, { recursive: true, force: true });
    throw e;
  }
  const close = app.close;
  return { ...app, downloads, close: async () => (await close(), rmSync(downloads, { recursive: true, force: true })) };
}

// Chrome saves downloads into `dir` under their own names. Browser.setDownloadBehavior where the page's
// DevTools socket accepts it, else the older Page.setDownloadBehavior.
async function allowDownloads(page, dir) {
  try {
    await page.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  } catch {
    await page.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: dir });
  }
}

// Empties the download folder, so each case sees only its own file.
export function clearDownloads(app) {
  for (const f of readdirSync(app.downloads)) rmSync(join(app.downloads, f), { recursive: true, force: true });
}

// Finished CSV downloads. Only .csv files count: headless Chrome was seen saving a stray "downloads.html" into
// the folder during runs against the Angular reference (not from the export: its toast and file were right),
// so other files are left out rather than failing the case (the card file's Test design).
export function downloaded(app) {
  return readdirSync(app.downloads).filter((f) => f.endsWith('.csv'));
}

// A real mouse click on the export button, scrolled into view. Fails at once when there is no such button.
export async function clickExport(page) {
  expect(await page.eval(`!!(${EXPORT_BUTTON})`), 'a "⭳ Export CSV" button in the page header').toBe(true);
  const box = await page.waitFor(
    `(() => { const el = ${EXPORT_BUTTON}; if (!el) return null; el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`,
    5000,
  );
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
}

// Waits up to 10 s for exactly one finished download and returns { name, bytes }; null if none came.
export async function waitForDownload(app, timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const files = downloaded(app);
    const parts = readdirSync(app.downloads).filter((f) => f.endsWith('.csv.crdownload'));
    if (files.length && !parts.length) {
      await settle(200);
      const name = downloaded(app)[0];
      return { name, bytes: readFileSync(join(app.downloads, name)), count: downloaded(app).length };
    }
    await settle(100);
  }
  return null;
}

// The UTC day of the machine's clock, as YYYY-MM-DD.
export const utcDay = () => new Date().toISOString().substring(0, 10);

// Waits for a toast with this message to show (up to 3 s) and returns the toasts as shown.
export async function toastsAfter(page, message) {
  await page
    .waitFor(`[...document.querySelectorAll('.toast .toast-message')].some((m) => m.textContent.trim() === ${JSON.stringify(message)})`, 3000)
    .catch(() => {});
  return (await readToasts(page)).toasts;
}
