import { describe, it, expect } from 'vitest';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { root } from '../workflow.js';
import * as browser from '../card-36/browser.js';

// Card #42, AC2: a profile removal that meets Chrome still writing is retried and does not fail the run.
// A stub writer (a Node child) stands in for Chrome's processes still writing into the profile as they die:
// it keeps creating folders and files in it for WRITE_MS, ignores its own errors (the folder may vanish
// under it) and then exits by itself. removeProfile() is called while it writes.
const WRITE_MS = 1000;
const WRITER = `
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const dir = process.argv[1];
const end = Date.now() + ${WRITE_MS};
let i = 0;
while (Date.now() < end) {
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
    const writer = spawn(process.execPath, ['-e', WRITER, dir], { stdio: 'ignore' });
    const exited = new Promise((ok) => writer.on('exit', ok));
    // Start removing only once the writer is busy in the folder.
    const busyBy = Date.now() + 5000;
    while (readdirSync(dir).length < 50 && Date.now() < busyBy) await sleep(5);
    expect(readdirSync(dir).length, 'the stub writer started writing').toBeGreaterThanOrEqual(50);

    let error;
    try {
      await browser.removeProfile(dir);
    } catch (e) {
      error = e;
    }
    await exited;
    expect(error, `removeProfile failed: ${error?.code ?? ''} ${error?.message ?? ''}`).toBeUndefined();
    expect(existsSync(dir)).toBe(false);
  }, 30000);

  it('AC2.2 every profile removal in the browser helper retries (no bare rmSync of the profile is left)', () => {
    const source = readFileSync(resolve(root, 'tests/acceptance/card-36/browser.js'), 'utf8');
    const calls = [...source.matchAll(/\b(rmSync|rm)\s*\(([^)]*)\)/g)].map((m) => m[0]);
    expect(calls.length, 'the helper removes the profile somewhere').toBeGreaterThan(0);
    expect(calls.filter((c) => !/maxRetries/.test(c))).toEqual([]);
  });
});
