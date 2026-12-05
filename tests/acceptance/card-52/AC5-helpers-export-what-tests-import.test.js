import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { dirname, join, normalize, sep } from 'node:path';
import { root } from '../workflow.js';
import { allFiles, isSharedHelper, isTestFile, read } from './files.js';

const posix = (p) => p.split(sep).join('/');

// Names imported from relative paths: braces (a, b as c), a default, or both. A namespace import
// (star as n) needs no particular name.
function importsOf(file, text) {
  const out = [];
  for (const m of text.matchAll(/import\s+([^'";]+?)\s+from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const target = posix(normalize(join(dirname(file), m[2])));
    const clause = m[1].trim();
    const names = [];
    const def = clause.match(/^([A-Za-z_$][\w$]*)\s*(,|$)/);
    if (def) names.push('default');
    const braces = clause.match(/\{([\s\S]*)\}/);
    if (braces) {
      for (const part of braces[1].split(',').map((s) => s.trim()).filter(Boolean)) names.push(part.split(/\s+as\s+/)[0].trim());
    }
    for (const name of names) out.push({ file, target, name });
  }
  return out;
}

// What a helper exports, read from its source: export function|const|let|class, export { a, b as c },
// export default, and export * from another helper.
function exportsOf(file, seen = new Set()) {
  if (seen.has(file)) return new Set();
  seen.add(file);
  const text = read(root, file).toString('utf8');
  const names = new Set();
  for (const m of text.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  for (const m of text.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of m[1].split(',').map((s) => s.trim()).filter(Boolean)) names.add(part.split(/\s+as\s+/).pop().trim());
  }
  if (/export\s+default\b/.test(text)) names.add('default');
  for (const m of text.matchAll(/export\s*\*\s*from\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
    for (const n of exportsOf(posix(normalize(join(dirname(file), m[1]))), seen)) names.add(n);
  }
  return names;
}

// Every import of a shared helper's name that the helper does not export.
function missingImports(imports, exportsByHelper) {
  return imports
    .filter(({ target }) => exportsByHelper.has(target))
    .filter(({ target, name }) => !exportsByHelper.get(target).has(name))
    .map(({ file, target, name }) => `${file} imports ${name} from ${target}`);
}

const files = allFiles(root).filter((f) => (isTestFile(f) || isSharedHelper(f)) && /\.(js|ts)$/.test(f));
const imports = files.flatMap((f) => importsOf(f, read(root, f).toString('utf8')));
const helperImports = imports.filter(({ target }) => isSharedHelper(target));
const exportsByHelper = new Map([...new Set(helperImports.map(({ target }) => target))].map((h) => [h, existsSync(join(root, h)) ? exportsOf(h) : new Set()]));

describe('AC5 the shared helpers are checked by what they do: they export every name a test file imports from them', () => {
  it('AC5.1 every name imported from a shared helper is exported by it', () => {
    expect(missingImports(helperImports, exportsByHelper)).toEqual([]);
  });

  it('AC5.2 the scan sees the imports, helper to helper included', () => {
    const edges = new Set(helperImports.map(({ file, target }) => `${file} -> ${target}`));
    expect(edges).toContain('tests/acceptance/card-27/dashboard.js -> tests/acceptance/card-36/browser.js');
    expect(edges).toContain('tests/acceptance/card-30/AC1-count-and-default-order.test.js -> tests/acceptance/card-30/reports.js');
    expect(helperImports.some(({ target, name }) => target === 'tests/acceptance/workflow.js' && name === 'root')).toBe(true);
    expect(exportsByHelper.size).toBeGreaterThanOrEqual(8);
  });

  it('AC5.3 the check fails, naming the file, when a helper stops exporting a name a test imports', () => {
    const target = 'tests/acceptance/workflow.js';
    const without = new Map(exportsByHelper);
    without.set(target, new Set([...exportsByHelper.get(target)].filter((n) => n !== 'root')));
    const already = new Set(missingImports(helperImports, exportsByHelper));
    const missing = missingImports(helperImports, without).filter((m) => !already.has(m));
    expect(missing.length).toBeGreaterThan(0);
    expect(missing.every((m) => m.endsWith(`imports root from ${target}`))).toBe(true);
    expect(missing.some((m) => m.startsWith('tests/acceptance/card-52/'))).toBe(true);
  });
});
