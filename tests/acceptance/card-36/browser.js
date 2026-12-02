// Card #36's browser helper: the built app served locally and driven in headless Chrome over the
// Chrome DevTools Protocol, with Node's built-in WebSocket (no new dependency). It can click, read the
// URL and the tab title, and tell a client-side navigation from a full page reload.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

// Builds the app in a copy, serves it and starts Chrome. Returns { url, page, pid, profile, close }, where
// pid is Chrome's and profile its folder; close() returns a promise that settles once both are gone.
export async function openApp() {
  const copy = buildInCopy();
  const out = outputOf(copy);
  if (!existsSync(join(out, 'index.html'))) throw new Error(`no index.html in ${out}`);
  const server = await serve(out);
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
  // Chrome leads its own process group, so close() can stop its helpers with it.
  const group = process.platform !== 'win32';
  const chrome = spawn(chromePath(), args, { stdio: 'ignore', detached: group });
  // Waits for Chrome and its helpers to exit before removing its profile, so their last writes can
  // neither fail the removal nor put the folder back after it.
  const close = async () => {
    server.close();
    removeCopy(copy);
    await stopChrome(chrome, 10000, { group });
    removeProfile(profile);
  };
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    const port = await waitUntil(() => existsSync(portFile) && readFileSync(portFile, 'utf8').split('\n')[0], 20000, 'Chrome');
    const target = await waitUntil(async () => {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      return list.find((t) => t.type === 'page');
    }, 10000, 'a Chrome page');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, fail) => {
      ws.addEventListener('open', ok, { once: true });
      ws.addEventListener('error', () => fail(new Error('DevTools socket failed')), { once: true });
    });
    const page = new Page(ws);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    return {
      url: server.url,
      page,
      pid: chrome.pid,
      profile,
      close: () => {
        ws.close();
        return close();
      },
    };
  } catch (e) {
    // A failing close() must not hide why opening the app failed: report both.
    try {
      await close();
    } catch (closeError) {
      throw new AggregateError([e, closeError], `${e.message}; then closing Chrome failed: ${closeError.message}`);
    }
    throw e;
  }
}
