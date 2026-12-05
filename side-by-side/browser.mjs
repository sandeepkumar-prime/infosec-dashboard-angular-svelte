// Card #34: a static server with SPA fallback, and headless Chrome driven over the DevTools protocol with
// Node's own WebSocket (no new dependency). One browser; every scenario gets a new tab (a fresh page load).
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { stopChrome, removeProfile } from '../tests/acceptance/card-36/browser.js';
import { chromePath } from '../tests/acceptance/kit-build.js';

export const WIDTH = 1440;
export const HEIGHT = 1000;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
// One clock for the whole run: the start of the run's current minute. Every tab's Date starts there and runs at
// real speed, so a time the app prints (E11's history line) reads the same on both apps, which run seconds apart
// and could otherwise straddle a minute. Timers are left alone.
export const CLOCK = Math.floor(Date.now() / 60000) * 60000;
const CLOCK_SCRIPT = `(() => { const R = Date, at = ${CLOCK}, start = R.now(), now = () => at + (R.now() - start);
  function D(...a) { return new.target ? (a.length ? new R(...a) : new R(now())) : new R(now()).toString(); }
  D.prototype = R.prototype; D.now = now; D.parse = R.parse; D.UTC = R.UTC;
  Object.defineProperty(R.prototype, 'constructor', { value: D, writable: true, configurable: true }); globalThis.Date = D; })();`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.txt': 'text/plain' };

// Serves a static build; any path that is not a file gets index.html (both apps are client-side routed).
export async function serve(dir) {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(dir, path);
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(dir, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((ok) => server.close(ok)) };
}

// Starts headless Chrome (TZ UTC, en-US) and returns a connection to its browser target.
export async function launch() {
  const profile = mkdtempSync(join(tmpdir(), 'sbs-chrome-'));
  const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--lang=en-US', `--window-size=${WIDTH},${HEIGHT}`, `--user-data-dir=${profile}`,
    '--remote-debugging-port=0', 'about:blank'];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  const group = process.platform !== 'win32';
  const chrome = spawn(chromePath(), args, { stdio: 'ignore', detached: group, env: { ...process.env, TZ: 'UTC', LANG: 'en_US.UTF-8' } });
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 300 && !existsSync(portFile); i++) await sleep(100);
  await sleep(200);
  const [port, path] = readFileSync(portFile, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = () => fail(new Error('DevTools socket failed')); });
  const cdp = new Cdp(ws);
  cdp.close = async () => { ws.close(); await stopChrome(chrome, 10000, { group }); removeProfile(profile); };
  return cdp;
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Set();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { ok, fail, method } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) fail(new Error(`${method}: ${m.error.message}`));
        else ok(m.result);
      } else if (m.method) for (const l of this.listeners) l(m);
    };
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail, method });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }
  // Resolves with the first event matching `method` (and session), or rejects after `ms`.
  once(method, sessionId, ms = 15000, test = () => true) {
    return new Promise((ok, fail) => {
      const timer = setTimeout(() => (this.listeners.delete(l), fail(new Error(`no ${method} within ${ms} ms`))), ms);
      const l = (m) => {
        if (m.method === method && (!sessionId || m.sessionId === sessionId) && test(m.params)) {
          clearTimeout(timer);
          this.listeners.delete(l);
          ok(m.params);
        }
      };
      this.listeners.add(l);
    });
  }
  // A new tab at 1440 x 1000 that loads `url`.
  async open(url) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Tab(this, targetId, sessionId);
    for (const m of ['Page.enable', 'Runtime.enable']) await page.send(m);
    await page.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    await page.send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK_SCRIPT });
    await page.goto(url);
    return page;
  }
}

// Page-side helpers every expression in the scenarios may use.
const HELPERS = `const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tx = (e) => (e?.textContent ?? '').replace(/\\s+/g, ' ').trim();
const col = (e, p = 'color') => (e ? getComputedStyle(e)[p] : null);
const ids = () => $$('.findings-table tbody td.col-id').map(tx);
const row = (id) => $$('.findings-table tbody tr').find((r) => tx(r.querySelector('.col-id')) === id);
const card = (l) => $$('.stat-card').find((c) => tx(c.querySelector('.stat-label')) === l);
const num = (e) => (e ? Number(tx(e).replace(/[^\\d.-]/g, '')) : null);
const pick = (sel, text) => { const all = $$(sel).filter((e) => e.getClientRects().length);
  return text == null ? all[0] : all.find((e) => tx(e) === text) ?? all.find((e) => tx(e).startsWith(text)) ?? all.find((e) => tx(e).includes(text)); };`;

