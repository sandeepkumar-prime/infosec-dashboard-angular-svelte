import { describe, it, expect, afterEach } from 'vitest';
import { removeCopy, serve } from '../kit-build.js';
import { SCRIPT, heldRequest, keptAliveRequest, makeSite, sleep, tryConnect, within } from './site.js';

// Card #49, AC1 (the test server's part): on closing, the test server stops taking requests and finishes
// open ones, and its close() settles only then, so whoever deletes the build copy after it can wait for it.
describe('AC1 on closing, the test server stops taking requests and finishes open ones before close() settles', () => {
  let site;
  let server;
  const sockets = [];

  afterEach(async () => {
    for (const s of sockets.splice(0)) s.destroy();
    await within(server?.close(), 5000);
    removeCopy(site);
  });

  it('AC1.1 close() does not settle while a request is still open, and settles once it is answered', async () => {
    site = makeSite();
    server = await serve(site);
    const open = heldRequest(server.url, '/_app/start.js');
    sockets.push(open.socket);
    await open.connected;
    await sleep(200); // the server has the request's first lines

    let settled = false;
    const closing = Promise.resolve(server.close()).then(() => (settled = true));
    await sleep(300);
    expect(settled, 'close() settled while a request was still open').toBe(false);

    open.finish();
    const res = await open.response;
    expect(res.status).toBe(200);
    expect(res.body).toBe(SCRIPT);
    expect(await within(closing, 5000, 'not settled')).toBe(true);
  });

  it('AC1.2 once close() is called, a new connection is refused', async () => {
    site = makeSite();
    server = await serve(site);
    const open = heldRequest(server.url, '/_app/start.js');
    sockets.push(open.socket);
    await open.connected;
    await sleep(200);

    const closing = server.close();
    expect(await tryConnect(server.url)).toBe('ECONNREFUSED');
    open.finish();
    await open.response;
    await within(closing, 5000);
  });

  it('AC1.3 a kept-alive connection with no open request does not hold close() up', async () => {
    site = makeSite();
    server = await serve(site);
    const kept = await within(keptAliveRequest(server.url, '/_app/start.js'), 5000, { status: 'no answer within 5000 ms' });
    if (kept.socket) sockets.push(kept.socket);
    expect(kept.status).toBe(200);

    const started = Date.now();
    const result = await within(Promise.resolve(server.close()).then(() => 'settled'), 5000, 'not settled');
    expect(result).toBe('settled');
    expect(Date.now() - started).toBeLessThan(2000);
  });
});
