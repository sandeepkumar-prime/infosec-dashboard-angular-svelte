<script lang="ts">
  import '../app.css';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { DEFAULT_APP_CONFIG } from '$lib/core/config/app-config';
  import Header from '$lib/core/layout/Header.svelte';
  import Sidebar from '$lib/core/layout/Sidebar.svelte';
  import Toast from '$lib/core/layout/Toast.svelte';
  import { createShellState } from '$lib/core/layout/shell-state.svelte';
  import { tabTitle } from '$lib/core/layout/title';

  let { children }: { children: Snippet } = $props();

  const shell = createShellState();
  const title = $derived(tabTitle(page.data.title as string | undefined, DEFAULT_APP_CONFIG.appName));
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<div class="shell">
  <Header onMenuToggle={shell.toggleSidebar} />
  <div class="shell-body">
    <Sidebar collapsed={shell.sidebarCollapsed} currentPath={page.url.pathname} />
    <main class="content">
      {@render children()}
    </main>
  </div>
</div>
<Toast />

<style>
  .shell { display: flex; flex-direction: column; height: 100vh; }
  .shell-body { display: flex; flex: 1; min-height: 0; }
  .content { flex: 1; overflow-y: auto; padding: 24px 28px 40px; min-width: 0; }
  @media (max-width: 760px) {
    .content { padding: 16px; }
  }
</style>
