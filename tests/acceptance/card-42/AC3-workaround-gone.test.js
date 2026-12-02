import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { closeApp } from '../card-27/dashboard.js';

// Card #42, AC3: card #27's retry workaround is gone and its tests pass unchanged.
// The name closeApp stays (card #27's tests and card #28's branch import it) as a plain pass-through to
// the app's own close(). That card #27's tests pass unchanged is checked by AC4 and the full test run.
const enotempty = () => Object.assign(new Error('ENOTEMPTY: directory not empty'), { code: 'ENOTEMPTY' });

describe("AC3 card #27's retry workaround is gone and its tests pass unchanged", () => {
  it("AC3.1 card #27's helper no longer retries on ENOTEMPTY", () => {
    const source = readFileSync(resolve(root, 'tests/acceptance/card-27/dashboard.js'), 'utf8');
    expect(source).not.toMatch(/ENOTEMPTY/);
    expect(source).not.toMatch(/attempt/);
  });

  it("AC3.2 closeApp hands back the app's own close() result", () => {
    const done = Promise.resolve('closed');
    const app = { close: vi.fn(() => done) };
    expect(closeApp(app)).toBe(done);
    expect(app.close).toHaveBeenCalledTimes(1);
  });

  it('AC3.3 closeApp calls close() once and lets its failure through, with no retry', async () => {
    const app = {
      close: vi.fn(() => {
        throw enotempty();
      }),
    };
    let error;
    try {
      await closeApp(app);
    } catch (e) {
      error = e;
    }
    expect(error?.code).toBe('ENOTEMPTY');
    expect(app.close).toHaveBeenCalledTimes(1);
  });

  it('AC3.4 closeApp of no app (setup failed) settles without error', async () => {
    await expect(Promise.resolve(closeApp(undefined))).resolves.toBeUndefined();
  });
});
