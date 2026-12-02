/**
 * The security data's business rules as pure functions, ported from the Angular app's
 * core/services/security-data.service.ts. The store (security-data.svelte.ts) and later cards use them.
 */
import { DEFAULT_APP_CONFIG, type AppConfig } from '../config/app-config';
import { ASSET_CATEGORIES, SECURITY_DOMAINS, SECURITY_INCIDENTS } from '../data/mock-security-data';
import {
  SEVERITIES,
  type DashboardSummary,
  type DomainSummary,
  type Finding,
  type FindingStatus,
  type SecurityAlert,
  type SeverityCount,
} from '../models/security.models';

/** Statuses that count as an "open risk". */
export const OPEN_STATUSES: FindingStatus[] = ['Open', 'In Progress'];

export function isOpen(finding: Finding): boolean {
  return OPEN_STATUSES.indexOf(finding.status) !== -1;
}

/** A finding is overdue when it is still open and its due date is before the reference date. */
export function isOverdue(finding: Finding, config: Readonly<AppConfig> = DEFAULT_APP_CONFIG): boolean {
  const today = config.referenceDate.substring(0, 10);
  return isOpen(finding) && finding.dueDate < today;
}

export function dashboardSummary(findings: Finding[], config: Readonly<AppConfig> = DEFAULT_APP_CONFIG): DashboardSummary {
  const open = findings.filter(isOpen);
  const openBySeverity = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  open.forEach((f) => openBySeverity[f.severity]++);

  const totalAssets = ASSET_CATEGORIES.reduce((sum, c) => sum + c.count, 0);
  const monitoredAssets = ASSET_CATEGORIES.reduce((sum, c) => sum + c.monitored, 0);
  const postureScore = Math.round(SECURITY_DOMAINS.reduce((sum, d) => sum + d.score, 0) / SECURITY_DOMAINS.length);

  return {
    totalAssets,
    monitoredAssets,
    coverage: monitoredAssets / totalAssets,
    openBySeverity,
    openFindings: open.length,
    openIncidents: SECURITY_INCIDENTS.filter((i) => i.status !== 'Closed').length,
    resolvedIssues: findings.filter((f) => f.status === 'Resolved').length,
    overdueFindings: open.filter((f) => isOverdue(f, config)).length,
    postureScore,
  };
}

/** Distribution of OPEN findings by severity, in the order Critical, High, Medium, Low. */
export function severityDistribution(findings: Finding[]): SeverityCount[] {
  const open = findings.filter(isOpen);
  const total = open.length;
  return SEVERITIES.map((severity) => {
    const count = open.filter((f) => f.severity === severity).length;
    return { severity, count, percent: total ? count / total : 0 };
  });
}

export function domainSummaries(findings: Finding[]): DomainSummary[] {
  return SECURITY_DOMAINS.map((d) => ({
    ...d,
    openFindings: findings.filter((f) => f.domain === d.name && isOpen(f)).length,
  }));
}

/** The `limit` most recent alerts, newest first. */
export function recentAlerts(alerts: SecurityAlert[], limit: number): SecurityAlert[] {
  return [...alerts].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
}
