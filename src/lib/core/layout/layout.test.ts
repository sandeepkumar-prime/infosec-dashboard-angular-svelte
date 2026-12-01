import { describe, it, expect } from 'vitest';
import { tabTitle } from './title';
import { formatAsOf, initials } from './header';
import { NAV_ITEMS, isActive } from './nav-items';

describe('shell helpers', () => {
  it('tabTitle: "<page> | <app>", or the app name alone', () => {
    expect(tabTitle('Security Reports', 'SecureScope 360')).toBe('Security Reports | SecureScope 360');
    expect(tabTitle(undefined, 'SecureScope 360')).toBe('SecureScope 360');
    expect(tabTitle('', 'SecureScope 360')).toBe('SecureScope 360');
  });

  it('initials: first letter of each word, upper case', () => {
    expect(initials('Security Analyst')).toBe('SA');
    expect(initials('ada lovelace king')).toBe('ALK');
  });

  it('formatAsOf: dd MMM yyyy, HH:mm in UTC', () => {
    expect(formatAsOf('2026-11-18T09:00:00Z')).toBe('18 Nov 2026, 09:00');
    expect(formatAsOf('2026-01-05T23:59:00+01:00')).toBe('05 Jan 2026, 22:59');
  });

  it('isActive: the route and the paths below it, not a mere prefix', () => {
    expect(isActive('/reports', '/reports')).toBe(true);
    expect(isActive('/reports', '/reports/F-101')).toBe(true);
    expect(isActive('/reports', '/reportsX')).toBe(false);
    expect(isActive('/reports', '/dashboard')).toBe(false);
  });

  it('NAV_ITEMS: the two pages in Angular order', () => {
    expect(NAV_ITEMS.map((i) => i.route)).toEqual(['/dashboard', '/reports']);
  });
});
