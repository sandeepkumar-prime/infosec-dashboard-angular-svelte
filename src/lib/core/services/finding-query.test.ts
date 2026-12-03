import { describe, it, expect } from 'vitest';
import { DEFAULT_FILTER, filterFromParams, hasActiveFilters } from './finding-query';

describe('filterFromParams', () => {
  it('gives the default filter when the address has no parameters', () => {
    expect(filterFromParams(new URLSearchParams(''))).toEqual(DEFAULT_FILTER);
  });

  it('takes a known severity, status and overdue=true', () => {
    expect(filterFromParams(new URLSearchParams('severity=High&status=In%20Progress&overdue=true'))).toEqual({
      ...DEFAULT_FILTER,
      severity: 'High',
      status: 'In Progress',
      overdueOnly: true,
    });
  });

  it('counts unknown values as All and overdue other than "true" as off', () => {
    const filter = filterFromParams(new URLSearchParams('severity=critical&status=Done&overdue=1'));
    expect(filter.severity).toBe('All');
    expect(filter.status).toBe('All');
    expect(filter.overdueOnly).toBe(false);
  });

  it('never takes search from the address', () => {
    expect(filterFromParams(new URLSearchParams('search=sql')).search).toBe('');
  });
});

describe('hasActiveFilters', () => {
  it('is false for the default filter', () => {
    expect(hasActiveFilters(DEFAULT_FILTER)).toBe(false);
  });

  it('is true when any one filter is set', () => {
    expect(hasActiveFilters({ ...DEFAULT_FILTER, search: 'x' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTER, severity: 'Low' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTER, status: 'Open' })).toBe(true);
    expect(hasActiveFilters({ ...DEFAULT_FILTER, overdueOnly: true })).toBe(true);
  });
});
