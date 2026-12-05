import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from '../workflow.js';

// Card #55: helpers for the acceptance tests of card #42's file test (AC2.1), which these tests read and
// run but never change.
export const CARD42_TEST = 'tests/acceptance/card-42/AC2-profile-removal-retried.test.js';
export const card42Source = () => readFileSync(resolve(root, CARD42_TEST), 'utf8');

// The design (card file, Plan): the stub writer is told that removal has started by a marker file beside
// the profile folder, `<folder>.go`, not in it.
export const goMarker = (dir) => `${dir}.go`;

// Evaluates a constant expression made only of digits, underscores, `*`, `+` and spaces (`20000`, `20_000`,
// `20 * 1000`).
export function constant(expr) {
  const e = expr.trim().replace(/_/g, '');
  if (!/^[\d\s*+]+$/.test(e)) throw new Error(`not a plain number: ${expr}`);
  return e.split('+').reduce((sum, term) => sum + term.split('*').reduce((p, f) => p * Number(f), 1), 0);
}

// The stub writer's script as card #42's test runs it: the WRITER template with the file's numeric
// constants (`const NAME = <number>;`) put in for `${NAME}`.
export function writerScript(source = card42Source()) {
  const m = source.match(/const WRITER = `([\s\S]*?)`;/);
  if (!m) throw new Error(`${CARD42_TEST} defines no WRITER script`);
  return m[1].replace(/\$\{\s*(\w+)\s*\}/g, (_, name) => {
    const c = source.match(new RegExp(`const ${name} = ([^;\\n]+);`));
    if (!c) throw new Error(`${CARD42_TEST}: no constant ${name} for the WRITER script`);
    return String(constant(c[1]));
  });
}

// Runs vitest once, as a child, with the JSON reporter, and returns the result of the one test whose name
// starts with `name`: { status, duration, failureMessages }.
export function runVitest({ cwd, args, name, out }) {
  const vitest = resolve(root, 'node_modules/vitest/vitest.mjs');
  return new Promise((ok, fail) => {
    const child = spawn(process.execPath, [vitest, 'run', ...args, '--reporter=json', `--outputFile=${out}`], {
      cwd,
      stdio: 'ignore',
      env: { ...process.env, CI: 'true' },
    });
    child.on('error', fail);
    child.on('exit', () => {
      if (!existsSync(out)) return fail(new Error(`vitest wrote no report (${args.join(' ')})`));
      const report = JSON.parse(readFileSync(out, 'utf8'));
      const tests = report.testResults.flatMap((f) => f.assertionResults);
      const test = tests.find((t) => t.title.startsWith(name));
      if (!test) return fail(new Error(`vitest ran no test named ${name}: ${tests.map((t) => t.title).join(', ')}`));
      ok({ status: test.status, duration: test.duration, failureMessages: test.failureMessages });
    });
  });
}

// A copy of card #42's test file in a folder of its own inside node_modules/.cache (so it resolves vitest
// from the repository and the suite never collects it), with removeProfile replaced by a bare rmSync: no
// retries. Returns the folder; the caller removes it.
export function copyWithBareRemoval() {
  const cache = resolve(root, 'node_modules/.cache');
  mkdirSync(cache, { recursive: true });
  const dir = mkdtempSync(join(cache, 'card55-sensitivity-'));
  mkdirSync(join(dir, 'card-42'));
  mkdirSync(join(dir, 'card-36'));
  writeFileSync(join(dir, 'card-42', 'AC2-profile-removal-retried.test.js'), card42Source());
  writeFileSync(
    join(dir, 'workflow.js'),
    `export * from ${JSON.stringify(pathToFileURL(resolve(root, 'tests/acceptance/workflow.js')).href)};\n`,
  );
  writeFileSync(
    join(dir, 'card-36', 'browser.js'),
    "import { rmSync } from 'node:fs';\nexport function removeProfile(dir) {\n  rmSync(dir, { recursive: true, force: true });\n}\n",
  );
  return dir;
}

export const removeQuietly = (path) => rmSync(path, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
