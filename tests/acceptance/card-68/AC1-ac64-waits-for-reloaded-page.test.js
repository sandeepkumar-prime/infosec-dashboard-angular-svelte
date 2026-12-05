import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { ac6Lines, ac64Wait, OLD_WAIT } from './reload.js';

// Card #68, AC1: AC6.4 waits for the reloaded page (old page gone, Dashboard drawn) before reading; its
// expected values unchanged. The person chose that only AC6.4's own wait line changes (2026-12-04,
// https://github.com/sandeepkumar-prime/infosec-dashboard-angular-svelte/issues/68#issuecomment-7417420643).
// That the new wait works on a slowed CPU is AC2's test; this one pins what may and may not change.
//
// Card #32's AC6 file with AC6.4's wait (the lines between `Page.reload` and the first `expect`) blanked, as a git blob id, on main 58e01c8.
const AC6_BLANKED = 'f3ff9d8ca3dbd58fffd6ed99b1ca555c5633434a';

const blobId = (text) => {
  const buf = Buffer.from(text, 'utf8');
  return createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
};

describe('AC1 AC6.4 waits for the reloaded page before reading; its expected values unchanged', () => {
  it('AC1.1 every line of card #32 AC6 file but the wait line after the reload is as on main 58e01c8', () => {
    const { lines, from, to } = ac6Lines();
    expect(from).toBeGreaterThan(0);
    lines.splice(from, to - from, '<wait>');
    expect(blobId(lines.join('\n'))).toBe(AC6_BLANKED);
  });

  it('AC1.2 the wait line holds only on a new page (the marker AC6.1 set is gone) with the Dashboard drawn', () => {
    const wait = ac64Wait();
    expect(wait).not.toBeNull();
    expect(wait).not.toBe(OLD_WAIT);
    expect(wait).toMatch(/window\.__card32 === undefined/);
    expect(wait).toMatch(/\.stat-card/);
    expect(wait).toMatch(/Critical Risks/);
  });
});
