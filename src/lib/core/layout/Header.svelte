<script lang="ts">
  import { DEFAULT_APP_CONFIG, type AppConfig } from '$lib/core/config/app-config';
  import { formatAsOf, initials } from './header';

  let { config = DEFAULT_APP_CONFIG, onMenuToggle }: { config?: Readonly<AppConfig>; onMenuToggle?: () => void } =
    $props();
</script>

<header class="header">
  <button type="button" class="menu-btn" aria-label="Toggle navigation" onclick={() => onMenuToggle?.()}>☰</button>
  <div class="brand">
    <span class="brand-mark" aria-hidden="true">◈</span>
    <span class="brand-name">{config.appName}</span>
    <span class="brand-divider"></span>
    <span class="brand-org">{config.organization}</span>
  </div>
  <div class="header-right">
    <span class="as-of">Data as of {formatAsOf(config.referenceDate)} UTC</span>
    <span class="user">
      <span class="avatar">{initials(config.currentUser)}</span>
      <span class="user-name">{config.currentUser}</span>
    </span>
  </div>
</header>

<style>
  .header {
    height: 56px;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 20px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    position: sticky;
    top: 0;
    z-index: 10;
  }
  .menu-btn {
    border: none;
    background: transparent;
    font-size: 20px;
    cursor: pointer;
    color: var(--text);
    padding: 4px 8px;
    border-radius: 4px;
  }
  .menu-btn:hover { background: var(--hover); }
  .brand { display: flex; align-items: center; gap: 10px; }
  .brand-mark { color: var(--accent); font-size: 22px; }
  .brand-name { font-weight: 700; font-size: 17px; color: var(--primary); }
  .brand-divider { width: 1px; height: 20px; background: var(--border); }
  .brand-org { font-size: 13px; color: var(--text-muted); }
  .header-right { margin-left: auto; display: flex; align-items: center; gap: 20px; }
  .as-of { font-size: 12px; color: var(--text-muted); }
  .user { display: flex; align-items: center; gap: 8px; font-size: 13px; }
  .avatar {
    width: 30px; height: 30px; border-radius: 50%;
    background: var(--primary); color: #fff;
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 12px; font-weight: 700;
  }
  @media (max-width: 760px) {
    .brand-org, .brand-divider, .as-of, .user-name { display: none; }
  }
</style>
