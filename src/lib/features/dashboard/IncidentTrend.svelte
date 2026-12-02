<script lang="ts">
  // Detected vs. resolved findings per month, and the net change. Ported from Angular's incident-trend.
  import type { MonthlyTrend } from '$lib/core/models/security.models';
  import BarChart from '$lib/shared/components/BarChart.svelte';
  import { netChange, type BarSeries } from '$lib/shared/charts';

  let { trends = [] }: { trends?: MonthlyTrend[] } = $props();

  const series: BarSeries[] = [
    { name: 'Detected', color: '#3f6fb5' },
    { name: 'Resolved', color: '#2ec4b6' },
  ];

  const groups = $derived(trends.map((t) => ({ label: t.month, values: [t.detected, t.resolved] })));
  const net = $derived(netChange(trends));
</script>

<BarChart {series} {groups} />
<p class="trend-summary">
  Net change over period:
  <strong class:text-good={net <= 0} class:text-bad={net > 0}>{net > 0 ? '+' : ''}{net} findings</strong>
</p>

<style>
  .trend-summary { margin: 12px 0 0; font-size: 13px; color: var(--text-muted); }
  .text-good { color: var(--success); }
  .text-bad { color: var(--sev-critical); }
</style>
