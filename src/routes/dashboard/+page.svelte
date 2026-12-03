<script lang="ts">
  // The Angular dashboard (dashboard.component.html): page header, KPI row and overdue banner (card #27), then
  // the charts row, the domains row and the assets and incidents row (card #28), and the domains row's
  // second panel, the recent alerts (card #29). The KPI cards, the banner and the legend open /reports with a
  // filter in the address (card #31), in place, as Angular's router.navigate does.
  import { goto } from '$app/navigation';
  import type { SecurityAlert, Severity } from '$lib/core/models/security.models';
  import { notifications } from '$lib/core/services/notifications.svelte';
  import { securityData } from '$lib/core/services/security-data.svelte';
  import AssetCoverage from '$lib/features/dashboard/AssetCoverage.svelte';
  import DomainOverview from '$lib/features/dashboard/DomainOverview.svelte';
  import IncidentTrend from '$lib/features/dashboard/IncidentTrend.svelte';
  import RecentAlerts from '$lib/features/dashboard/RecentAlerts.svelte';
  import RiskDistribution from '$lib/features/dashboard/RiskDistribution.svelte';
  import Panel from '$lib/shared/components/Panel.svelte';
  import SeverityBadge from '$lib/shared/components/SeverityBadge.svelte';
  import StatCard from '$lib/shared/components/StatCard.svelte';
  import { dayMonth, formatNumber, formatPercent1, truncate } from '$lib/shared/format';
  import { scoreColor } from '$lib/shared/score-color';

  const summary = $derived(securityData.summary);
  const distribution = $derived(securityData.severityDistribution);
  const domains = $derived(securityData.domainSummaries);
  // Static mock lists, read once as Angular's container does.
  const trends = securityData.getMonthlyTrends();
  const assetCategories = securityData.getAssetCategories();
  const activeIncidents = securityData.getIncidents().filter((i) => i.status !== 'Closed');

  const RECENT_ALERT_LIMIT = 6;
  const alerts = $derived(securityData.recentAlerts(RECENT_ALERT_LIMIT));

  function viewSeverity(severity: Severity): void {
    goto(`/reports?severity=${encodeURIComponent(severity)}`);
  }

  function viewResolved(): void {
    goto('/reports?status=Resolved');
  }

  function viewOverdue(): void {
    goto('/reports?overdue=true');
  }

  function onAcknowledge(alert: SecurityAlert): void {
    securityData.acknowledgeAlert(alert.id);
    notifications.show(`Alert ${alert.id} acknowledged`, 'info');
  }
</script>

<section class="page">
  <div class="page-header">
    <div>
      <h1 class="page-title">Security Dashboard</h1>
      <p class="page-subtitle">Consolidated view of the organization's information security posture</p>
    </div>
    <div class="posture" title="Average of all security domain scores">
      <span class="posture-label">Security Posture Score</span>
      <span class="posture-value"><span use:scoreColor={summary.postureScore}>{summary.postureScore}</span><small>/100</small></span>
    </div>
  </div>

  <div class="kpi-grid">
    <StatCard
      label="Total Assets Monitored"
      icon="🖥"
      variant="info"
      value={formatNumber(summary.monitoredAssets)}
      caption="{formatPercent1(summary.coverage)} of {formatNumber(summary.totalAssets)} assets"
    />
    <StatCard label="Critical Risks" variant="critical" clickable value={summary.openBySeverity.Critical} caption="Open findings" onclick={() => viewSeverity('Critical')} />
    <StatCard label="High Risks" variant="high" clickable value={summary.openBySeverity.High} caption="Open findings" onclick={() => viewSeverity('High')} />
    <StatCard label="Medium Risks" variant="medium" clickable value={summary.openBySeverity.Medium} caption="Open findings" onclick={() => viewSeverity('Medium')} />
    <StatCard label="Low Risks" variant="low" clickable value={summary.openBySeverity.Low} caption="Open findings" onclick={() => viewSeverity('Low')} />
    <StatCard label="Open Incidents" icon="⚠" variant="high" value={summary.openIncidents} caption="Not yet closed" />
    <StatCard label="Resolved Issues" icon="✔" variant="success" clickable value={summary.resolvedIssues} caption="Findings resolved" onclick={viewResolved} />
  </div>

  {#if summary.overdueFindings > 0}
    <div class="overdue-banner">
      <span><strong>{summary.overdueFindings}</strong> open findings are past their remediation due date.</span>
      <button type="button" class="btn btn-link" onclick={viewOverdue}>Review overdue findings →</button>
    </div>
  {/if}

  <!-- Charts row -->
  <div class="grid grid-2">
    <Panel title="Risk Distribution" subtitle="Open findings by severity">
      <RiskDistribution {distribution} total={summary.openFindings} onselect={viewSeverity} />
    </Panel>
    <Panel title="Findings Trend" subtitle="Detected vs. resolved, last 6 months">
      <IncidentTrend {trends} />
    </Panel>
  </div>

  <!-- Domains + alerts -->
  <div class="grid grid-wide">
    <Panel title="Security Domain Overview" subtitle="Control compliance score by domain">
      <DomainOverview {domains} />
    </Panel>
    <Panel title="Recent Security Alerts" subtitle="Latest events from monitoring sources">
      {#snippet actions()}
        <a href="/reports" class="btn btn-link small">All findings →</a>
      {/snippet}
      <RecentAlerts {alerts} {onAcknowledge} />
    </Panel>
  </div>

  <!-- Assets + incidents -->
  <div class="grid grid-2">
    <Panel title="Asset Coverage" subtitle="Monitored assets by category">
      <AssetCoverage categories={assetCategories} />
    </Panel>
    <Panel title="Active Security Incidents" subtitle="{activeIncidents.length} incidents not closed">
      <table class="table compact">
        <thead>
          <tr><th>ID</th><th>Incident</th><th>Severity</th><th>Status</th><th>Opened</th></tr>
        </thead>
        <tbody>
          {#each activeIncidents as incident (incident.id)}
            <tr>
              <td class="mono">{incident.id}</td>
              <td>{truncate(incident.title, 38)}</td>
              <td><SeverityBadge severity={incident.severity} /></td>
              <td>
                <span class="incident-status">
                  {#if incident.status === 'Investigating'}
                    <span class="pill pill-blue">Investigating</span>
                  {:else if incident.status === 'Contained'}
                    <span class="pill pill-green">Contained</span>
                  {:else}
                    <span class="pill pill-red">{incident.status}</span>
                  {/if}
                </span>
              </td>
              <td>{dayMonth(incident.openedOn)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </Panel>
  </div>
</section>

<style>
  .posture {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 16px;
  }
  .posture-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); }
  .posture-value { font-size: 26px; font-weight: 700; }
  .posture-value small { font-size: 13px; color: var(--text-muted); font-weight: 500; }

  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 14px;
    margin-bottom: 16px;
  }
  .overdue-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: #fff4e5;
    border: 1px solid #ffcc80;
    color: #7a4100;
    border-radius: 6px;
    padding: 10px 16px;
    margin-bottom: 16px;
    font-size: 13px;
  }
  .incident-status { white-space: nowrap; }
</style>
