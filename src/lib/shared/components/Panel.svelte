<script lang="ts">
  // Card container with a header. Angular's content projection becomes snippets:
  // <Panel title="...">{#snippet actions()}...{/snippet} body </Panel>
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    subtitle?: string;
    actions?: Snippet;
    children?: Snippet;
  }

  let { title = '', subtitle = '', actions, children }: Props = $props();
</script>

<section class="panel">
  {#if title}
    <header class="panel-header">
      <div>
        <h2 class="panel-title">{title}</h2>
        {#if subtitle}<p class="panel-subtitle">{subtitle}</p>{/if}
      </div>
      <div class="panel-actions">
        {@render actions?.()}
      </div>
    </header>
  {/if}
  <div class="panel-body">
    {@render children?.()}
  </div>
</section>

<style>
  .panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 8px;
    box-shadow: var(--shadow-sm);
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  .panel-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px 12px;
    border-bottom: 1px solid var(--border);
  }
  .panel-title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--text-strong);
  }
  .panel-subtitle {
    margin: 2px 0 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .panel-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .panel-body {
    padding: 16px 20px 20px;
    flex: 1;
  }
</style>
