// Card #68 Assess probe (not committed as a test): replays AC6.0-AC6.3's session, then reloads the Dashboard
// and records, every 20 ms, which document answers (window.__card32 marker), readyState, the number of
// .stat-card elements and the Critical Risks value. Runs ROUNDS rounds at each CPU throttling rate, and for
// each round also replays AC6.4's own wait-then-read exactly, to count how often it reads too early.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import { readCard } from '../acceptance/card-27/dashboard.js';
import { openApp, closeApp, openAt, clickRow, clickAt, choose, typeComment, markWindow, UPDATE_BUTTON, CLOSE_BUTTON, DRAWER } from '../acceptance/card-32/drawer.js';

const ROUNDS = Number(process.env.ROUNDS ?? 5);
const RATES = (process.env.RATES ?? '1,4,8').split(',').map(Number);
const OUT = process.env.OUT;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SNAP = `(() => { const c = [...document.querySelectorAll('.stat-card')].find((x) => x.querySelector('.stat-label')?.textContent.trim() === 'Critical Risks');
  return { marker: window.__card32 ?? null, rs: document.readyState, cards: document.querySelectorAll('.stat-card').length,
    critical: c?.querySelector('.stat-value')?.textContent.trim() ?? null, resolved: [...document.querySelectorAll('.stat-card')].find((x) => x.querySelector('.stat-label')?.textContent.trim() === 'Resolved Issues')?.querySelector('.stat-value')?.textContent.trim() ?? null }; })()`;

async function session(app) {
  await openAt(app, undefined, '/reports');
  await markWindow(app.page);
  await clickRow(app.page, 'F-1001');
  await choose(app.page, '#status-select', 'Resolved');
  await typeComment(app.page, 'Patched Struts to 2.5.33');
  await clickAt(app.page, UPDATE_BUTTON);
  await app.page.waitFor(`document.querySelectorAll('.toast').length >= 1`, 3000).catch(() => {});
  await clickAt(app.page, CLOSE_BUTTON);
  await app.page.waitFor(`!document.querySelector('${DRAWER}') && location.pathname === '/reports'`, 5000).catch(() => {});
  await clickAt(app.page, `document.querySelector('a[href="/dashboard"]')`);
  await app.page.waitFor(`location.pathname === '/dashboard'`, 5000).catch(() => {});
  await app.page.waitFor(`document.querySelectorAll('.panel').length >= 5`, 5000).catch(() => {});
  return app.page.eval(SNAP);
}

describe('card 68 reload probe', () => {
  let app;
  beforeAll(async () => { app = await openApp(); }, 180000);
  afterAll(() => closeApp(app), 60000);

  it('records the reload timeline and replays AC6.4 wait-then-read', async () => {
    const rows = [];
    for (const rate of RATES) {
      for (let i = 0; i < ROUNDS; i++) {
        await app.page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        const before = await session(app);
        await app.page.send('Emulation.setCPUThrottlingRate', { rate });
        // A: AC6.4's own steps, timed.
        const t0 = Date.now();
        await app.page.send('Page.reload', {});
        const waited = await app.page.waitFor(`document.readyState === 'complete' && document.querySelectorAll('.stat-card').length >= 7 && JSON.stringify([window.__card32 ?? 'new document', performance.timeOrigin])`, 10000).then((v) => v, () => 'timeout');
        const tWait = Date.now() - t0;
        const marker = await app.page.eval(`window.__card32 ?? null`).catch((e) => 'eval error');
        const crit = (await readCard(app.page, 'Critical Risks').catch(() => 'eval error'))?.value;
        const tRead = Date.now() - t0;
        // B: then the timeline until Critical shows (or 10 s), to tell a slow draw from lost data.
        const timeline = [];
        let final = null;
        const end = Date.now() + 10000;
        while (Date.now() < end) {
          const s = await app.page.eval(SNAP).catch((e) => ({ error: e.message }));
          timeline.push({ t: Date.now() - t0, ...s });
          if (s.critical) { final = s; break; }
          await sleep(20);
        }
        rows.push({ rate, round: i, before, ac64: { waited, tWait, marker, critical: crit ?? null, tRead, wouldFail: marker !== null || crit !== '4' }, final, firstT: timeline[0]?.t, drawnAt: final ? timeline.at(-1).t : null, samples: timeline.length });
      }
    }
    await app.page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (OUT) writeFileSync(OUT, JSON.stringify(rows, null, 1));
    expect(rows.length).toBe(ROUNDS * RATES.length);
  }, 900000);
});
