import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp, openAt, DRAWER } from '../card-32/drawer.js';

// Scenario E1's drawer header at 1440 px. In the Angular app each badge sits in its component's host element
// (<app-severity-badge>, <app-status-badge>): an unstyled element that, as a flex item of .drawer-badges,
// is a block holding one line, so the row is a line tall and the badge sits on its baseline inside it.
// The test reads the real header, then rebuilds the badge row in the same page with each badge (a clone of
// the .badge and the .status as drawn) put alone in an unstyled element, as Angular's hosts are, and reads it
// again. The two must agree. No fixed pixel values: the pipeline's fonts differ from a workstation's.
const TOLERANCE = 0.05;

// The header's geometry: header height, the badge row's top and height, and each item's own top, its
// badge's top and its height, all relative to the header's top.
const READ = `(() => {
  const d = document.querySelector('${DRAWER}'); if (!d) return null;
  const header = d.querySelector('header'); const row = d.querySelector('.drawer-badges');
  if (!header || !row) return null;
  const h = header.getBoundingClientRect(); const r = row.getBoundingClientRect();
  const items = [...row.children].map((item) => {
    const badge = item.matches('.badge, .status') ? item : item.querySelector('.badge, .status');
    const own = item.getBoundingClientRect(); const b = (badge ?? item).getBoundingClientRect();
    return { kind: badge ? (badge.matches('.badge') ? 'severity' : 'status') : item.className.split(' ')[0],
      top: own.top - h.top, height: own.height, badgeTop: b.top - h.top, badgeHeight: b.height };
  });
  return { headerHeight: h.height, rowTop: r.top - h.top, rowHeight: r.height, items };
})()`;

// Replaces each item of the badge row that holds a severity or status badge with an unstyled element of
// Angular's host name holding a clone of that badge alone. The due-date text stays as it is.
const REBUILD_AS_ANGULAR = `(() => {
  const row = document.querySelector('${DRAWER} .drawer-badges'); if (!row) return false;
  for (const item of [...row.children]) {
    const badge = item.matches('.badge, .status') ? item : item.querySelector('.badge, .status');
    if (!badge) continue;
    const host = document.createElement(badge.matches('.badge') ? 'app-severity-badge' : 'app-status-badge');
    host.appendChild(badge.cloneNode(true));
    row.replaceChild(host, item);
  }
  return true;
})()`;

const close = (a, b) => Math.abs(a - b) <= TOLERANCE;

describe("AC2 the drawer header's badge row, each badge's place in it and the header's height are as when each badge sits in its own unstyled wrapper, as Angular's host elements do", () => {
  let app;
  let setupError;
  let real;
  let angularLike;

  beforeAll(async () => {
    try {
      app = await openApp();
      await app.page.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await openAt(app, undefined, '/reports/F-1001?severity=Critical');
      real = await app.page.eval(READ);
      if (await app.page.eval(REBUILD_AS_ANGULAR)) angularLike = await app.page.eval(READ);
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => closeApp(app));

  it('AC2.1 the drawer on F-1001 shows its badge row with the severity badge, the status badge and the due text', () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    expect(real, 'drawer header and .drawer-badges').toBeTruthy();
    expect(real.items.map((i) => i.kind)).toEqual(['severity', 'status', 'due']);
    expect(angularLike, 'the rebuilt row').toBeTruthy();
  });

  it("AC2.2 the header's height and the badge row's top and height are as with Angular's wrappers", () => {
    expect(real && angularLike).toBeTruthy();
    const pick = (g) => ({ headerHeight: g.headerHeight, rowTop: g.rowTop, rowHeight: g.rowHeight });
    const got = pick(real);
    const want = pick(angularLike);
    for (const key of Object.keys(want)) expect(close(got[key], want[key]), `${key}: ${got[key]} (Svelte) vs ${want[key]} (with wrappers)`).toBe(true);
  });

  it("AC2.3 each item and each badge sits in the row where it does with Angular's wrappers", () => {
    expect(real && angularLike).toBeTruthy();
    expect(real.items.length).toBe(angularLike.items.length);
    real.items.forEach((item, i) => {
      const want = angularLike.items[i];
      for (const key of ['top', 'height', 'badgeTop', 'badgeHeight']) {
        expect(close(item[key], want[key]), `${item.kind} ${key}: ${item[key]} (Svelte) vs ${want[key]} (with wrappers)`).toBe(true);
      }
    });
  });
});
