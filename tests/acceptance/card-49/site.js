// Shared helpers for card #49's tests: a tiny built site in a temporary folder, raw HTTP requests that can be
// held half sent, and the shared test server run in a child process of its own.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const INDEX = '<!doctype html><title>card 49</title><p>index</p>';
export const SCRIPT = 'console.log("card 49");';

// A folder like the adapter's output: index.html and one script under _app/.
export function makeSite() {
  const dir = mkdtempSync(join(tmpdir(), 'card49-site-'));
  mkdirSync(join(dir, '_app'));
  writeFileSync(join(dir, 'index.html'), INDEX);
  writeFileSync(join(dir, '_app', 'start.js'), SCRIPT);
  return dir;
}

const portOf = (url) => Number(new URL(url).port);

// The body of a chunked HTTP/1.1 answer, joined (ASCII bodies only, as in these tests).
function unchunk(body) {
  let out = '';
  for (let at = 0; ; ) {
    const end = body.indexOf('\r\n', at);
    const size = parseInt(body.slice(at, end), 16);
    if (!(size > 0)) return out;
    out += body.slice(end + 2, end + 2 + size);
    at = end + 2 + size + 2;
  }
}

// Opens a TCP connection to the server and sends a request's first header lines only, so the server has an
// open request it cannot answer yet. finish() sends the rest. response resolves to { status, body, raw }
// once the server ends the connection (the request asks for Connection: close).
export function heldRequest(url, path) {
  const socket = connect(portOf(url), '127.0.0.1');
  const chunks = [];
  const connected = new Promise((ok, fail) => {
    socket.once('connect', ok);
    socket.once('error', fail);
  });
  const response = new Promise((ok, fail) => {
    socket.on('data', (c) => chunks.push(c));
    socket.once('error', fail);
    socket.once('close', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const status = Number(raw.match(/^HTTP\/1\.1 (\d{3})/)?.[1] ?? NaN);
      const head = raw.indexOf('\r\n\r\n');
      let body = head < 0 ? '' : raw.slice(head + 4);
      if (/transfer-encoding: chunked/i.test(raw.slice(0, head))) body = unchunk(body);
      ok({ status, body, raw });
    });
  });
  connected.then(() => socket.write(`GET ${path} HTTP/1.1\r\nHost: 127.0.0.1\r\n`)).catch(() => {});
  return {
    connected,
    finish: () => socket.write('Connection: close\r\n\r\n'),
    response,
    socket,
  };
}

// Sends a whole request on a kept-alive connection and leaves the connection open once answered.
// Resolves to { status, socket }.
export function keptAliveRequest(url, path) {
  return new Promise((ok, fail) => {
    const socket = connect(portOf(url), '127.0.0.1', () =>
      socket.write(`GET ${path} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: keep-alive\r\n\r\n`),
    );
    let raw = '';
    socket.on('data', (c) => {
      raw += c.toString('utf8');
      const head = raw.indexOf('\r\n\r\n');
      if (head < 0) return;
      const length = raw.slice(0, head).match(/content-length: (\d+)/i)?.[1];
      // The server answers with a length or in chunks; either way the whole answer is in once it ends.
      const whole = length !== undefined ? raw.length - head - 4 >= Number(length) : raw.endsWith('\r\n0\r\n\r\n');
      if (whole) ok({ status: Number(raw.slice(9, 12)), socket });
    });
    socket.once('error', fail);
  });
}

// Resolves to the error code a new connection to the server gets, or 'connected' when it was taken.
export function tryConnect(url) {
  return new Promise((ok) => {
    const socket = connect(portOf(url), '127.0.0.1');
    socket.once('connect', () => (socket.destroy(), ok('connected')));
    socket.once('error', (e) => ok(e.code));
  });
}

export const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Resolves to the value of `promise`, or to `fallback` when it has not settled within `ms`.
export const within = (promise, ms, fallback) =>
  Promise.race([Promise.resolve(promise), sleep(ms).then(() => fallback)]);

// Runs the shared test server (`serve` in kit-build.js) on `dir` in a child Node process, so an uncaught
// exception in its request handler shows as the child's death and its stderr, not as this worker's.
// Resolves to { url, child, stderr(), exited(), stop() }.
export function serveInChild(dir) {
  const child = spawn(process.execPath, [resolve(import.meta.dirname, 'serve-child.js'), dir], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let err = '';
  let exit = null;
  child.stderr.on('data', (c) => (err += c));
  child.once('exit', (code, signal) => (exit = { code, signal }));
  return new Promise((ok, fail) => {
    let out = '';
    const timer = setTimeout(() => fail(new Error(`test server did not start within 15000 ms: ${err}`)), 15000);
    child.stdout.on('data', (c) => {
      out += c;
      const line = out.split('\n')[0];
      if (out.includes('\n')) {
        clearTimeout(timer);
        ok({
          url: line.trim(),
          child,
          stderr: () => err,
          exited: () => exit,
          stop: () => {
            if (exit) return Promise.resolve();
            return new Promise((done) => {
              child.once('exit', done);
              child.kill('SIGKILL');
            });
          },
        });
      }
    });
    child.once('exit', (code) => (clearTimeout(timer), fail(new Error(`test server exited with ${code}: ${err}`))));
  });
}
