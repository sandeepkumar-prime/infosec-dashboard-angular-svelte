/**
 * Stateless search, filter and sort logic for the findings table, ported line for line from the Angular
 * app's core/services/finding-query.service.ts. The injected SecurityDataService becomes the `config`
 * argument of `isOverdue`. Angular's `filter`, `sort` and `apply` are named `filterFindings`, `sortFindings`
 * and `applyQuery` here so they do not read as array methods at the call site; behaviour is unchanged.
 */
import { DEFAULT_APP_CONFIG, type AppConfig } from '../config/app-config';
import { FINDING_STATUSES, SEVERITIES, SEVERITY_RANK, type Finding, type FindingFilter, type SortColumn, type SortState } from '../models/security.models';
import { isOverdue } from './security-data';

export const DEFAULT_FILTER: FindingFilter = {
  search: '',
  severity: 'All',
  status: 'All',
  overdueOnly: false,
};

export const DEFAULT_SORT: SortState = { column: 'severity', direction: 'desc' };

/** Case-insensitive match against id, title, asset, owner and domain. */
export function matchesSearch(finding: Finding, search: string): boolean {
  const term = (search || '').trim().toLowerCase();
  if (!term) {
    return true;
  }
  return [finding.id, finding.title, finding.asset, finding.owner, finding.domain].some(
    (value) => value.toLowerCase().indexOf(term) !== -1,
  );
}

export function filterFindings(
  findings: Finding[],
  filter: FindingFilter,
  config: Readonly<AppConfig> = DEFAULT_APP_CONFIG,
): Finding[] {
  return findings.filter(
    (f) =>
      matchesSearch(f, filter.search) &&
      (filter.severity === 'All' || f.severity === filter.severity) &&
      (filter.status === 'All' || f.status === filter.status) &&
      (!filter.overdueOnly || isOverdue(f, config)),
  );
}

/** Returns a new sorted array. Ties are always broken by id ascending. */
export function sortFindings(findings: Finding[], sort: SortState): Finding[] {
  const factor = sort.direction === 'asc' ? 1 : -1;
  return [...findings].sort((a, b) => {
    const result = compare(a, b, sort.column);
    return result !== 0 ? result * factor : a.id.localeCompare(b.id);
  });
}

export function applyQuery(
  findings: Finding[],
  filter: FindingFilter,
  sort: SortState,
  config: Readonly<AppConfig> = DEFAULT_APP_CONFIG,
): Finding[] {
  return sortFindings(filterFindings(findings, filter, config), sort);
}

/**
 * Query parameters fully define the initial filter; no parameters means the default filter (Angular
 * reports.component.ts `applyQueryParams`). Unknown values count as All; search is never in the address.
 */
export function filterFromParams(params: URLSearchParams): FindingFilter {
  const severity = params.get('severity');
  const status = params.get('status');
  return {
    ...DEFAULT_FILTER,
    severity: SEVERITIES.find((s) => s === severity) ?? 'All',
    status: FINDING_STATUSES.find((s) => s === status) ?? 'All',
    overdueOnly: params.get('overdue') === 'true',
  };
}

/** Whether any filter differs from the default (Angular findings-filter `hasActiveFilters`). */
export function hasActiveFilters(filter: FindingFilter): boolean {
  return !!filter.search || filter.severity !== 'All' || filter.status !== 'All' || filter.overdueOnly;
}

/** Clicking the active column toggles direction; a new column starts ascending. */
export function nextSort(current: SortState, column: SortColumn): SortState {
  if (current.column === column) {
    return { column, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }
  return { column, direction: 'asc' };
}

function compare(a: Finding, b: Finding, column: SortColumn): number {
  switch (column) {
    case 'severity':
      return SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    case 'cvssScore':
      return a.cvssScore - b.cvssScore;
    default:
      return String(a[column]).localeCompare(String(b[column]));
  }
}
