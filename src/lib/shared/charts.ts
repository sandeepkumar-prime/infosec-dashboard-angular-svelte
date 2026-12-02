// The arithmetic behind the dashboard's hand-drawn charts, ported from Angular's donut-chart, bar-chart,
// progress-bar, incident-trend and asset-coverage components. Pure functions, so they test without a browser.
import type { AssetCategory, MonthlyTrend } from '$lib/core/models/security.models';

export interface ChartSegment {
  label: string;
  value: number;
  color: string;
}

export interface BarSeries {
  name: string;
  color: string;
}

export interface BarGroup {
  label: string;
  values: number[]; // one value per series, same order as `series`
}

/** Builds e.g. "conic-gradient(#c62828 0.00% 19.05%, #ef6c00 19.05% 47.62%, ...)"; empty draws the track. */
export function donutGradient(segments: ChartSegment[]): string {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  if (!total) return 'conic-gradient(var(--track) 0% 100%)';
  let start = 0;
  const stops = segments.map((s) => {
    const end = start + (s.value / total) * 100;
    const stop = `${s.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`;
    start = end;
    return stop;
  });
  return `conic-gradient(${stops.join(', ')})`;
}

/** The largest value over all groups (0 when there is none). */
export function maxBarValue(groups: BarGroup[]): number {
  const all = groups.flatMap((g) => g.values);
  return all.length ? Math.max(...all) : 0;
}

/** A bar's height as a percent of the plot: value over the largest value. */
export function barHeight(value: number, max: number): number {
  return max ? (value / max) * 100 : 0;
}

/** A progress bar's fill, as a percent clamped to 0-100 (0 when max is 0). */
export function progressPercent(value: number, max: number): number {
  if (!max) return 0;
  return Math.max(0, Math.min(100, (value / max) * 100));
}

/** Detected minus resolved across all months (positive = backlog growing). */
export function netChange(trends: MonthlyTrend[]): number {
  return trends.reduce((sum, t) => sum + t.detected - t.resolved, 0);
}

/** Monitored share of a category (0 when it has no assets). */
export function coverage(category: AssetCategory): number {
  return category.count ? category.monitored / category.count : 0;
}

/** The monitoring coverage target; categories below it are flagged. */
export const COVERAGE_TARGET = 0.95;

export function isBelowTarget(category: AssetCategory): boolean {
  return coverage(category) < COVERAGE_TARGET;
}
