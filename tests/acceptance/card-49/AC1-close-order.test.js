import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { Server } from 'node:http';
import { existsSync } from 'node:fs';

// Card #49, AC1: on closing, Chrome exits first, then the test server stops taking requests and finishes open
// ones, and only then is the build copy deleted.
//
// The order is observed from outside the helpers: deleting a folder goes through node:fs's rmSync (wrapped
// here to note when the build copy goes), and the server is Node's http.Server (its close() call and its
// 'close' event, which Node emits once every open request has finished, are noted). At each step the test
// asks whether Chrome's process still exists (process.kill(pid, 0) throws ESRCH once it has exited).
const events = [];

vi.mock('node:fs', async (importOriginal) => {
  const fs = await importOriginal();
  const rmSync = (path, ...rest) => {
    if (String(path).includes('kit-build-')) events.push({ step: 'copy deleted', path: String(path), ...state() });
    return fs.rmSync(path, ...rest);
  };
  return { ...fs, rmSync, default: { ...fs, rmSync } };
});

let chromePid;
function chromeExists() {
  if (!chromePid) return undefined;
  try {
    process.kill(chromePid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
}
let serverClosedEvent = false;
const state = () => ({ chromeExists: chromeExists(), serverClosed: serverClosedEvent });

describe('AC1 on closing, Chrome exits first, then the test server stops and finishes open requests, then the build copy is deleted', () => {
  const originalClose = Server.prototype.close;
  let app;
  let setupError;

  beforeAll(async () => {
    Server.prototype.close = function (...args) {
      if (!this.__card49) {
        this.__card49 = true;
        events.push({ step: 'server close called', ...state() });
        this.once('close', () => {
          serverClosedEvent = true;
          events.push({ step: 'server closed', ...state() });
        });
      }
      return originalClose.apply(this, args);
    };
    try {
      const { openApp } = await import('../card-36/browser.js');
      app = await openApp();
      chromePid = app.pid;
      await app.close();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => {
    Server.prototype.close = originalClose;
  });

  const step = (name) => events.find((e) => e.step === name);

  it('AC1.1 Chrome has exited before the test server is told to stop taking requests', () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    expect(step('server close called'), JSON.stringify(events)).toBeDefined();
    expect(step('server close called').chromeExists, JSON.stringify(events)).toBe(false);
  });

  it('AC1.2 the test server has finished every open request and closed before the build copy is deleted', () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const deleted = step('copy deleted');
    expect(deleted, JSON.stringify(events)).toBeDefined();
    expect(deleted.serverClosed, JSON.stringify(events)).toBe(true);
    expect(deleted.chromeExists, JSON.stringify(events)).toBe(false);
    const order = events.map((e) => e.step);
    expect(order.indexOf('server closed'), JSON.stringify(events)).toBeGreaterThanOrEqual(0);
    expect(order.indexOf('server closed')).toBeLessThan(order.indexOf('copy deleted'));
  });

  it('AC1.3 once close() settles, the build copy is gone', () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const deleted = step('copy deleted');
    expect(deleted, JSON.stringify(events)).toBeDefined();
    expect(existsSync(deleted.path)).toBe(false);
  });
});
