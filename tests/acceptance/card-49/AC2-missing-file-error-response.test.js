import { describe, it, expect, afterEach } from 'vitest';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { removeCopy } from '../kit-build.js';
import { makeSite, serveInChild, sleep } from './site.js';

// Card #49, AC2: a request for a missing file gets an error response and never fails the run.
// The shared test server runs in a child process (site.js), so an exception thrown in its request handler
// shows as the child's death and a stack on its stderr; in a test worker the same exception fails the run.
describe('AC2 a request for a missing file gets an error response and never fails the run', () => {
  let site;
  let server;

  afterEach(async () => {
    await server?.stop();
    removeCopy(site);
  });

  const alive = async () => {
    await sleep(300);
    return { exited: server.exited(), stderr: server.stderr() };
  };

  it('AC2.1 after the whole build folder is deleted, a request gets an error status and the server keeps running', async () => {
    site = makeSite();
    server = await serveInChild(site);
    rmSync(site, { recursive: true, force: true });

    let status;
    try {
      status = (await fetch(`${server.url}/_app/start.js`, { signal: AbortSignal.timeout(5000) })).status;
    } catch (e) {
      status = `no response (${e.cause?.code ?? e.message})`;
    }
    expect(status).toBeTypeOf('number');
    expect(status).toBeGreaterThanOrEqual(400);
    expect(await alive()).toEqual({ exited: null, stderr: '' });
  });

  it('AC2.2 when the requested file and index.html are both missing, a request gets an error status and the server keeps running', async () => {
    site = makeSite();
    server = await serveInChild(site);
    rmSync(join(site, 'index.html'));

    let status;
    try {
      status = (await fetch(`${server.url}/_app/gone.js`, { signal: AbortSignal.timeout(5000) })).status;
    } catch (e) {
      status = `no response (${e.cause?.code ?? e.message})`;
    }
    expect(status).toBeTypeOf('number');
    expect(status).toBeGreaterThanOrEqual(400);
    expect(await alive()).toEqual({ exited: null, stderr: '' });
  });
});
