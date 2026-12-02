import { describe, it, expect } from 'vitest';
import { dayMonthYear } from './day-month-year';

describe('dayMonthYear', () => {
  it('formats a plain date as dd MMM yyyy from its parts', () => {
    expect(dayMonthYear('2026-11-07')).toBe('07 Nov 2026');
    expect(dayMonthYear('2026-01-31')).toBe('31 Jan 2026');
    expect(dayMonthYear('2025-12-01')).toBe('01 Dec 2025');
  });

  it('returns an empty string for a value that is not a date', () => {
    expect(dayMonthYear('not a date')).toBe('');
  });
});
