<script lang="ts" module>
  export type StatCardVariant = 'default' | 'critical' | 'high' | 'medium' | 'low' | 'success' | 'info';
</script>

<script lang="ts">
  // KPI tile: label, large value and caption. Calls `onclick` when clickable (Angular's `cardClick`).

  interface Props {
    label: string;
    value: number | string;
    caption?: string;
    icon?: string;
    variant?: StatCardVariant;
    clickable?: boolean;
    onclick?: () => void;
  }

  let { label, value, caption = '', icon = '', variant = 'default', clickable = false, onclick }: Props = $props();

  function activate() {
    if (clickable) onclick?.();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key === 'Enter') activate();
  }
</script>

<!-- role="button" and tabindex are set together, only when clickable (as Angular's template does). -->
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events, a11y_no_noninteractive_tabindex -->
<div
  class="stat-card variant-{variant}"
  class:clickable
  role={clickable ? 'button' : undefined}
  tabindex={clickable ? 0 : undefined}
  onclick={activate}
  {onkeydown}
>
  <div class="stat-top">
    <span class="stat-label">{label}</span>
    {#if icon}<span class="stat-icon" aria-hidden="true">{icon}</span>{/if}
  </div>
  <div class="stat-value">{value}</div>
  {#if caption}<div class="stat-caption">{caption}</div>{/if}
</div>

<style>
  .stat-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-top: 3px solid var(--accent);
    border-radius: 8px;
    padding: 14px 16px;
    box-shadow: var(--shadow-sm);
    height: 100%;
    box-sizing: border-box;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
  }
  .stat-card.clickable { cursor: pointer; }
  .stat-card.clickable:hover,
  .stat-card.clickable:focus {
    transform: translateY(-2px);
    box-shadow: var(--shadow-md);
    outline: none;
  }
  .stat-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .stat-label {
    font-size: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }
  .stat-icon { font-size: 16px; opacity: 0.8; }
  .stat-value {
    font-size: 28px;
    font-weight: 700;
    margin: 6px 0 2px;
    color: var(--text-strong);
  }
  .stat-caption { font-size: 12px; color: var(--text-muted); }

  .variant-critical { border-top-color: var(--sev-critical); }
  .variant-critical .stat-value { color: var(--sev-critical); }
  .variant-high { border-top-color: var(--sev-high); }
  .variant-high .stat-value { color: var(--sev-high); }
  .variant-medium { border-top-color: var(--sev-medium); }
  .variant-medium .stat-value { color: #b98a00; }
  .variant-low { border-top-color: var(--sev-low); }
  .variant-low .stat-value { color: var(--sev-low); }
  .variant-success { border-top-color: var(--success); }
  .variant-info { border-top-color: var(--info); }
</style>
