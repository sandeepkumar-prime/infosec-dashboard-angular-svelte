<script lang="ts">
  // Monitored assets by category against the 95% target. Ported from Angular's asset-coverage component.
  import type { AssetCategory } from '$lib/core/models/security.models';
  import ProgressBar from '$lib/shared/components/ProgressBar.svelte';
  import { coverage, isBelowTarget } from '$lib/shared/charts';
  import { formatNumber, formatPercent1 } from '$lib/shared/format';

  let { categories = [] }: { categories?: AssetCategory[] } = $props();
</script>

{#each categories as category (category.category)}
  <div class="asset-row">
    <div class="asset-head">
      <span class="asset-name">{category.category}</span>
      <span class="asset-count">
        {formatNumber(category.monitored)} / {formatNumber(category.count)}
        <span class="asset-pct" class:below={isBelowTarget(category)}>{formatPercent1(coverage(category))}</span>
      </span>
    </div>
    <ProgressBar
      value={category.monitored}
      max={category.count}
      color={isBelowTarget(category) ? 'var(--sev-high)' : 'var(--accent)'}
    />
  </div>
{/each}
<p class="asset-note">Target coverage: 95%. Categories below target are highlighted.</p>

<style>
  .asset-row { margin-bottom: 12px; }
  .asset-head { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 4px; }
  .asset-name { font-weight: 600; color: var(--text-strong); }
  .asset-count { color: var(--text-muted); }
  .asset-pct { margin-left: 8px; font-weight: 700; color: var(--success); }
  .asset-pct.below { color: var(--sev-high); }
  .asset-note { font-size: 11px; color: var(--text-muted); margin: 4px 0 0; }
</style>
