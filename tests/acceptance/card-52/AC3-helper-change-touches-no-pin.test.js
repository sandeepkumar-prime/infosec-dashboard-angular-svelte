import { describe, it, expect } from 'vitest';
import { root } from '../workflow.js';
import { readPins, isHelper, changedAgainstPins, testFiles } from '../pins.js';
import { allFiles, helpersIn, testFilesIn, pinTestsIn, namedHelpers, namedTestFiles, isTestFile, read } from './files.js';

const BROWSER = 'tests/acceptance/card-36/browser.js';

describe('AC3 a change to a shared test helper changes no test file and not the list', () => {
  it('AC3.1 the list names no shared helper, and pins.js tells helpers from test files as this card does', () => {
    const helpers = helpersIn(root);
    expect(helpers).toContain(BROWSER);
    expect(helpers).toContain('tests/acceptance/card-27/dashboard.js');
    expect(Object.keys(readPins()).filter((f) => helpers.includes(f))).toEqual([]);
    for (const f of allFiles(root).filter((p) => p.startsWith('tests/acceptance/'))) {
      expect(isHelper(f), f).toBe(helpers.includes(f));
    }
    expect(testFiles()).toEqual(testFilesIn(root));
  });

  it("AC3.2 no card's pin test names a shared helper", () => {
    const naming = Object.fromEntries(
      pinTestsIn(root)
        .map((f) => [f, namedHelpers(read(root, f).toString('utf8'))])
        .filter(([, h]) => h.length),
    );
    expect(naming).toEqual({});
  });

  it('AC3.3 a throwaway edit to the browser helper leaves every pin check passing', () => {
    const edited = (file) =>
      file === BROWSER ? Buffer.concat([read(root, file), Buffer.from('\n// throwaway edit\n')]) : read(root, file);
    // The edit is seen: the helper's bytes differ.
    expect(edited(BROWSER).equals(read(root, BROWSER))).toBe(false);
    // Every pin test's files, and the whole list, still check clean with the edited helper.
    for (const pin of pinTestsIn(root)) {
      const files = namedTestFiles(read(root, pin).toString('utf8')).filter(isTestFile);
      expect(changedAgainstPins(files, { read: edited }), pin).toEqual([]);
    }
    expect(changedAgainstPins(testFiles(), { read: edited })).toEqual([]);
  });
});
