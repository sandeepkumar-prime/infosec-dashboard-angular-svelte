<script lang="ts">
  // Recent security alerts with an "Unacknowledged only" filter, ported from Angular's recent-alerts component.
  // Angular's acknowledge output becomes the onAcknowledge callback prop; the filter is local UI state.
  import type { SecurityAlert } from '$lib/core/models/security.models';
  import SeverityBadge from '$lib/shared/components/SeverityBadge.svelte';
  import { relativeTime } from '$lib/shared/format';

  interface Props {
    alerts?: SecurityAlert[];
    onAcknowledge?: (alert: SecurityAlert) => void;
  }

  let { alerts = [], onAcknowledge }: Props = $props();

  let unacknowledgedOnly = $state(false);

  const visibleAlerts = $derived(unacknowledgedOnly ? alerts.filter((a) => !a.acknowledged) : alerts);
  const pendingCount = $derived(alerts.filter((a) => !a.acknowledged).length);
</script>

<div class="alerts-toolbar">
  <span class="pending">{pendingCount} awaiting acknowledgement</span>
  <label class="checkbox">
    <input type="checkbox" checked={unacknowledgedOnly} onchange={(e) => (unacknowledgedOnly = e.currentTarget.checked)} />
    Unacknowledged only
  </label>
</div>

{#if visibleAlerts.length}
  <ul class="alert-list">
    {#each visibleAlerts as alert (alert.id)}
      <li class="alert-item" class:acked={alert.acknowledged}>
        <SeverityBadge severity={alert.severity} />
        <div class="alert-body">
          <div class="alert-title">{alert.title}</div>
          <div class="alert-meta">{alert.source} · {alert.asset} · {relativeTime(alert.timestamp)}</div>
        </div>
        {#if !alert.acknowledged}
          <button type="button" class="btn btn-secondary small" onclick={() => onAcknowledge?.(alert)}>Acknowledge</button>
        {:else}
          <span class="acked-label">✔ Acknowledged</span>
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <div class="empty-state">No unacknowledged alerts. 🎉</div>
{/if}

<style>
  .alerts-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: var(--text-muted);
    margin-bottom: 8px;
  }
  .checkbox { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .alert-list { list-style: none; margin: 0; padding: 0; }
  .alert-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--border);
  }
  .alert-item:last-child { border-bottom: none; }
  .alert-item.acked { opacity: 0.65; }
  .alert-body { flex: 1; min-width: 0; }
  .alert-title { font-size: 13px; font-weight: 600; color: var(--text-strong); }
  .alert-meta { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
  .acked-label { font-size: 12px; color: var(--success); white-space: nowrap; }
</style>
