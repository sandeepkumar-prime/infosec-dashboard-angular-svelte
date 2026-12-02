import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';

// The Angular app's shared/pipes/pipes.spec.ts (3 tests), ported with the same expected values. The pipes
// become functions in src/lib/shared/format/ (the card's design), taking the app config as Angular's do.
const FORMAT = resolve(root, 'src/lib/shared/format/index.ts');
const CONFIG = resolve(root, 'src/lib/core/config/app-config.ts');

async function format() {
  expect(existsSync(FORMAT), 'src/lib/shared/format/index.ts').toBe(true);
  return import(FORMAT);
}

describe('AC7 the Angular pipe unit tests have Svelte counterparts with the same expected values', () => {
  it('AC7.8 relativeTime formats minutes, hours and days (reference 2026-11-18T09:00:00Z)', async () => {
    const { relativeTime } = await format();
    const { DEFAULT_APP_CONFIG } = await import(CONFIG);
    expect(relativeTime('2026-11-18T09:00:00Z', DEFAULT_APP_CONFIG)).toBe('Just now');
    expect(relativeTime('2026-11-18T08:42:00Z', DEFAULT_APP_CONFIG)).toBe('18 min ago');
    expect(relativeTime('2026-11-18T03:30:00Z', DEFAULT_APP_CONFIG)).toBe('5 h ago');
    expect(relativeTime('2026-11-16T22:48:00Z', DEFAULT_APP_CONFIG)).toBe('1 d ago');
  });

  it('AC7.9 truncate truncates long text and keeps short text', async () => {
    const { truncate } = await format();
    expect(truncate('Short text', 20)).toBe('Short text');
    expect(truncate('Remote code execution in Apache Struts', 20)).toBe('Remote code executio…');
  });

  it('AC7.10 dueStatus describes overdue, today and future due dates (today 2026-11-18)', async () => {
    const { dueStatus } = await format();
    const { DEFAULT_APP_CONFIG } = await import(CONFIG);
    expect(dueStatus('2026-11-11', DEFAULT_APP_CONFIG)).toBe('Overdue by 7 days');
    expect(dueStatus('2026-11-17', DEFAULT_APP_CONFIG)).toBe('Overdue by 1 day');
    expect(dueStatus('2026-11-18', DEFAULT_APP_CONFIG)).toBe('Due today');
    expect(dueStatus('2026-11-19', DEFAULT_APP_CONFIG)).toBe('Due in 1 day');
    expect(dueStatus('2026-12-01', DEFAULT_APP_CONFIG)).toBe('Due in 13 days');
  });
});
