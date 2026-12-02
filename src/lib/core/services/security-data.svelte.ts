/**
 * Central store for all security data, ported from the Angular app's SecurityDataService.
 * Findings and alerts are reactive state (Angular's BehaviorSubjects); a change made on one page
 * (a status update on Reports) shows at once on another (the Dashboard). Arrays are replaced, never
 * mutated, as Angular does.
 */
import { DEFAULT_APP_CONFIG, type AppConfig } from '../config/app-config';
import {
  ASSET_CATEGORIES,
  MONTHLY_TRENDS,
  SECURITY_ALERTS,
  SECURITY_FINDINGS,
  SECURITY_INCIDENTS,
} from '../data/mock-security-data';
import type {
  AssetCategory,
  DashboardSummary,
  DomainSummary,
  Finding,
  FindingStatus,
  MonthlyTrend,
  SecurityAlert,
  SecurityIncident,
  SeverityCount,
} from '../models/security.models';
import * as rules from './security-data';

export class SecurityDataStore {
  // Deep copies, so the mock constants are never changed.
  findings: Finding[] = $state(JSON.parse(JSON.stringify(SECURITY_FINDINGS)));
  alerts: SecurityAlert[] = $state(JSON.parse(JSON.stringify(SECURITY_ALERTS)));

  private readonly config: Readonly<AppConfig>;

  constructor(config: Readonly<AppConfig> = DEFAULT_APP_CONFIG) {
    this.config = config;
  }

  get summary(): DashboardSummary {
    return rules.dashboardSummary(this.findings, this.config);
  }

  get severityDistribution(): SeverityCount[] {
    return rules.severityDistribution(this.findings);
  }

  get domainSummaries(): DomainSummary[] {
    return rules.domainSummaries(this.findings);
  }

  isOpen(finding: Finding): boolean {
    return rules.isOpen(finding);
  }

  isOverdue(finding: Finding): boolean {
    return rules.isOverdue(finding, this.config);
  }

  getFindingById(id: string): Finding | undefined {
    return this.findings.find((f) => f.id === id);
  }

  /**
   * Updates the status of a finding and appends an entry to its history.
   * Returns the updated finding, or undefined if the id is unknown.
   */
  updateFindingStatus(id: string, status: FindingStatus, comment: string): Finding | undefined {
    let updated: Finding | undefined;
    const now = new Date().toISOString();
    this.findings = this.findings.map((f) => {
      if (f.id !== id) return f;
      updated = {
        ...f,
        status,
        lastUpdated: now,
        history: [...f.history, { date: now, status, comment: comment.trim(), updatedBy: this.config.currentUser }],
      };
      return updated;
    });
    return updated;
  }

  recentAlerts(limit: number): SecurityAlert[] {
    return rules.recentAlerts(this.alerts, limit);
  }

  acknowledgeAlert(id: string): void {
    this.alerts = this.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a));
  }

  getIncidents(): SecurityIncident[] {
    return SECURITY_INCIDENTS;
  }

  getAssetCategories(): AssetCategory[] {
    return ASSET_CATEGORIES;
  }

  getMonthlyTrends(): MonthlyTrend[] {
    return MONTHLY_TRENDS;
  }
}

/** The one store the pages share (Angular's root-provided singleton). */
export const securityData = new SecurityDataStore();
