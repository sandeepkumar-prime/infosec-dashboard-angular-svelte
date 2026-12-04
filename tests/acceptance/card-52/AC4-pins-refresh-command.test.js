import { describe, it, expect, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, appendFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { root } from '../workflow.js';
import { SKIP_DIRS, gitBlobId, testFilesIn } from './files.js';

const LIST = 'tests/acceptance/pins.json';
// The copy lives under node_modules (ignored by git), never in the repository's tracked folders.
const copy = join(root, 'node_modules', '.cache', `card-52-ac4-${process.pid}`);

function everyFile(base, dir = base, out = {}) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) everyFile(base, full, out);
    else out[relative(base, full).split(sep).join('/')] = gitBlobId(readFileSync(full));
  }
  return out;
}

afterAll(() => rmSync(copy, { recursive: true, force: true }));

describe('AC4 one command, npm run pins:refresh, rewrites the list from the files on disk and changes no other file', () => {
  it('AC4.1 package.json has the pins:refresh command', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg.scripts['pins:refresh']).toBe('node scripts/refresh-pins.mjs');
  });

  it('AC4.2 in a copy of the repository, the command follows an edited, an added and a removed test file and touches nothing else', () => {
    rmSync(copy, { recursive: true, force: true });
    mkdirSync(copy, { recursive: true });
    // Top-level entries one by one, since the copy itself is inside the repository's node_modules.
    for (const entry of readdirSync(root)) {
      if (SKIP_DIRS.has(entry)) continue;
      cpSync(join(root, entry), join(copy, entry), {
        recursive: true,
        filter: (src) => !relative(root, src).split(sep).some((part) => SKIP_DIRS.has(part)),
      });
    }

    const edited = 'tests/acceptance/card-27/AC1-posture-score.test.js';
    const added = 'tests/acceptance/card-99/AC1-added.test.js';
    const removed = 'tests/acceptance/card-28/AC1-risk-distribution.test.js';
    appendFileSync(join(copy, edited), '// edited in the copy\n');
    mkdirSync(join(copy, 'tests/acceptance/card-99'), { recursive: true });
    writeFileSync(join(copy, added), "import { it } from 'vitest';\nit('AC1 added', () => {});\n");
    rmSync(join(copy, removed));

    const before = everyFile(copy);
    execFileSync(process.execPath, ['scripts/refresh-pins.mjs'], { cwd: copy, stdio: 'pipe' });
    const after = everyFile(copy);

    // No file other than the list was added, removed or changed.
    const others = (m) => Object.fromEntries(Object.entries(m).filter(([f]) => f !== LIST));
    expect(others(after)).toEqual(others(before));

    // The list is the ids of the copy's test files, in the list's format.
    const expected = Object.fromEntries(testFilesIn(copy).map((f) => [f, gitBlobId(readFileSync(join(copy, f)))]));
    const text = readFileSync(join(copy, LIST), 'utf8');
    expect(text).toBe(JSON.stringify(expected, null, 2) + '\n');
    const list = JSON.parse(text);
    expect(list[edited]).toBe(gitBlobId(readFileSync(join(copy, edited))));
    expect(list[added]).toBe(gitBlobId(readFileSync(join(copy, added))));
    expect(removed in list).toBe(false);
  });
});
