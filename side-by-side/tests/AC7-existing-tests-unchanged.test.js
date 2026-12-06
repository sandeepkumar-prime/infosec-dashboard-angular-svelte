import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';
import { root, angularDir, blobId, ANGULAR_COMMIT } from './helpers.js';
import { EXISTING } from './existing-pins.js';

describe('AC7 existing tests unchanged and passing, new tests pass, build and check pass, nothing in the Angular repository changes', () => {
  it('AC7.1 every existing test file is unchanged (as on main 05c4111)', () => {
    expect(Object.keys(EXISTING).length).toBe(73);
    const changed = Object.entries(EXISTING)
      .filter(([f, id]) => !existsSync(resolve(root, f)) || blobId(readFileSync(resolve(root, f))) !== id)
      .map(([f]) => f);
    expect(changed).toEqual([]);
  });

  it('AC7.2 the main pipeline job still installs, builds, type-checks and runs every test on Node 24', () => {
    const wf = parse(readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8'));
    const r = (wf.jobs['build-and-test']?.steps ?? []).map((s) => s.run).filter(Boolean);
    for (const cmd of ['npm ci', 'npm run build', 'npm run check', 'npm test']) expect(r, cmd).toContain(cmd);
    expect(readFileSync(resolve(root, '.nvmrc'), 'utf8').trim()).toMatch(/^24(\.|$)/);
  });

  it('AC7.3 the new tests are there, one or more per criterion AC1-AC6', () => {
    const files = readdirSync(resolve(root, 'side-by-side/tests')).filter((f) => f.endsWith('.test.js'));
    for (const n of [1, 2, 3, 4, 5, 6]) expect(files.some((f) => f.startsWith(`AC${n}-`)), `AC${n}`).toBe(true);
  });

  it('AC7.4 the Angular reference checkout is at 9b6a76d with no tracked file changed', () => {
    const dir = angularDir();
    expect(execFileSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()).toBe(ANGULAR_COMMIT);
    expect(execFileSync('git', ['-C', dir, 'status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' }).trim()).toBe('');
  });

  it('AC7.5 the side-by-side workflow cannot write to any repository', () => {
    const wf = parse(readFileSync(resolve(root, '.github/workflows/side-by-side.yml'), 'utf8'));
    expect(wf.permissions).toEqual({ contents: 'read' });
    const text = readFileSync(resolve(root, '.github/workflows/side-by-side.yml'), 'utf8');
    expect(text).not.toMatch(/\bgit push\b/);
  });
});
