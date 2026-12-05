import { describe, it, expect } from 'vitest';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { root } from '../workflow.js';
import * as browser from '../card-36/browser.js';

// Card #42, AC2: a profile removal that meets Chrome still writing is retried and does not fail the run.
// A stub writer (a Node child) stands in for Chrome's processes still writing into the profile as they die:
// it keeps creating folders and files in it and ignores its own errors (the folder may vanish under it).
// Card #55: so that a slow runner cannot make the two miss each other, the writer writes until the test
// creates the marker `<folder>.go` (beside the folder, not in it) as removal starts, then for WRITE_MS more,
// and exits by itself; CAP_MS ends it if no marker ever comes. removeProfile() is called while it writes.
const WRITE_MS = 1000;
const CAP_MS = 25000;
const WRITER = `
const { existsSync, mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const dir = process.argv[1];
const go = dir + '.go';
let end = Date.now() + ${CAP_MS};
let told = false;
let i = 0;
while (Date.now() < end) {
  if (!told && existsSync(go)) {
    told = true;
    end = Math.min(end, Date.now() + ${WRITE_MS});
  }
  try {
    const sub = join(dir, 'd' + i);
    mkdirSync(sub);
    for (let j = 0; j < 5; j++) writeFileSync(join(sub, 'f' + j), 'x'.repeat(256));
    writeFileSync(join(dir, 'f' + i), 'x');
  } catch {}
  i++;
}
`;

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

describe('AC2 a profile removal that meets Chrome still writing is retried and does not fail the run', () => {
  it('AC2.1 removeProfile() called while a process is still writing into the folder succeeds and the folder is gone', async () => {
    expect(browser.removeProfile, 'card-36/browser.js exports removeProfile').toBeTypeOf('function');
    const dir = mkdtempSync(join(tmpdir(), 'card42-profile-'));
    const go = `${dir}.go`;
    const writer = spawn(process.execPath, ['-e', WRITER, dir], { stdio: 'ignore' });
    const exited = new Promise((ok) => writer.on('exit', ok));
    try {
      // Start removing only once the writer is busy in the folder.
      const busyBy = Date.now() + 20000;
      while (readdirSync(dir).length < 50 && Date.now() < busyBy) await sleep(5);
      expect(readdirSync(dir).length, 'the stub writer started writing').toBeGreaterThanOrEqual(50);

      // Removal starts now: the writer writes on for WRITE_MS while removeProfile() runs.
      writeFileSync(go, '');
      let error;
      try {
        await browser.removeProfile(dir);
      } catch (e) {
        error = e;
      }
      await exited;
      expect(error, `removeProfile failed: ${error?.code ?? ''} ${error?.message ?? ''}`).toBeUndefined();
      expect(existsSync(dir)).toBe(false);
    } finally {
      // Clean-up only, not under test: a writer left by an early failure, the marker, the folder.
      if (writer.exitCode === null && writer.signalCode === null) writer.kill();
      await exited;
      rmSync(go, { force: true });
      rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  }, 30000);

  it('AC2.2 every profile removal in the browser helper retries (no bare rmSync of the profile is left)', () => {
    const source = readFileSync(resolve(root, 'tests/acceptance/card-36/browser.js'), 'utf8');
    const calls = [...source.matchAll(/\b(rmSync|rm)\s*\(([^)]*)\)/g)].map((m) => m[0]);
    expect(calls.length, 'the helper removes the profile somewhere').toBeGreaterThan(0);
    expect(calls.filter((c) => !/maxRetries/.test(c))).toEqual([]);
  });
});
