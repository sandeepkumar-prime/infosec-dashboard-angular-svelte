// Card #36's browser helper: the built app served locally and driven in headless Chrome over the
// Chrome DevTools Protocol, with Node's built-in WebSocket (no new dependency). It can click, read the
// URL and the tab title, and tell a client-side navigation from a full page reload.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildInCopy, removeCopy, outputOf, serve, chromePath } from '../kit-build.js';

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

// Removes Chrome's profile folder. Chrome's helper processes can still write into it for a moment after
// the main process has gone, which makes a plain removal fail with ENOTEMPTY; Node's own retry (linear
// back-off, about 5.5 s in all) waits them out. A real failure still throws after the last try.
export function removeProfile(dir) {
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

// True while any process of the group led by `pid` is alive (signal 0 sends nothing).
function groupAlive(pid) {
  try {
    process.kill(-pid, 0);
    return true;
  } catch (e) {
    return e.code !== 'ESRCH';
  }
}

// Stops Chrome and resolves once its process has exited (Node has reaped it) and, where Chrome leads its
// own process group (`group: true`: started detached, not on Windows), once every helper of that group
// has gone too: a helper that outlives the main process can write into the profile after it is removed.
// Resolves at once when Chrome never started or has already gone; rejects after `timeout` ms, so a hang
// fails loudly.
export function stopChrome(child, timeout = 10000, { group = false } = {}) {
  if (child.pid === undefined) return Promise.resolve();
  const end = Date.now() + timeout;
  const exited = child.exitCode !== null || child.signalCode !== null;
  const mainGone = exited
    ? Promise.resolve()
    : new Promise((ok, fail) => {
        const timer = setTimeout(() => fail(new Error(`Chrome (pid ${child.pid}) did not exit within ${timeout} ms`)), timeout);
        child.once('exit', () => {
          clearTimeout(timer);
          ok();
        });
      });
  if (group) {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch (e) {
      if (e.code !== 'ESRCH') throw e;
    }
  } else if (!exited) {
    child.kill('SIGKILL');
  }
  return mainGone.then(async () => {
    while (group && groupAlive(child.pid)) {
      if (Date.now() > end) throw new Error(`Chrome's helpers (group ${child.pid}) did not exit within ${timeout} ms`);
      await sleep(50);
    }
  });
}

async function waitUntil(fn, timeout, what) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      const v = await fn();
      if (v) return v;
    } catch (e) {
      last = e;
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${what}${last ? `: ${last.message}` : ''}`);
}

class Page {
  constructor(ws) {
    this.ws = ws;
    this.next = 1;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      const p = msg.id && this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      msg.error ? p.fail(new Error(msg.error.message)) : p.ok(msg.result);
    });
  }

  send(method, params = {}) {
    const id = this.next++;
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  // The value of a JavaScript expression in the page.
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }

  // Waits until the expression is truthy in the page; returns its value.
  waitFor(expression, timeout = 10000) {
    return waitUntil(() => this.eval(expression), timeout, expression);
  }

  // Opens a URL as a person typing it in the address bar (a full load).
  async goto(url) {
    await this.send('Page.navigate', { url });
    await this.waitFor(`document.readyState === 'complete'`);
  }

  // A real mouse click at the centre of the first element matching the selector.
  async click(selector) {
    const box = await this.waitFor(
      `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null;
        const r = el.getBoundingClientRect(); return r.width && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`,
    );
    for (const type of ['mousePressed', 'mouseReleased']) {
      await this.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
    }
  }

  path() {
    return this.eval('location.pathname');
  }
}

// Card #46: Chrome start-ups are gated across test workers (separate processes), so no more start at once
// than the machine has CPUs. A slot is a folder made atomically under SLOTS, holding its owner's pid; a slot
// whose owner has died is taken over, so a killed run cannot block the next one. Time spent waiting for a
// slot does not count against Chrome's start-up time.
const SLOTS = join(tmpdir(), 'securescope-chrome-slots');
const SLOT_COUNT = Math.max(1, availableParallelism());
const START_WAIT = 30000;
const START_TRIES = 2;
const STOP_WAIT = 30000;

// Settles as `promise` does, or rejects after `ms`.
function within(promise, ms, what) {
  let timer;
  const late = new Promise((_, fail) => {
    timer = setTimeout(() => fail(new Error(`${what} did not answer within ${ms} ms`)), ms);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// True when the slot's owner is gone: its pid is dead, or it never wrote one within 5 s of taking it.
function stale(slot) {
  try {
    const pid = Number(readFileSync(join(slot, 'pid'), 'utf8'));
    return !(pid > 0 && alive(pid));
  } catch {
    try {
      return Date.now() - statSync(slot).mtimeMs > 5000;
    } catch {
      return false;
    }
  }
}

function releaseSlot(slot) {
  rmSync(slot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

async function takeSlot() {
  mkdirSync(SLOTS, { recursive: true });
  for (;;) {
    for (let i = 0; i < SLOT_COUNT; i++) {
      const slot = join(SLOTS, `slot-${i}`);
      try {
        mkdirSync(slot);
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        if (stale(slot)) releaseSlot(slot);
        continue;
      }
      writeFileSync(join(slot, 'pid'), String(process.pid));
      return slot;
    }
    await sleep(50 + Math.random() * 100);
  }
}

// Starts one headless Chrome in a fresh profile and waits for its DevTools page. Resolves to
// { chrome, group, profile, ws, page }; on failure stops that Chrome, removes its profile and throws.
async function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'card36-chrome-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,800',
    `--user-data-dir=${profile}`,
    '--remote-debugging-port=0',
    'about:blank',
  ];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  // Chrome leads its own process group, so it can be stopped with its helpers.
  const group = process.platform !== 'win32';
  const chrome = spawn(chromePath(), args, { stdio: 'ignore', detached: group });
  let ws;
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    const port = await waitUntil(() => existsSync(portFile) && readFileSync(portFile, 'utf8').split('\n')[0], START_WAIT, 'Chrome');
    // Every step below is bounded, so a Chrome that stalls part way is stopped and retried, not waited on.
    const target = await waitUntil(async () => {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(2000) });
      return (await res.json()).find((t) => t.type === 'page');
    }, 10000, 'a Chrome page');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(new Error('DevTools socket did not open within 10000 ms')), 10000);
      ws.addEventListener('open', () => (clearTimeout(timer), ok()), { once: true });
      ws.addEventListener('error', () => (clearTimeout(timer), fail(new Error('DevTools socket failed'))), { once: true });
    });
    const page = new Page(ws);
    await within(page.send('Page.enable'), 10000, 'Page.enable');
    await within(page.send('Runtime.enable'), 10000, 'Runtime.enable');
    return { chrome, group, profile, ws, page };
  } catch (e) {
    ws?.close();
    try {
      await stopChrome(chrome, 10000, { group });
      removeProfile(profile);
    } catch (closeError) {
      throw new AggregateError([e, closeError], `${e.message}; then closing Chrome failed: ${closeError.message}`);
    }
    throw e;
  }
}

// Starts headless Chrome under the start-up gate, trying once more with a fresh profile if the first start
// times out. Returns { page, pid, profile, close }; close() settles once Chrome and its helpers have exited
// and its profile is removed.
export async function launchChrome() {
  const errors = [];
  for (let attempt = 1; attempt <= START_TRIES; attempt++) {
    const slot = await takeSlot();
    let started;
    try {
      started = await startChrome();
    } catch (e) {
      errors.push(e);
      if (e instanceof AggregateError) break;
      continue;
    } finally {
      releaseSlot(slot);
    }
    const { chrome, group, profile, ws, page } = started;
    return {
      page,
      pid: chrome.pid,
      profile,
      // 30 s, not 10: many sessions closing at once on a loaded machine can take Chrome's group past 10 s to go.
      close: async () => {
        ws.close();
        await stopChrome(chrome, STOP_WAIT, { group });
        removeProfile(profile);
      },
    };
  }
  if (errors.length === 1) throw errors[0];
  throw new AggregateError(errors, `Chrome did not start in ${errors.length} tries: ${errors.map((e) => e.message).join('; ')}`);
}

// Builds the app in a copy, serves it and starts Chrome. Returns { url, page, pid, profile, close }, where
// pid is Chrome's and profile its folder; close() returns a promise that settles once both are gone.
export async function openApp() {
  const copy = buildInCopy();
  const out = outputOf(copy);
  if (!existsSync(join(out, 'index.html'))) throw new Error(`no index.html in ${out}`);
  const server = await serve(out);
  let browser;
  try {
    browser = await launchChrome();
  } catch (e) {
    await server.close();
    removeCopy(copy);
    throw e;
  }
  return {
    url: server.url,
    page: browser.page,
    pid: browser.pid,
    profile: browser.profile,
    // Waits for Chrome and its helpers to exit before removing its profile, so their last writes can
    // neither fail the removal nor put the folder back after it. Only then does the server stop and answer
    // its open requests, and only after that is the build copy deleted, so no request can find its files
    // gone. If Chrome's close fails, the server and the copy still go, and Chrome's error is thrown.
    close: async () => {
      try {
        await browser.close();
      } finally {
        await server.close();
        removeCopy(copy);
      }
    },
  };
}
