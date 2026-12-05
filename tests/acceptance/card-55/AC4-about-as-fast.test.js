import { describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { root } from '../workflow.js';
import { CARD42_TEST, removeQuietly, runVitest } from './card42.js';

// Card #55, AC4: only this test file and its hash in earlier cards' unchanged-tests checks change; all tests
// pass in the pipeline, about as fast as on main.
//
// Which files change, and that all tests pass, are read from the pull request's diff and its pipeline run
// (card file, Test design). This test checks the speed: card #42's AC2.1, run alone, passes and takes at
// most MAX_MS. On main 58e01c8's pipeline it took 1.6 s. The bound is the 20 s wait the test now allows,
// generous for a slow runner (the person's answer of 2026-12-05); "about as fast as main" is judged from the
// pipeline's Test step time against main's, recorded in the card file.
const MAX_MS = 20000;

describe('AC4 card #42\'s file test is about as fast as on main', () => {
  it(`AC4.1 card #42's AC2.1, run alone, passes within ${MAX_MS} ms`, async () => {
    mkdirSync(resolve(root, 'node_modules/.cache'), { recursive: true });
    const out = mkdtempSync(join(resolve(root, 'node_modules/.cache'), 'card55-speed-'));
    try {
      const r = await runVitest({ cwd: root, args: [CARD42_TEST, '-t', 'AC2.1'], name: 'AC2.1', out: join(out, 'run.json') });
      expect(r.status, r.failureMessages.join('\n')).toBe('passed');
      expect(r.duration).toBeLessThanOrEqual(MAX_MS);
    } finally {
      removeQuietly(out);
    }
  }, 120000);
});
