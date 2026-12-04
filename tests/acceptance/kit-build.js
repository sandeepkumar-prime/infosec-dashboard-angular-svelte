// Shared helpers for card #35's acceptance tests: build the app in a copy of its own, serve the output, render it in Chrome.
import { execFileSync, execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { root } from './workflow.js';

// Folders a build does not need, or that one build writes and another must not share.
const SKIP = new Set(['node_modules', '.git', '.svelte-kit', 'build', 'dist', 'tests', 'docs']);

export function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? filesUnder(p) : [p];
  });
}

// Runs the app's own build (`vite build`) in a temporary copy of the repository, so builds run by
// test files in parallel never share `.svelte-kit/` or the output folder. Returns the copy's folder.
export function buildInCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'kit-build-'));
  for (const name of readdirSync(root)) {
    if (!SKIP.has(name)) cpSync(join(root, name), join(dir, name), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'dir');
  execFileSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build'], {
    cwd: dir,
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'production' },
  });
  return dir;
}

export function removeCopy(dir) {
  if (dir) rmSync(dir, { recursive: true, force: true });
}

// The adapter's output folder in a built copy: SvelteKit's adapter-static writes `build/`.
export const outputOf = (dir) => resolve(dir, 'build');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

// A static server with a single-page-app fallback to index.html, on a free port. Resolves to { url, close }.
// A request it cannot answer from its files (a bad path, or a file gone, as when its folder is deleted) gets
// an error status: it never throws, so it cannot fail a test run.
// close() stops taking requests, ends kept-alive connections with no open request, and returns a promise
// that settles once every open request has been answered (at most CLOSE_WAIT ms, then any connection still
// open is cut). It never rejects, so callers that do not wait for it are safe.
const CLOSE_WAIT = 5000;

export function serve(dir) {
  const server = createServer((req, res) => {
    let path;
    try {
      path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    } catch {
      res.writeHead(400).end();
      return;
    }
    let file = join(dir, path);
    try {
      if (!file.startsWith(dir) || !existsSync(file) || !statSync(file).isFile()) file = join(dir, 'index.html');
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  let closing;
  const close = () => {
    closing ??= new Promise((ok) => {
      const timer = setTimeout(() => server.closeAllConnections(), CLOSE_WAIT);
      timer.unref();
      server.close(() => (clearTimeout(timer), ok()));
      server.closeIdleConnections();
    });
    return closing;
  };
  return new Promise((ok) =>
    server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}`, close })),
  );
}

// Headless Chrome: CHROME_PATH, else the usual places. Throws when none is found, so a missing browser fails the test.
export function chromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error(`No Chrome found; set CHROME_PATH. Looked in: ${candidates.join(', ')}`);
  return found;
}

// The page's DOM after scripts ran, as Chrome sees it.
export function renderedDom(url) {
  const args = ['--headless=new', '--disable-gpu', '--no-first-run', '--virtual-time-budget=8000', '--dump-dom', url];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  return new Promise((ok, fail) =>
    execFile(chromePath(), args, { encoding: 'utf8', timeout: 45000 }, (err, stdout) => (err ? fail(err) : ok(stdout))),
  );
}
