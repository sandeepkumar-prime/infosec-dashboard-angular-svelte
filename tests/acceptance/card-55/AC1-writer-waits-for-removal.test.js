import { describe, it, expect } from 'vitest';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { card42Source, constant, goMarker, removeQuietly, writerScript } from './card42.js';

// Card #55, AC1: the stub writer keeps writing until removal starts and for 1 s after, and the test waits
// up to 20 s (not 5 s) for its first files.
//
// AC1.1 stands in for a slow, busy runner: it runs card #42's stub writer, as that test runs it, and lets
// 2 s pass before removal starts (today's writer stops 1 s after its own start, whatever the test is doing).
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SLOW_START_MS = 2000;

describe('AC1 the stub writer keeps writing until removal starts and for 1 s after; the wait for its first files is 20 s', () => {
  it('AC1.1 the stub writer still writes 2 s after its start, until the "go" marker, and stops about 1 s after it', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'card55-profile-'));
    const marker = goMarker(dir);
    const writer = spawn(process.execPath, ['-e', writerScript(), dir], { stdio: 'ignore' });
    const exited = new Promise((ok) => writer.on('exit', ok));
    try {
      await sleep(SLOW_START_MS);
      expect(writer.exitCode, `the writer is still running ${SLOW_START_MS} ms after its start`).toBeNull();
      const before = readdirSync(dir).length;
      await sleep(200);
      expect(readdirSync(dir).length, 'the writer is still writing before removal starts').toBeGreaterThan(before);

      writeFileSync(marker, '');
      const go = Date.now();
      await sleep(500);
      expect(writer.exitCode, 'the writer is still running 0.5 s after "go"').toBeNull();
      const atGo = readdirSync(dir).length;
      await sleep(200);
      expect(readdirSync(dir).length, 'the writer still writes after "go"').toBeGreaterThan(atGo);

      await Promise.race([exited, sleep(5000)]);
      const ran = Date.now() - go;
      expect(writer.exitCode, 'the writer stopped by itself within 5 s of "go"').not.toBeNull();
      expect(ran, 'the writer wrote on for about 1 s after "go"').toBeGreaterThanOrEqual(900);
      expect(ran, 'the writer wrote on for about 1 s after "go"').toBeLessThanOrEqual(3000);
    } finally {
      if (writer.exitCode === null) writer.kill();
      await exited;
      removeQuietly(dir);
      removeQuietly(marker);
    }
  }, 30000);

  it('AC1.2 AC2.1 waits up to 20 s (not 5 s) for the writer\'s first 50 entries', () => {
    const source = card42Source();
    const m = source.match(/const busyBy = Date\.now\(\) \+ ([^;\n]+);/);
    expect(m, 'AC2.1 still sets its wait limit as `const busyBy = Date.now() + <ms>;`').not.toBeNull();
    expect(constant(m[1])).toBe(20000);
  });
});
