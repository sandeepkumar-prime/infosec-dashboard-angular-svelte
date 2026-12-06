import { describe, it, expect } from 'vitest';
import { card42Source } from './card42.js';

// Card #55, AC3: card #42's AC2.1 keeps its checks, and AC2.2 is otherwise unchanged.
// The lines below are copied from the file on main 58e01c8 (blob b9174581); each must still be there as it is.
const AC21_CHECKS = [
  "it('AC2.1 removeProfile() called while a process is still writing into the folder succeeds and the folder is gone', async () => {",
  "expect(browser.removeProfile, 'card-36/browser.js exports removeProfile').toBeTypeOf('function');",
  "while (readdirSync(dir).length < 50 && Date.now() < busyBy) await sleep(5);",
  "expect(readdirSync(dir).length, 'the stub writer started writing').toBeGreaterThanOrEqual(50);",
  'await browser.removeProfile(dir);',
  "expect(error, `removeProfile failed: ${error?.code ?? ''} ${error?.message ?? ''}`).toBeUndefined();",
  'expect(existsSync(dir)).toBe(false);',
  '}, 30000);',
];

const AC22 = `  it('AC2.2 every profile removal in the browser helper retries (no bare rmSync of the profile is left)', () => {
    const source = readFileSync(resolve(root, 'tests/acceptance/card-36/browser.js'), 'utf8');
    const calls = [...source.matchAll(/\\b(rmSync|rm)\\s*\\(([^)]*)\\)/g)].map((m) => m[0]);
    expect(calls.length, 'the helper removes the profile somewhere').toBeGreaterThan(0);
    expect(calls.filter((c) => !/maxRetries/.test(c))).toEqual([]);
  });`;

describe('AC3 card #42\'s AC2.1 keeps its checks and AC2.2 is unchanged', () => {
  it.each(AC21_CHECKS)('AC3.1 AC2.1 still has: %s', (line) => {
    expect(card42Source()).toContain(line);
  });

  it('AC3.2 AC2.1 still calls removeProfile once, and has no other assertions than these', () => {
    const source = card42Source();
    const ac21 = source.slice(source.indexOf("it('AC2.1"), source.indexOf("it('AC2.2"));
    expect(ac21.match(/browser\.removeProfile\(/g)).toHaveLength(1);
    expect(ac21.match(/\bexpect\(/g)).toHaveLength(4);
  });

  it('AC3.3 AC2.2 is unchanged, word for word', () => {
    expect(card42Source()).toContain(AC22);
  });
});
