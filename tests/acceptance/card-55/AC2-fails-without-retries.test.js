import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { copyWithBareRemoval, removeQuietly, runVitest } from './card42.js';

// Card #55, AC2: with the retries removed from removeProfile, the test still fails.
//
// A sensitivity check that runs in the suite: card #42's test file, copied as it is, runs against a
// removeProfile that is a bare rmSync (no maxRetries), RUNS times. Every run must fail, and fail at the
// removal (the error or the folder left), not at the precondition that the writer started writing.
const RUNS = 3;

describe('AC2 with the retries removed from removeProfile, card #42\'s AC2.1 still fails', () => {
  it(`AC2.1 AC2.1 fails in each of ${RUNS} runs against a bare rmSync, at the removal`, async () => {
    const dir = copyWithBareRemoval();
    try {
      const results = [];
      for (let i = 0; i < RUNS; i++) {
        results.push(
          await runVitest({ cwd: dir, args: ['--root', dir, '-t', 'AC2.1'], name: 'AC2.1', out: join(dir, `run-${i}.json`) }),
        );
      }
      for (const [i, r] of results.entries()) {
        expect(r.status, `run ${i + 1} of ${RUNS} with a bare rmSync`).toBe('failed');
        expect(r.failureMessages.join('\n'), `run ${i + 1} failed at the removal, not the precondition`).not.toMatch(
          /the stub writer started writing/,
        );
      }
    } finally {
      removeQuietly(dir);
    }
  }, 120000);
});
