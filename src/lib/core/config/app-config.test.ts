import { describe, it, expect } from 'vitest';
import { DEFAULT_APP_CONFIG, referenceNow } from './app-config';

describe('app-config', () => {
  it('keeps the Angular app values', () => {
    expect(DEFAULT_APP_CONFIG).toEqual({
      appName: 'SecureScope 360',
      organization: 'Northwind Global Services',
      currentUser: 'Security Analyst',
      referenceDate: '2026-11-18T09:00:00Z',
    });
  });

  it('fixes "now" at 2026-11-18T09:00Z', () => {
    expect(referenceNow().toISOString()).toBe('2026-11-18T09:00:00.000Z');
  });

  it('returns a fresh Date each call', () => {
    const a = referenceNow();
    a.setFullYear(2000);
    expect(referenceNow().getUTCFullYear()).toBe(2026);
  });

  it('is frozen', () => {
    expect(Object.isFrozen(DEFAULT_APP_CONFIG)).toBe(true);
  });
});