class Tab {
  constructor(cdp, targetId, sessionId) { Object.assign(this, { cdp, targetId, sessionId }); }
  send(method, params) { return this.cdp.send(method, params, this.sessionId); }
  async goto(url) {
    const loaded = this.cdp.once('Page.loadEventFired', this.sessionId);
    await this.send('Page.navigate', { url });
    await loaded;
    await this.settle();
  }
  async reload() {
    const loaded = this.cdp.once('Page.loadEventFired', this.sessionId);
    await this.send('Page.reload');
    await loaded;
    await this.settle();
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: `(async () => { ${HELPERS}\nreturn (${expr}); })()`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).split('\n')[0]} in: ${expr.replace(/\s+/g, ' ').slice(0, 60)}`);
    return r.result.value;
  }
  // Waits until the visible text has stopped changing and no finite animation or transition runs.
  settle() {
    return this.eval(`(async () => { let last = null, still = 0;
      for (let i = 0; i < 80 && still < 2; i++) { await new Promise((r) => setTimeout(r, 100));
        const t = document.body ? document.body.innerText : '';
        const moving = document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect?.getComputedTiming().endTime));
        still = t === last && !moving ? still + 1 : 0; last = t; }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
  }
  async point(sel, text, inner, where = 'centre') {
    const r = await this.eval(`(() => { let e = pick(${JSON.stringify(sel)}, ${JSON.stringify(text ?? null)});
      if (e && ${JSON.stringify(inner ?? null)}) e = e.querySelector(${JSON.stringify(inner ?? 'x')});
      if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'nearest' }); const b = e.getBoundingClientRect();
      return { x: ${where === 'left' ? 'b.left + 40' : 'b.left + b.width / 2'}, y: b.top + b.height / 2 }; })()`);
    if (!r) throw new Error(`nothing matches ${sel}${text ? ` "${text}"` : ''}${inner ? ` ${inner}` : ''}`);
    return r;
  }
  async click(sel, text, inner, where) {
    const { x, y } = await this.point(sel, text, inner, where);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (const type of ['mousePressed', 'mouseReleased']) await this.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    this.clickedAt = Date.now();
    await this.settle();
  }
  async hover(sel, text) {
    const { x, y } = await this.point(sel, text);
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.settle();
  }
  async key(key) {
    const codes = { Escape: ['Escape', 27], Backspace: ['Backspace', 8], '/': ['Slash', 191] };
    const [code, vk] = codes[key];
    const text = key.length === 1 ? key : undefined;
    await this.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: vk, text });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
    await this.settle();
  }
  async type(sel, text) {
    await this.eval(`pick(${JSON.stringify(sel)}).focus()`);
    await this.send('Input.insertText', { text });
    await this.settle();
  }
  // Chooses the option whose text is `text`, as a person would; fires input and change.
  async select(sel, text) {
    const ok = await this.eval(`(() => { const s = pick(${JSON.stringify(sel)}); const i = [...s.options].findIndex((o) => o.text.trim() === ${JSON.stringify(text)});
      if (i < 0) return false; s.focus(); s.selectedIndex = i; for (const t of ['input', 'change']) s.dispatchEvent(new Event(t, { bubbles: true })); return true; })()`);
    if (!ok) throw new Error(`no option "${text}" in ${sel}`);
    await this.settle();
  }
  // The full content at 1440 px: the viewport is made as tall as the scrolled content, then put back.
  async screenshot() {
    const h = await this.eval(`Math.max(${HEIGHT}, ...$$('body, .content, .drawer').map((e) => e.getBoundingClientRect().top + e.scrollHeight))`);
    await this.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: Math.ceil(h), deviceScaleFactor: 1, mobile: false });
    await this.settle();
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    await this.send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
    await this.settle();
    return Buffer.from(data, 'base64');
  }
  close() { return this.cdp.send('Target.closeTarget', { targetId: this.targetId }); }
}
