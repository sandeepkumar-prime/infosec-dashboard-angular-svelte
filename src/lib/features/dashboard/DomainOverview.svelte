<script lang="ts">
  // One card per security domain: trend arrow, score, progress bar, controls and open findings.
  // Ported from Angular's domain-overview component.
  import type { DomainSummary } from '$lib/core/models/security.models';
  import ProgressBar from '$lib/shared/components/ProgressBar.svelte';
  import { scoreColor, scoreColorOf } from '$lib/shared/score-color';

  let { domains = [] }: { domains?: DomainSummary[] } = $props();
</script>

<div class="domain-grid">
  {#each domains ?? [] as domain (domain.name)}
    <div class="domain">
      <div class="domain-head">
        <span class="domain-name">{domain.name}</span>
        <span class="trend">
          {#if domain.trend === 'up'}
            <span class="trend-up" title="Improving">▲</span>
          {:else if domain.trend === 'down'}
            <span class="trend-down" title="Declining">▼</span>
          {:else}
            <span class="trend-flat" title="Stable">▬</span>
          {/if}
        </span>
      </div>
      <div class="domain-score">
        <span use:scoreColor={domain.score}>{domain.score}</span><small>/100</small>
      </div>
      <ProgressBar value={domain.score} color={scoreColorOf(domain.score)} />
      <div class="domain-meta">
        <span>{domain.controlsPassing}/{domain.controlsTotal} controls passing</span>
        <span class:has-open={domain.openFindings > 0}>
          {domain.openFindings} open {domain.openFindings === 1 ? 'finding' : 'findings'}
        </span>
      </div>
    </div>
  {/each}
</div>

<style>
  .domain-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 12px;
  }
  .domain {
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 12px 14px;
    background: var(--surface-alt);
  }
  .domain-head { display: flex; justify-content: space-between; align-items: center; }
  .domain-name { font-size: 13px; font-weight: 600; color: var(--text-strong); }
  .trend-up { color: var(--success); }
  .trend-down { color: var(--sev-critical); }
  .trend-flat { color: var(--text-muted); }
  .domain-score { font-size: 22px; font-weight: 700; margin: 6px 0; }
  .domain-score small { font-size: 12px; color: var(--text-muted); font-weight: 500; }
  .domain-meta {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 11px;
    color: var(--text-muted);
  }
  .has-open { color: var(--sev-high); font-weight: 600; }
</style>
