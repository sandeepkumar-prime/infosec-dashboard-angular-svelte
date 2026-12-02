<script lang="ts">
  // The Angular dashboard's page header, KPI row and overdue banner (dashboard.component.html lines 1-43).
  // The KPI cards' click-through and the banner's button are wired by card #31.
  import { securityData } from '$lib/core/services/security-data.svelte';
  import StatCard from '$lib/shared/components/StatCard.svelte';
  import { formatNumber, formatPercent1 } from '$lib/shared/format';
  import { scoreColor } from '$lib/shared/score-color';

  const summary = $derived(securityData.summary);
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
    <StatCard label="Critical Risks" variant="critical" clickable value={summary.openBySeverity.Critical} caption="Open findings" />
    <StatCard label="High Risks" variant="high" clickable value={summary.openBySeverity.High} caption="Open findings" />
    <StatCard label="Medium Risks" variant="medium" clickable value={summary.openBySeverity.Medium} caption="Open findings" />
    <StatCard label="Low Risks" variant="low" clickable value={summary.openBySeverity.Low} caption="Open findings" />
    <StatCard label="Open Incidents" icon="⚠" variant="high" value={summary.openIncidents} caption="Not yet closed" />
    <StatCard label="Resolved Issues" icon="✔" variant="success" clickable value={summary.resolvedIssues} caption="Findings resolved" />
  </div>

  {#if summary.overdueFindings > 0}
    <div class="overdue-banner">
      <span><strong>{summary.overdueFindings}</strong> open findings are past their remediation due date.</span>
      <button type="button" class="btn btn-link">Review overdue findings →</button>
    </div>
  {/if}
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
</style>
