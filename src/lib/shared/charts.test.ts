import { describe, it, expect } from 'vitest';
import { barHeight, coverage, donutGradient, isBelowTarget, maxBarValue, netChange, progressPercent } from './charts';
import { dayMonth, formatPercent0 } from './format';

describe('charts arithmetic (ported from Angular dashboard components)', () => {
  it('donutGradient splits 4 : 6 : 7 : 4 at 19.05%, 47.62% and 80.95%', () => {
    expect(
      donutGradient([
        { label: 'Critical', value: 4, color: '#c62828' },
        { label: 'High', value: 6, color: '#ef6c00' },
        { label: 'Medium', value: 7, color: '#f2b600' },
        { label: 'Low', value: 4, color: '#2e7d32' },
      ]),
    ).toBe('conic-gradient(#c62828 0.00% 19.05%, #ef6c00 19.05% 47.62%, #f2b600 47.62% 80.95%, #2e7d32 80.95% 100.00%)');
  });

  it('donutGradient with nothing to show draws the empty track', () => {
    expect(donutGradient([])).toBe('conic-gradient(var(--track) 0% 100%)');
    expect(donutGradient([{ label: 'x', value: 0, color: 'red' }])).toBe('conic-gradient(var(--track) 0% 100%)');
  });

  it('bar heights are a share of the largest value, 0 with no values', () => {
    const groups = [
      { label: 'Jun', values: [42, 35] },
      { label: 'Aug', values: [51, 39] },
    ];
    expect(maxBarValue(groups)).toBe(51);
    expect(barHeight(51, 51)).toBe(100);
    expect(barHeight(0, 0)).toBe(0);
    expect(maxBarValue([])).toBe(0);
  });

  it('progressPercent clamps to 0-100 and is 0 when max is 0', () => {
    expect(progressPercent(81, 87)).toBeCloseTo(93.103, 3);
    expect(progressPercent(150, 100)).toBe(100);
    expect(progressPercent(-5, 100)).toBe(0);
    expect(progressPercent(5, 0)).toBe(0);
  });

  it('netChange sums detected minus resolved', () => {
    expect(netChange([{ month: 'Jun', detected: 42, resolved: 35 }, { month: 'Jul', detected: 38, resolved: 40 }])).toBe(5);
    expect(netChange([])).toBe(0);
  });

  it('coverage and the 95% target', () => {
    expect(coverage({ category: 'Applications', count: 87, monitored: 81 })).toBeCloseTo(0.931, 3);
    expect(isBelowTarget({ category: 'Applications', count: 87, monitored: 81 })).toBe(true);
    expect(isBelowTarget({ category: 'x', count: 100, monitored: 95 })).toBe(false);
    expect(coverage({ category: 'none', count: 0, monitored: 0 })).toBe(0);
  });

  it('formatPercent0 and dayMonth read as Angular shows them', () => {
    expect(formatPercent0(6 / 21)).toBe('29%');
    expect(dayMonth('2026-11-07')).toBe('07 Nov');
    expect(dayMonth('2026-10-25')).toBe('25 Oct');
    expect(dayMonth('')).toBe('');
  });
});
