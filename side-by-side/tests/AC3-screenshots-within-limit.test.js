import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { readReport, reportDir, readPng, differingShare, SCREENSHOT_IDS, PIXEL_LIMIT } from './helpers.js';

describe('AC3 page states of A, B, C1-C4, E1, E6: both 1440 px screenshots and a difference image, no pair over 0.5% of pixels', () => {
  const r = readReport();
  const byId = new Map((r.scenarios ?? []).map((s) => [s.id, s]));

  it.each(SCREENSHOT_IDS)('AC3 %s', (id) => {
    const shots = byId.get(id)?.screenshots ?? [];
    expect(shots.length, `${id} has at least one screenshot pair`).toBeGreaterThan(0);
    for (const shot of shots) {
      const files = ['angular', 'svelte', 'diff'].map((k) => resolve(reportDir(), String(shot[k] ?? '')));
      for (const f of files) expect(existsSync(f) && readPng(f).width > 0, `${id} ${shot.state}: ${f}`).toBe(true);
      expect(readPng(files[0]).width, `${id} Angular screenshot width`).toBe(1440);
      expect(readPng(files[1]).width, `${id} Svelte screenshot width`).toBe(1440);
      // Recounted here from the two PNGs, not taken from the report.
      expect(differingShare(files[0], files[1]), `${id} ${shot.state}: share of differing pixels`).toBeLessThanOrEqual(PIXEL_LIMIT);
    }
  });
});
