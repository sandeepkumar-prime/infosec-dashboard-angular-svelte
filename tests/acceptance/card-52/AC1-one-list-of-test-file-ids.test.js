import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { blobId, readPins, changedAgainstPins } from '../pins.js';
import { gitBlobId, testFilesIn, isSharedHelper, read } from './files.js';

const LIST = 'tests/acceptance/pins.json';

describe('AC1 one list, tests/acceptance/pins.json, holds the git blob id of every test file and of no shared helper', () => {
  it('AC1.1 the list is a flat object of path to 40-hex id, sorted by path, one entry per line', () => {
    const text = readFileSync(resolve(root, LIST), 'utf8');
    const pins = JSON.parse(text);
    const entries = Object.entries(pins);
    expect(entries.length).toBeGreaterThan(0);
    for (const [path, id] of entries) expect(id, path).toMatch(/^[0-9a-f]{40}$/);
    const keys = entries.map(([path]) => path);
    expect(keys).toEqual([...keys].sort());
    expect(text).toBe(JSON.stringify(Object.fromEntries(entries), null, 2) + '\n');
  });

  it('AC1.2 every test file in the repository is on the list, and nothing else is', () => {
    const pins = JSON.parse(readFileSync(resolve(root, LIST), 'utf8'));
    const files = testFilesIn(root);
    expect(files.filter((f) => !(f in pins)), 'test files not on the list').toEqual([]);
    expect(Object.keys(pins).filter((f) => !files.includes(f)), 'listed files that are not test files on disk').toEqual([]);
    expect(Object.keys(pins).filter(isSharedHelper), 'shared helpers on the list').toEqual([]);
    // The .sh acceptance scripts are test files too.
    expect(Object.keys(pins)).toContain('tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh');
    expect(Object.keys(pins)).toContain('tests/acceptance/AC5-required-check-on-main.sh');
  });

  it('AC1.3 every listed file is on disk with the id the list gives it', () => {
    const pins = JSON.parse(readFileSync(resolve(root, LIST), 'utf8'));
    const changed = Object.entries(pins)
      .filter(([file, id]) => !existsSync(resolve(root, file)) || gitBlobId(read(root, file)) !== id)
      .map(([file]) => file);
    expect(changed, 'listed files missing or changed').toEqual([]);
  });

  it("AC1.4 pins.js computes git's blob id and reads the same list", () => {
    expect(blobId(Buffer.from('hello\n'))).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
    expect(readPins()).toEqual(JSON.parse(readFileSync(resolve(root, LIST), 'utf8')));
  });

  it('AC1.5 the check names the file that is missing, differs from its id, or is not on the list', () => {
    const files = testFilesIn(root);
    expect(changedAgainstPins(files)).toEqual([]);

    const victim = 'tests/acceptance/card-27/AC1-posture-score.test.js';
    const altered = (file) => (file === victim ? Buffer.concat([read(root, file), Buffer.from('// edited\n')]) : read(root, file));
    expect(changedAgainstPins(files, { read: altered })).toEqual([victim]);

    const pins = { ...readPins() };
    delete pins[victim];
    expect(changedAgainstPins(files, { pins })).toEqual([victim]);

    const gone = 'tests/acceptance/card-27/AC0-no-such-file.test.js';
    expect(changedAgainstPins([...files, gone], { pins: { ...readPins(), [gone]: '0'.repeat(40) } })).toEqual([gone]);
  });
});
