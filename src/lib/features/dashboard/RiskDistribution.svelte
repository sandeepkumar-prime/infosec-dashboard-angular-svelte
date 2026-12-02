<script lang="ts">
  // Donut and legend of open findings by severity. Ported from Angular's risk-distribution component.
  // A legend row calls `onselect` with its severity; card #31 wires that to /reports?severity=...
  import type { Severity, SeverityCount } from '$lib/core/models/security.models';
  import DonutChart from '$lib/shared/components/DonutChart.svelte';
  import ProgressBar from '$lib/shared/components/ProgressBar.svelte';
  import { SEVERITY_COLORS } from '$lib/shared/constants';
  import { formatPercent0 } from '$lib/shared/format';

  interface Props {
    distribution?: SeverityCount[];
    total?: number;
    onselect?: (severity: Severity) => void;
  }

  let { distribution = [], total = 0, onselect }: Props = $props();

  const segments = $derived(
    (distribution ?? []).map((d) => ({ label: d.severity, value: d.count, color: SEVERITY_COLORS[d.severity] })),
  );
</script>

<div class="risk">
  <DonutChart {segments} centerValue={total} centerLabel="Open risks" />
  <ul class="legend">
    {#each distribution ?? [] as item (item.severity)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <li class="legend-row" onclick={() => onselect?.(item.severity)}>
        <span class="swatch" style:background={SEVERITY_COLORS[item.severity]}></span>
        <span class="legend-label">{item.severity}</span>
        <span class="legend-count">{item.count}</span>
        <span class="legend-pct">{formatPercent0(item.percent)}</span>
        <div class="legend-bar">
          <ProgressBar value={item.percent * 100} color={SEVERITY_COLORS[item.severity]} height={6} />
        </div>
      </li>
    {/each}
  </ul>
</div>

<style>
  .risk { display: flex; align-items: center; gap: 28px; flex-wrap: wrap; }
  .legend { list-style: none; margin: 0; padding: 0; flex: 1; min-width: 200px; }
  .legend-row {
    display: grid;
    grid-template-columns: 12px 1fr 32px 44px;
    grid-template-areas: "sw label count pct" "bar bar bar bar";
    align-items: center;
    column-gap: 8px;
    row-gap: 4px;
    padding: 6px 8px;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
  }
  .legend-row:hover { background: var(--hover); }
  .swatch { grid-area: sw; width: 12px; height: 12px; border-radius: 3px; }
  .legend-label { grid-area: label; }
  .legend-count { grid-area: count; font-weight: 700; text-align: right; }
  .legend-pct { grid-area: pct; color: var(--text-muted); text-align: right; }
  .legend-bar { grid-area: bar; }
</style>
