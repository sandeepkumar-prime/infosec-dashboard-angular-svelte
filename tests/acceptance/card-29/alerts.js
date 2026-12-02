// Card #29's helpers for the recent alerts panel and the toasts. They open the built app in headless Chrome
// (card #36's helper, through card #28's panels.js) and read the panel and the toasts by Angular's markup:
// .alert-item, .alert-title, .alert-meta, .acked-label, .pending, .empty-state; .toast-container, .toast,
// .toast-message, .toast-close.
import { openApp, closeApp, openDashboard as openPanels, inPanel } from '../card-28/panels.js';

export { openApp, closeApp, inPanel };

// Opens /dashboard (a full load, so the alerts and toasts start afresh) and waits until the alerts are drawn,
// or 5 s pass; the assertions then say what is missing.
export async function openDashboard(app, setupError) {
  await openPanels(app, setupError);
  await app.page.waitFor(`document.querySelectorAll('.alert-item').length > 0`, 5000).catch(() => {});
}

export const PANEL = 'Recent Security Alerts';

// Colours as the browser reports them, from Angular's toast.component.css.
export const TOAST_RGB = {
  info: 'rgb(21, 101, 192)', // #1565c0
  success: 'rgb(31, 122, 58)', // #1f7a3a
  error: 'rgb(179, 38, 30)', // #b3261e
};

// B11's six alerts, newest first: [title, severity, "source · asset · relative time", acknowledged at start].
export const ALERTS = [
  ['Multiple failed admin logins detected', 'Critical', 'Identity Provider · idp-prod-01 · 18 min ago', false],
  ['Ransomware signature matched in email attachment', 'Critical', 'Email Gateway · mail-gw-02 · 1 h ago', false],
  ['Port scan from external IP 203.0.113.45', 'High', 'Perimeter Firewall · fw-edge-01 · 5 h ago', false],
  ['Privilege escalation attempt on Linux host', 'High', 'EDR Agent · app-srv-114 · 11 h ago', true],
  ['Expired TLS certificate on internal service', 'Medium', 'Certificate Monitor · hr-portal.internal · 18 h ago', false],
  ['Anomalous data download volume', 'High', 'DLP Engine · fileshare-03 · 1 d ago', false],
];
export const ALT_9921 = ALERTS[0][0];
export const ALT_9908 = ALERTS[3][0];

export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

// The panel as shown: the pending line, the checkbox, the rows and the empty state; null when there is no panel.
export function readAlerts(page) {
  return inPanel(page, PANEL, `
    const box = [...panel.querySelectorAll('input[type=checkbox]')].find((i) => i.closest('label')?.innerText.includes('Unacknowledged only'));
    return {
      pending: text(panel.querySelector('.pending')),
      filter: box ? { label: text(box.closest('label')), checked: box.checked } : null,
      empty: text(panel.querySelector('.empty-state')),
      rows: [...panel.querySelectorAll('.alert-item')].map((li) => {
        const badge = li.querySelector('.badge');
        const button = li.querySelector('button');
        return {
          title: text(li.querySelector('.alert-title')),
          severity: text(badge),
          badge: badge ? [...badge.classList].filter((c) => c.startsWith('badge')).sort() : null,
          meta: text(li.querySelector('.alert-meta')),
          button: text(button),
          acked: text(li.querySelector('.acked-label')),
          dimmed: li.classList.contains('acked'),
          opacity: getComputedStyle(li).opacity,
        };
      }),
    };`);
}

// Scrolls the element found by `expr` (a JavaScript expression) into view and clicks its centre with a real
// mouse click. The dashboard scrolls inside its content area, so the panel may start below the window.
export async function clickAt(page, expr, what) {
  const box = await page
    .waitFor(`(() => { const el = ${expr}; if (!el) return null; el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`, 5000)
    .catch(() => null);
  if (!box) throw new Error(`nothing to click: ${what}`);
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
  }
}

const panelExpr = `([...document.querySelectorAll('.panel')].find((p) => p.querySelector('.panel-title')?.textContent.trim() === ${JSON.stringify(PANEL)}) ?? null)`;

// Clicks "Acknowledge" on the alert whose title reads `title`.
export function acknowledge(page, title) {
  return clickAt(
    page,
    `[...(${panelExpr})?.querySelectorAll('.alert-item') ?? []].find((li) => li.querySelector('.alert-title')?.textContent.trim() === ${JSON.stringify(title)})?.querySelector('button')`,
    `Acknowledge on "${title}"`,
  );
}

// Clicks the "Unacknowledged only" checkbox.
export function toggleFilter(page) {
  return clickAt(
    page,
    `[...(${panelExpr})?.querySelectorAll('label') ?? []].find((l) => l.innerText.includes('Unacknowledged only'))?.querySelector('input[type=checkbox]')`,
    'the "Unacknowledged only" checkbox',
  );
}

// The toasts as shown, oldest first: message, type class, background colour, role and box.
export function readToasts(page) {
  return page.eval(`(() => {
    const container = document.querySelector('.toast-container');
    const cs = container ? getComputedStyle(container) : null;
    return {
      container: container ? { ariaLive: container.getAttribute('aria-live'), position: cs.position, right: cs.right, bottom: cs.bottom } : null,
      window: { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight },
      toasts: [...document.querySelectorAll('.toast')].map((t) => {
        const r = t.getBoundingClientRect();
        const close = t.querySelector('.toast-close');
        return {
          message: t.querySelector('.toast-message')?.textContent.trim() ?? null,
          types: [...t.classList].filter((c) => c.startsWith('toast-')),
          background: getComputedStyle(t).backgroundColor,
          role: t.getAttribute('role'),
          close: close ? { text: close.textContent.trim(), label: close.getAttribute('aria-label') } : null,
          box: { top: r.top, right: r.right, bottom: r.bottom, left: r.left },
        };
      }),
    };
  })()`);
}

// Finds the app's own toast store among the page's loaded modules (an object with show, dismiss and toasts)
// and keeps it as window.__card29Toasts for the test. No page raises a success or error toast yet (later
// cards do), so the test raises them through the store the app itself uses. True when found.
export function findToastStore(page) {
  return page.eval(`(async () => {
    if (window.__card29Toasts) return true;
    const urls = new Set([
      ...performance.getEntriesByType('resource').map((e) => e.name),
      ...[...document.querySelectorAll('link[rel=modulepreload], script[src]')].map((l) => l.href || l.src),
    ].filter((u) => u.startsWith(location.origin) && u.endsWith('.js')));
    for (const url of urls) {
      let mod;
      try { mod = await import(url); } catch { continue; }
      for (const v of Object.values(mod)) {
        if (v && typeof v === 'object' && typeof v.show === 'function' && typeof v.dismiss === 'function' && 'toasts' in v) {
          window.__card29Toasts = v;
          return true;
        }
      }
    }
    return false;
  })()`);
}

// Raises a toast through the app's store (findToastStore first).
export function raiseToast(page, message, type) {
  return page.eval(`window.__card29Toasts.show(${JSON.stringify(message)}${type ? `, ${JSON.stringify(type)}` : ''})`);
}
