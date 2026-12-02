import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import * as browser from '../card-36/browser.js';
import { serve } from '../kit-build.js';

// Card #46, AC1: a load test starting more browser sessions than CPUs (at least 24) sees every one reach a
// page on the pipeline runner. The sessions are started all at once through the browser helper's own
// launcher while one busy thread per CPU keeps the machine loaded, as parallel builds do in the pipeline.
const CPUS = availableParallelism();
const SESSIONS = Math.max(24, 2 * CPUS);
const TITLE = 'card 46 load test';

// One thread that spins until terminated.
const burner = () => new Worker('for (;;) {}', { eval: true });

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
    for (const b of burners) await b.terminate();
    await Promise.allSettled(sessions.map((s) => s.close()));
    server?.close();
    if (site) rmSync(site, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }, 120000);

  it('AC1.1 the browser helper exports a Chrome launcher', () => {
    expect(browser.launchChrome, 'card-36/browser.js exports launchChrome').toBeTypeOf('function');
  });

  it(`AC1.2 every one of ${SESSIONS} sessions started at once under CPU load opens a served page and reads its title`, async () => {
    expect(browser.launchChrome).toBeTypeOf('function');
    burners = Array.from({ length: CPUS }, burner);
    const started = await Promise.allSettled(Array.from({ length: SESSIONS }, () => browser.launchChrome()));
    for (const r of started) if (r.status === 'fulfilled') sessions.push(r.value);

    const reached = await Promise.allSettled(
      sessions.map(async (s) => {
        await s.page.goto(`${server.url}/`);
        return s.page.eval('document.title');
      }),
    );
    for (const b of burners) await b.terminate();
    burners = [];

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
