<script lang="ts">
  // The app's toasts, ported from Angular's core/layout/toast: a stack at the bottom right, newest last.
  // Mounted once in the root layout, so every page shows them.
  import { notifications } from '$lib/core/services/notifications.svelte';
</script>

<div class="toast-container" aria-live="polite">
  {#each notifications.toasts as toast (toast.id)}
    <div class="toast toast-{toast.type}" role="status">
      <span class="toast-message">{toast.message}</span>
      <button type="button" class="toast-close" aria-label="Dismiss" onclick={() => notifications.dismiss(toast.id)}>×</button>
    </div>
  {/each}
</div>

<style>
  .toast-container {
    position: fixed;
    right: 20px;
    bottom: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 100;
  }
  .toast {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 260px;
    max-width: 380px;
    padding: 12px 14px;
    border-radius: 6px;
    color: #fff;
    font-size: 13px;
    box-shadow: var(--shadow-md);
  }
  .toast-success { background: #1f7a3a; }
  .toast-info { background: #1565c0; }
  .toast-error { background: #b3261e; }
  .toast-message { flex: 1; }
  .toast-close {
    border: none;
    background: transparent;
    color: inherit;
    font-size: 18px;
    cursor: pointer;
    line-height: 1;
  }
</style>
