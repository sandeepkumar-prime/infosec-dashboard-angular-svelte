// Card #52's own view of the repository's test files and shared helpers, written apart from
// tests/acceptance/pins.js so the acceptance tests do not trust the code they check.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export const SKIP_DIRS = new Set(['node_modules', '.git', '.svelte-kit', 'build', 'dist']);

// git's blob id: sha1 of "blob <length>\0" followed by the bytes.
export const gitBlobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

function walk(base, dir, out) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(base, full, out);
    else out.push(relative(base, full).split(sep).join('/'));
  }
  return out;
}

// Every file under src/ and tests/, as repository paths with forward slashes, sorted.
export const allFiles = (base) => [...walk(base, join(base, 'src'), []), ...walk(base, join(base, 'tests'), [])].sort();

// A test file: any *.test.* file, and the .sh acceptance scripts directly in tests/acceptance.
export const isTestFile = (path) => /\.test\.[^/]+$/.test(path) || /^tests\/acceptance\/[^/]+\.sh$/.test(path);

// A shared helper: a .js file under tests/acceptance that is not a test.
export const isSharedHelper = (path) => path.startsWith('tests/acceptance/') && path.endsWith('.js') && !/\.test\./.test(path);

export const testFilesIn = (base) => allFiles(base).filter(isTestFile);
export const helpersIn = (base) => allFiles(base).filter(isSharedHelper);

// Every "existing tests unchanged" test of an earlier card.
export const pinTestsIn = (base) =>
  allFiles(base).filter((p) => /^tests\/acceptance\/card-\d+\/AC\d+-(builds-)?existing-tests-unchanged\.test\.js$/.test(p) && !p.startsWith('tests/acceptance/card-52/'));

// The test-file paths a pin test names, as quoted literals.
export const namedTestFiles = (text) =>
  [...new Set([...text.matchAll(/'((?:src|tests)\/[^']+)'/g)].map((m) => m[1]).filter(isTestFile))].sort();

// The shared-helper paths a file names as quoted repository paths.
export const namedHelpers = (text) =>
  [...new Set([...text.matchAll(/['"`](tests\/acceptance\/[^'"`]+)['"`]/g)].map((m) => m[1]).filter(isSharedHelper))].sort();

export const read = (base, path) => readFileSync(join(base, path));
