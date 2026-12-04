// Shared helper for the "existing tests unchanged" tests: one list of every test file's git blob id,
// tests/acceptance/pins.json, refreshed with `npm run pins:refresh`. Shared helpers are not on the list,
// so a fix to a helper changes no test file and not the list. Nothing pins this file either.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

export const root = resolve(import.meta.dirname, '../..');
export const PINS_PATH = 'tests/acceptance/pins.json';

const SKIP = new Set(['node_modules', '.git', '.svelte-kit', 'build', 'dist']);

// git's blob id: sha1 of "blob <length>\0" followed by the bytes.
export const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

// A shared helper: a .js file under tests/acceptance that is not a test.
export const isHelper = (path) => path.startsWith('tests/acceptance/') && path.endsWith('.js') && !/\.test\./.test(path);

const isTest = (path) => /\.test\.[^/]+$/.test(path) || /^tests\/acceptance\/[^/]+\.sh$/.test(path);

function walk(base, dir, out) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(base, full, out);
    else out.push(relative(base, full).split(sep).join('/'));
  }
  return out;
}

// Every test file: *.test.* under src/ and tests/, and the .sh acceptance scripts, sorted.
export function testFiles(base = root) {
  return [...walk(base, join(base, 'src'), []), ...walk(base, join(base, 'tests'), [])].filter(isTest).sort();
}

export function readPins(base = root) {
  return JSON.parse(readFileSync(join(base, PINS_PATH), 'utf8'));
}

// The list's text for the files on disk: sorted, one entry per line.
export function pinsText(base = root) {
  const pins = Object.fromEntries(testFiles(base).map((f) => [f, blobId(readFileSync(join(base, f)))]));
  return JSON.stringify(pins, null, 2) + '\n';
}

// The given files, in order, that are not on the list, cannot be read, or differ from their id.
export function changedAgainstPins(files, { pins = readPins(), read = (file) => readFileSync(join(root, file)) } = {}) {
  return files.filter((file) => {
    if (!Object.hasOwn(pins, file)) return true;
    let bytes;
    try {
      bytes = read(file);
    } catch {
      return true;
    }
    return blobId(bytes) !== pins[file];
  });
}
