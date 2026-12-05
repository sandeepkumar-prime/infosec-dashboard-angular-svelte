import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp, closeApp } from '../card-32/drawer.js';
import { ac64Wait, OLD_WAIT, session, reloadAndRead } from './reload.js';

// Card #68, AC2: a new test replays the reload on a slowed CPU (4x, 8x, 5 rounds each) and reads Critical 4,
// Resolved 6 every round, where the old wait reads too early.
// Each round plays AC6.0-AC6.3's session at normal speed (the Dashboard then reads Critical 3, Resolved 7 in
// memory), slows Chrome's CPU, reloads and reads as AC6.4 does. The wait used is AC6.4's own line, read from
// card #32's AC6 file, so this proves the line the pipeline runs. The old wait (main 58e01c8) is replayed the
// same way as a control: in Assess it read too early in 15 of 15 rounds at 4x and above. The control stops at its
// first early read, and also tries 16x, so a fast runner does not make it fail while the fix is right.
// A round counts only when the page carried AC6.1's marker before the reload (`marked`).
const RATES = [4, 8];
const CONTROL_RATES = [4, 8, 16];
const ROUNDS = 5;
const RIGHT = { critical: '4', resolved: '6' };

describe('AC2 on a slowed CPU the reloaded Dashboard reads Critical 4, Resolved 6 every round', () => {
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

  it('AC2.1 with AC6.4\'s wait, 4x and 8x, 5 rounds each: Critical 4, Resolved 6 every round', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const wait = ac64Wait();
    expect(wait).not.toBeNull();
    const rounds = [];
    for (const rate of RATES) {
      for (let i = 0; i < ROUNDS; i++) {
        const before = await session(app);
        rounds.push({ rate, round: i, before, after: await reloadAndRead(app, wait, rate) });
      }
    }
    expect(rounds.map((r) => r.before)).toEqual(rounds.map(() => ({ critical: '3', resolved: '7' })));
    expect(rounds.map((r) => ({ rate: r.rate, round: r.round, ...r.after }))).toEqual(
      rounds.map((r) => ({ rate: r.rate, round: r.round, marked: true, ...RIGHT })),
    );
  }, 600000);

  it('AC2.2 control: with the old wait, the same replay reads too early in at least one round', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const early = [];
    for (const rate of CONTROL_RATES) {
      for (let i = 0; i < ROUNDS && early.length === 0; i++) {
        await session(app);
        const after = await reloadAndRead(app, OLD_WAIT, rate);
        if (after.marked && (after.critical !== RIGHT.critical || after.resolved !== RIGHT.resolved)) early.push({ rate, round: i, ...after });
      }
    }
    expect(early.length).toBeGreaterThan(0);
  }, 600000);
});
