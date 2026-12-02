import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync } from 'node:fs';
import { openApp } from '../card-36/browser.js';

// Card #42, AC1: once the app is closed, Chrome has exited and its profile folder is gone.
// openApp() exposes Chrome's pid and its profile folder so this can be checked from outside.
// process.kill(pid, 0) sends no signal: it throws ESRCH only when no such process exists any more
// (a killed Chrome that Node has not yet reaped still answers it).
describe('AC1 once the app is closed, Chrome has exited and its profile folder is gone', () => {
  let app;
  let setupError;
  let closed = false;

  beforeAll(async () => {
    try {
      app = await openApp();
    } catch (e) {
      setupError = e;
    }
  }, 180000);

  afterAll(() => (closed ? undefined : app?.close()));

  it('AC1.1 the open app names its Chrome process and profile folder, and both are live', () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    expect(app.pid).toBeTypeOf('number');
    expect(() => process.kill(app.pid, 0)).not.toThrow();
    expect(app.profile).toBeTypeOf('string');
    expect(existsSync(app.profile)).toBe(true);
  });

  it('AC1.2 when close() settles, Chrome has exited and its profile folder is gone', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const { pid, profile } = app;
    closed = true;
    await app.close();
    let code;
    try {
      process.kill(pid, 0);
    } catch (e) {
      code = e.code;
    }
    expect(code, `Chrome (pid ${pid}) still exists after close()`).toBe('ESRCH');
    expect(existsSync(profile), `profile folder ${profile} still exists after close()`).toBe(false);
  });
});
