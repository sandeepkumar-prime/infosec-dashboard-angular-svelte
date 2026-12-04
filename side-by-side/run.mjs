// Card #34: side-by-side run of the Angular reference and this Svelte app. `npm run side-by-side` takes both
// static builds (building the Svelte one if missing), runs every scenario A1-F6 of the reference's
// docs/MIGRATION_VALIDATION.md on both from a fresh page load in headless Chrome at 1440 px (TZ UTC), compares
// the readings, the expected results and the screenshots, runs the 24 ported unit tests, and writes report.json
// and report.md to SBS_REPORT_DIR (default side-by-side/report). Exit 1 on any difference.
// `node side-by-side/run.mjs --judge <file>` judges recorded results ({ scenarios }) the same way, without a browser.
//
// Env: ANGULAR_DIR (reference checkout, read only), ANGULAR_DIST (its build, default <ANGULAR_DIR>/dist/securescope-360),
// ANGULAR_NODE (the Node version that built it; the workflow sets it), SVELTE_DIST (default build/), SBS_ONLY (comma list of scenario ids, for a quick look).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
export const PIXEL_LIMIT = 0.005;
const SCREENSHOT_IDS = /^(A[2-8]|B\d+|C[1-4]|E1|E6)$/;

// JSON with sorted keys, so key order never decides equality; timing is not compared between the apps.
const canon = (v) => Array.isArray(v) ? `[${v.map(canon).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v ?? null);
const compared = (r) => { const { timing, ...rest } = r ?? {}; return canon(rest); };
const short = (v) => { const s = JSON.stringify(v) ?? 'none'; return s.length > 160 ? `${s.slice(0, 157)}...` : s; };

function readingDifference(a = {}, s = {}) {
  const out = [];
  for (const k of ['error', 'address', 'title']) if (canon(a[k]) !== canon(s[k])) out.push(`${k}: Angular ${short(a[k])} / Svelte ${short(s[k])}`);
  if (canon(a.text) !== canon(s.text)) {
    const onlyA = (a.text ?? []).filter((l) => !(s.text ?? []).includes(l)), onlyS = (s.text ?? []).filter((l) => !(a.text ?? []).includes(l));
    out.push(onlyA.length || onlyS.length ? `text: only Angular ${short(onlyA.slice(0, 4))}${onlyA.length > 4 ? ` (+${onlyA.length - 4})` : ''}; only Svelte ${short(onlyS.slice(0, 4))}${onlyS.length > 4 ? ` (+${onlyS.length - 4})` : ''}` : 'text: same lines, other order');
  }
  for (const k of new Set([...Object.keys(a.extra ?? {}), ...Object.keys(s.extra ?? {})])) {
    if (canon(a.extra?.[k]) !== canon(s.extra?.[k])) out.push(`extra.${k}: Angular ${short(a.extra?.[k])} / Svelte ${short(s.extra?.[k])}`);
  }
  if (canon(a.file) !== canon(s.file)) out.push(`file: Angular ${short(a.file?.name ?? null)} / Svelte ${short(s.file?.name ?? null)}${a.file && s.file ? ' (content differs)' : ''}`);
  return out.length ? out : ['readings differ'];
}

// Every problem of one scenario: readings that differ, expected results that fail, screenshots over the limit.
export function judge(s) {
  const problems = [];
  if (compared(s.readings?.angular) !== compared(s.readings?.svelte)) problems.push(...readingDifference(s.readings?.angular, s.readings?.svelte));
  for (const c of s.checks ?? []) if (!c.ok) problems.push(`expected: ${c.name}`);
  for (const sh of s.screenshots ?? []) if (!(sh.ratio <= PIXEL_LIMIT)) problems.push(`screenshot ${sh.state}: ${(sh.ratio * 100).toFixed(2)}% of pixels differ`);
  return problems;
}

if (process.argv[2] === '--judge') {
  const { scenarios = [] } = JSON.parse(readFileSync(process.argv[3], 'utf8'));
  let failed = 0;
  for (const s of scenarios) {
    const p = judge(s);
    if (p.length) (failed++, console.log(`${s.id}: ${p.join('; ')}`));
  }
  console.log(`${scenarios.length - failed} of ${scenarios.length} scenarios pass`);
  process.exit(failed ? 1 : 0);
}

const { launch, serve } = await import('./browser.mjs');
const { SCENARIOS } = await import('./scenarios.mjs');
const { diff } = await import('./png.mjs');
const { failedChecks } = await import('./tests/expected.js');

const dirOf = (v, d) => (isAbsolute(v ?? d) ? v ?? d : resolve(root, v ?? d));
const reportDir = dirOf(process.env.SBS_REPORT_DIR, 'side-by-side/report');
const angularDir = process.env.ANGULAR_DIR;
if (!angularDir || !existsSync(join(angularDir, 'docs/MIGRATION_VALIDATION.md'))) throw new Error('Set ANGULAR_DIR to the Angular reference checkout');
const builds = { angular: dirOf(process.env.ANGULAR_DIST, join(angularDir, 'dist/securescope-360')), svelte: dirOf(process.env.SVELTE_DIST, join(root, 'build')) };
if (!existsSync(join(builds.svelte, 'index.html'))) execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit' });
const git = (dir) => execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
rmSync(reportDir, { recursive: true, force: true });
mkdirSync(join(reportDir, 'shots'), { recursive: true });
const only = process.env.SBS_ONLY?.split(',');

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function until(tab, expr, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) if (await tab.eval(expr)) return true; else await sleep(100);
  return false;
}

// Runs one scenario on one app from a fresh tab; returns its reading and screenshot files.
async function play(cdp, base, sc, app) {
  const reading = { extra: {} }, shots = [];
  const downloads = join(reportDir, 'downloads', `${sc.id}-${app}`);
  mkdirSync(downloads, { recursive: true });
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', downloadPath: downloads, eventsEnabled: true });
  const tab = await cdp.open(base + sc.path);
  // Visible text: innerText without screen-reader-only elements (1 x 1 px, absolutely placed: SvelteKit's route
  // announcer), which no one sees; each is put back at once.
  const snap = async () => Object.assign(reading, await tab.eval(`(() => {
    const hidden = $$('body *').filter((e) => e.offsetWidth <= 1 && e.offsetHeight <= 1 && tx(e) && getComputedStyle(e).position === 'absolute');
    const saved = hidden.map((e) => [e, e.style.display]);
    hidden.forEach((e) => (e.style.display = 'none'));
    const text = document.body.innerText.split('\\n').map((l) => l.replace(/\\s+/g, ' ').trim()).filter(Boolean);
    saved.forEach(([e, d]) => (e.style.display = d));
    return { address: location.pathname + location.search, title: document.title, text }; })()`));
  const put = (key, value) => {
    const [k, sub] = key.endsWith('[]') ? [key.slice(0, -2)] : key.split(/\.(.*)/s);
    if (key.endsWith('[]')) (reading.extra[k] ??= []).push(value);
    else if (sub !== undefined) (reading.extra[k] ??= {})[sub] = value;
    else reading.extra[k] = value;
  };
  const shoot = async (state) => {
    const file = `shots/${sc.id}-${state}-${app}.png`;
    writeFileSync(join(reportDir, file), await tab.screenshot());
    shots.push({ state, file });
  };
  let snapped = false;
  try {
    for (const [op, a, b, c] of sc.steps) {
      if (op === 'click') await tab.click(a, b, c);
      else if (op === 'clickLeft') await tab.click(a, null, null, 'left');
      else if (op === 'hover') await tab.hover(a, b);
      else if (op === 'type') await tab.type(a, b);
      else if (op === 'select') await tab.select(a, b);
      else if (op === 'key') await tab.key(a);
      else if (op === 'reload') await tab.reload();
      else if (op === 'eval') await tab.eval(a);
      else if (op === 'read') put(a, await tab.eval(b));
      else if (op === 'shot') await shoot(a);
      else if (op === 'snapshot') (await snap(), (snapped = true));
      else if (op === 'clear') {
        const n = await tab.eval(`(e => (e.focus(), e.value.length))(pick(${JSON.stringify(a)}))`);
        for (let i = 0; i < n; i++) await tab.key('Backspace');
      } else if (op === 'waitNoToast') (await until(tab, `!$$('.toast').length`, 8000), await tab.settle());
      else if (op === 'toastGone') {
        const gone = await until(tab, `!pick('.toast', ${JSON.stringify(a)})`, 8000);
        reading.timing = { toastGoneMs: gone ? Date.now() - tab.clickedAt : null };
      } else if (op === 'lift') {
        for (const label of await tab.eval(`$$('.stat-card').map((c) => tx(c.querySelector('.stat-label')))`)) {
          await tab.hover('.stat-card', label);
          put(`lift.${label}`, await tab.eval(`(m => m !== 'none' && new DOMMatrix(m).m42 < 0)(getComputedStyle(pick('.stat-card', ${JSON.stringify(label)})).transform)`));
        }
      } else if (op === 'export') {
        const done = new Set();
        const listener = (m) => m.method === 'Browser.downloadProgress' && m.params.state === 'completed' && done.add(m.params.guid);
        cdp.listeners.add(listener);
        const begin = cdp.once('Browser.downloadWillBegin', null, 3000).catch(() => null);
        await tab.click('button', 'Export CSV');
        const d = await begin;
        for (let i = 0; d && i < 100 && !done.has(d.guid); i++) await sleep(100);
        cdp.listeners.delete(listener);
        reading.file = d ? { name: d.suggestedFilename, content: readFileSync(join(downloads, d.guid), 'utf8') } : null;
      } else throw new Error(`unknown step ${op}`);
    }
  } catch (e) {
    reading.error = e.message.split('\n')[0];
  }
  if (!snapped) await snap();
  for (const [k, expr] of Object.entries(sc.extra ?? {})) {
    try { reading.extra[k] = await tab.eval(expr); } catch (e) { reading.extra[k] = `error: ${e.message.split('\n')[0].slice(0, 80)}`; }
  }
  if (sc.shot) await shoot('final');
  await tab.close();
  return { reading, shots };
}

const servers = { angular: await serve(builds.angular), svelte: await serve(builds.svelte) };
const cdp = await launch();
const scenarios = [];
const started = Date.now();
try {
  for (const sc of SCENARIOS.filter((s) => !only || only.includes(s.id))) {
    const out = { id: sc.id, pass: false, difference: '', freshLoad: !sc.build, readings: {}, screenshots: [] };
    if (sc.build) {
      for (const app of ['angular', 'svelte']) out.readings[app] = { extra: { build: existsSync(join(builds[app], 'index.html')) ? 'ok' : 'missing' } };
    } else {
      const runs = {};
      for (const app of ['angular', 'svelte']) {
        runs[app] = await play(cdp, servers[app].url, sc, app);
        out.readings[app] = runs[app].reading;
      }
      for (const { state, file } of runs.angular.shots) {
        const other = runs.svelte.shots.find((s) => s.state === state)?.file;
        const d = `shots/${sc.id}-${state}-diff.png`;
        const ratio = other ? diff(join(reportDir, file), join(reportDir, other), join(reportDir, d)) : 1;
        out.screenshots.push({ state, angular: file, svelte: other ?? null, diff: other ? d : null, ratio });
      }
    }
    const failed = failedChecks(sc.id, out.readings.svelte);
    out.checks = failed.length ? failed.map((name) => ({ name, ok: false })) : [{ name: 'expected result', ok: true }];
    out.angularChecks = failedChecks(sc.id, out.readings.angular);
    const problems = judge(out);
    Object.assign(out, { pass: problems.length === 0, difference: problems.join('; ') });
    scenarios.push(out);
    console.log(`${sc.id} ${out.pass ? 'pass' : `differs: ${out.difference}`}`);
  }
} finally {
  await cdp.close();
  await servers.angular.close();
  await servers.svelte.close();
}

// The 24 ported unit tests (MIGRATION_VALIDATION.md G), run with Vitest and listed one to one.
const map = JSON.parse(readFileSync(join(root, 'side-by-side/ported-tests.json'), 'utf8'));
const vitestOut = join(reportDir, 'ported-vitest.json');
spawnSync('npx', ['vitest', 'run', ...new Set(map.map((e) => e.svelteFile)), '--reporter=json', `--outputFile=${vitestOut}`], { cwd: root, stdio: 'ignore' });
const results = existsSync(vitestOut) ? JSON.parse(readFileSync(vitestOut, 'utf8')).testResults : [];
const ported = map.map((e) => {
  const file = results.find((r) => r.name.endsWith(e.svelteFile));
  const t = file?.assertionResults.find((a) => a.title === e.svelteTest);
  return { spec: e.spec, angularTest: e.angularTest, svelteFile: e.svelteFile, svelteTest: e.svelteTest, status: t?.status ?? 'not run' };
});

const report = {
  angular: { commit: git(angularDir), node: process.env.ANGULAR_NODE ?? 'unknown (set ANGULAR_NODE)', build: builds.angular },
  svelte: { commit: process.env.GITHUB_SHA ?? git(root), node: process.version },
  browser: { headless: true, timezone: 'UTC', lang: 'en-US' },
  viewport: { width: 1440, height: 1000 },
  seconds: Math.round((Date.now() - started) / 1000),
  scenarios, ported,
};
writeFileSync(join(reportDir, 'report.json'), JSON.stringify(report, null, 2));
const cell = (s) => s.replace(/\|/g, '/').replace(/\n/g, ' ');
const passed = scenarios.filter((s) => s.pass).length, portedOk = ported.filter((p) => p.status === 'passed').length;
writeFileSync(join(reportDir, 'report.md'), [
  '# Side-by-side report (card #34)', '',
  `Angular ${report.angular.commit.slice(0, 8)} on Node ${report.angular.node}; Svelte ${report.svelte.commit.slice(0, 8)} on Node ${report.svelte.node}; headless Chrome, 1440 px, TZ UTC.`, '',
  `Scenarios: ${passed} of ${scenarios.length} pass. Ported unit tests: ${portedOk} of ${ported.length} passed.`, '',
  '| Scenario | Result | Screenshots (Angular / Svelte / difference, share of pixels) |', '|---|---|---|',
  ...scenarios.map((s) => `| ${s.id} | ${s.pass ? 'pass' : `differs: ${cell(s.difference)}`} | ${s.screenshots.map((x) => `${x.state}: ${x.angular} / ${x.svelte} / ${x.diff} (${(x.ratio * 100).toFixed(2)}%)`).join('<br>')} |`),
  '', '## Ported unit tests', '', '| Angular spec | Angular test | Svelte file | Svelte test | Status |', '|---|---|---|---|---|',
  ...ported.map((p) => `| ${p.spec} | ${p.angularTest} | ${p.svelteFile} | ${cell(p.svelteTest)} | ${p.status} |`), '',
].join('\n'));
console.log(`side-by-side: ${passed} of ${scenarios.length} scenarios pass, ${portedOk} of ${ported.length} ported tests passed; report in ${reportDir}`);
process.exit(passed === scenarios.length && portedOk === ported.length && scenarios.length === SCENARIOS.length ? 0 : 1);
