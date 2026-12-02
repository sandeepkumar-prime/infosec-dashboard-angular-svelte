import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  openApp,
  closeApp,
  openDashboard,
  readToasts,
  acknowledge,
  findToastStore,
  raiseToast,
  clickAt,
  sleep,
  ALT_9921,
  TOAST_RGB,
} from './alerts.js';

// The toasts as in the Angular app (core/layout/toast, core/services/notification.service.ts): a stack fixed
// 20 px from the bottom right, newest last; blue info, green success, red error; each gone 4 s after it
// appears, or at once on its ×. The info toast is raised by the page (Acknowledge); no page raises success or
// error yet (later cards do), so those go through the app's own toast store, found in the page's modules.
const toastCount = (app, n) => app.page.waitFor(`document.querySelectorAll('.toast').length === ${n}`, 3000).catch(() => {});

describe('AC5 toasts on every page: blue info, green success, red error, stacked bottom right newest last, gone after about 4 s or at once on ×', () => {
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

  it('AC5.1 the info toast from Acknowledge is blue, has role "status", an × labelled "Dismiss", in a polite live region fixed at the bottom right', async () => {
    await openDashboard(app, setupError);
    await acknowledge(app.page, ALT_9921);
    await toastCount(app, 1);
    const { container, window: win, toasts } = await readToasts(app.page);
    expect(container).toEqual({ ariaLive: 'polite', position: 'fixed', right: '20px', bottom: '20px' });
    expect(toasts.map((t) => [t.message, t.types, t.background, t.role, t.close])).toEqual([
      ['Alert ALT-9921 acknowledged', ['toast-info'], TOAST_RGB.info, 'status', { text: '×', label: 'Dismiss' }],
    ]);
    expect(Math.abs(win.width - 20 - toasts[0].box.right)).toBeLessThanOrEqual(1);
    expect(Math.abs(win.height - 20 - toasts[0].box.bottom)).toBeLessThanOrEqual(1);
  }, 60000);

  it('AC5.2 success is green, error is red, show defaults to success, and the newest toast is last at the bottom', async () => {
    await openDashboard(app, setupError);
    expect(await findToastStore(app.page), "the app's toast store among the page's modules").toBe(true);
    await raiseToast(app.page, 'First, info', 'info');
    await raiseToast(app.page, 'Second, success', 'success');
    await raiseToast(app.page, 'Third, error', 'error');
    await raiseToast(app.page, 'Fourth, no type given');
    await toastCount(app, 4);
    const { toasts } = await readToasts(app.page);
    expect(toasts.map((t) => [t.message, t.types, t.background])).toEqual([
      ['First, info', ['toast-info'], TOAST_RGB.info],
      ['Second, success', ['toast-success'], TOAST_RGB.success],
      ['Third, error', ['toast-error'], TOAST_RGB.error],
      ['Fourth, no type given', ['toast-success'], TOAST_RGB.success],
    ]);
    const bottoms = toasts.map((t) => t.box.bottom);
    expect(bottoms).toEqual([...bottoms].sort((a, b) => a - b));
  }, 60000);

  it('AC5.3 a toast is still there about 3 s after it appears and gone about 5 s after', async () => {
    await openDashboard(app, setupError);
    await acknowledge(app.page, ALT_9921);
    await toastCount(app, 1);
    const shownAt = Date.now();
    await sleep(3000 - (Date.now() - shownAt));
    expect((await readToasts(app.page)).toasts.map((t) => t.message)).toEqual(['Alert ALT-9921 acknowledged']);
    await sleep(5000 - (Date.now() - shownAt));
    expect((await readToasts(app.page)).toasts).toEqual([]);
  }, 60000);

  it('AC5.4 clicking a toast\'s × removes that toast at once and leaves the others', async () => {
    await openDashboard(app, setupError);
    expect(await findToastStore(app.page), "the app's toast store among the page's modules").toBe(true);
    await raiseToast(app.page, 'Keep me', 'info');
    await raiseToast(app.page, 'Close me', 'error');
    await toastCount(app, 2);
    await clickAt(
      app.page,
      `[...document.querySelectorAll('.toast')].find((t) => t.querySelector('.toast-message')?.textContent.trim() === 'Close me')?.querySelector('.toast-close')`,
      'the × on "Close me"',
    );
    await toastCount(app, 1);
    expect((await readToasts(app.page)).toasts.map((t) => t.message)).toEqual(['Keep me']);
  }, 60000);

  it('AC5.5 toasts show on another page too (/reports)', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    await app.page.goto(`${app.url}/reports`);
    expect(await app.page.path()).toBe('/reports');
    expect(await findToastStore(app.page), "the app's toast store among the page's modules").toBe(true);
    await raiseToast(app.page, 'Report exported', 'success');
    await toastCount(app, 1);
    const { container, toasts } = await readToasts(app.page);
    expect(container?.position).toBe('fixed');
    expect(toasts.map((t) => [t.message, t.background])).toEqual([['Report exported', TOAST_RGB.success]]);
  }, 60000);
});
