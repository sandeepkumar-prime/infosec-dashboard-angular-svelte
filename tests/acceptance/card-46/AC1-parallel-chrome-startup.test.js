import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import * as browser from '../card-36/browser.js';
import { chromePath, serve } from '../kit-build.js';

// Card #46, AC1: a load test starting more browser sessions than CPUs (at least 24) sees every one reach a
// page on the pipeline runner. The sessions are started all at once through the browser helper's own
// launcher while busy processes (one per two CPUs) keep the machine loaded, as the other test files'
// builds do in the pipeline. Processes, not worker threads: a spinning worker thread stalled this test's
// own event loop on macOS.
const CPUS = availableParallelism();
const SESSIONS = Math.max(24, 2 * CPUS);
const BURNERS = Math.max(1, Math.floor(CPUS / 2));
const TITLE = 'card 46 load test';

// One process that spins until killed.
const burner = () => spawn(process.execPath, ['-e', 'for (;;) {}'], { stdio: 'ignore' });
const stopBurners = (list) => list.forEach((b) => b.exitCode === null && b.kill('SIGKILL'));

describe(`AC1 ${SESSIONS} browser sessions started at once on ${CPUS} CPUs all reach a page`, () => {
  let site;
  let server;
  let burners = [];
  const sessions = [];

  beforeAll(async () => {
    site = mkdtempSync(join(tmpdir(), 'card46-site-'));
    writeFileSync(join(site, 'index.html'), `<!doctype html><title>${TITLE}</title><p>ok</p>`);
    server = await serve(site);
  });

  afterAll(async () => {
    stopBurners(burners);
    await Promise.allSettled(sessions.map((s) => s.close()));
    server?.close();
    if (site) rmSync(site, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }, 120000);

  it('AC1.1 the browser helper exports a Chrome launcher', () => {
    expect(browser.launchChrome, 'card-36/browser.js exports launchChrome').toBeTypeOf('function');
  });

  it(`AC1.2 every one of ${SESSIONS} sessions started at once under CPU load opens a served page and reads its title`, async () => {
    expect(browser.launchChrome).toBeTypeOf('function');
    burners = Array.from({ length: BURNERS }, burner);
    let started;
    let reached;
    try {
      started = await Promise.allSettled(Array.from({ length: SESSIONS }, () => browser.launchChrome()));
      for (const r of started) if (r.status === 'fulfilled') sessions.push(r.value);
      reached = await Promise.allSettled(
        sessions.map(async (s) => {
          await s.page.goto(`${server.url}/`);
          return s.page.eval('document.title');
        }),
      );
    } finally {
      stopBurners(burners);
      burners = [];
    }

    const failures = [
      ...started.filter((r) => r.status === 'rejected').map((r) => `start: ${r.reason?.message ?? r.reason}`),
      ...reached.filter((r) => r.status === 'rejected').map((r) => `page: ${r.reason?.message ?? r.reason}`),
    ];
    expect(failures).toEqual([]);
    expect(reached.map((r) => r.value)).toEqual(Array(SESSIONS).fill(TITLE));
  }, 300000);

  it('AC1.3 every session closes and leaves no Chrome profile behind', async () => {
    expect(sessions.length).toBe(SESSIONS);
    const closing = sessions.splice(0);
    await Promise.all(closing.map((s) => s.close()));
    expect(closing.filter((s) => existsSync(s.profile)).map((s) => s.profile)).toEqual([]);
  }, 120000);
});

// AC1.4, added in Build after Verify's send-back: AC1.2's real load did not make the old start-up path fail
// on a 4-CPU runner, so it alone cannot tell the fix from no fix. Here the CPU queue the pipeline showed is
// made certain rather than left to chance: Chrome is started through a small wrapper that, before it becomes
// Chrome, waits STEP seconds for every Chrome beyond the CPUs that is starting beside it (started, DevTools
// not yet answering). With the old path (all start at once, one 20 s wait) the last ones wait at least
// 12 x STEP = 36 s and time out; a launcher that starts no more than the CPUs at once sees no wait at all.
const STEP = 3;
const SLOW_CHROME = `#!/bin/sh
me="$CARD46_QUEUE/$$"
profile=""
for a in "$@"; do case "$a" in --user-data-dir=*) profile="\${a#--user-data-dir=}" ;; esac; done
printf '%s' "$profile" > "$me"
n=0
for f in "$CARD46_QUEUE"/*; do
  p=$(cat "$f" 2>/dev/null) || continue
  if [ -d "$p" ] && [ ! -f "$p/DevToolsActivePort" ]; then n=$((n + 1)); fi
done
extra=$((n - CARD46_CPUS))
if [ "$extra" -gt 0 ]; then sleep $((extra * CARD46_STEP)); fi
exec "$CARD46_CHROME" "$@"
`;

describe.skipIf(process.platform === 'win32')(
  `AC1.4 ${SESSIONS} sessions started at once all reach a page when each Chrome beyond ${CPUS} starting together is ${STEP} s slower`,
  () => {
    let site;
    let server;
    let dir;
    let savedPath;
    const sessions = [];

    beforeAll(async () => {
      site = mkdtempSync(join(tmpdir(), 'card46-site-'));
      writeFileSync(join(site, 'index.html'), `<!doctype html><title>${TITLE}</title><p>ok</p>`);
      server = await serve(site);
      dir = mkdtempSync(join(tmpdir(), 'card46-slow-'));
      mkdirSync(join(dir, 'queue'));
      const wrapper = join(dir, 'chrome.sh');
      writeFileSync(wrapper, SLOW_CHROME, { mode: 0o755 });
      Object.assign(process.env, {
        CARD46_QUEUE: join(dir, 'queue'),
        CARD46_CPUS: String(CPUS),
        CARD46_STEP: String(STEP),
        CARD46_CHROME: chromePath(),
      });
      savedPath = process.env.CHROME_PATH;
      process.env.CHROME_PATH = wrapper;
    });

    afterAll(async () => {
      if (savedPath === undefined) delete process.env.CHROME_PATH;
      else process.env.CHROME_PATH = savedPath;
      await Promise.allSettled(sessions.map((s) => s.close()));
      server?.close();
      for (const d of [site, dir]) if (d) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }, 120000);

    it(`AC1.4 every one of ${SESSIONS} sessions opens a served page, then closes and leaves no profile`, async () => {
      expect(browser.launchChrome).toBeTypeOf('function');
      const started = await Promise.allSettled(Array.from({ length: SESSIONS }, () => browser.launchChrome()));
      for (const r of started) if (r.status === 'fulfilled') sessions.push(r.value);
      const reached = await Promise.allSettled(
        sessions.map(async (s) => {
          await s.page.goto(`${server.url}/`);
          return s.page.eval('document.title');
        }),
      );
      const failures = [
        ...started.filter((r) => r.status === 'rejected').map((r) => `start: ${r.reason?.message ?? r.reason}`),
        ...reached.filter((r) => r.status === 'rejected').map((r) => `page: ${r.reason?.message ?? r.reason}`),
      ];
      expect(failures).toEqual([]);
      expect(reached.map((r) => r.value)).toEqual(Array(SESSIONS).fill(TITLE));
      const closing = sessions.splice(0);
      await Promise.all(closing.map((s) => s.close()));
      expect(closing.filter((s) => existsSync(s.profile)).map((s) => s.profile)).toEqual([]);
    }, 300000);
  },
);
