<script lang="ts">
  import { NAV_ITEMS, isActive } from './nav-items';

  // The current path comes from the layout, so this component needs no router and renders in a plain test.
  let { collapsed = false, currentPath = '' }: { collapsed?: boolean; currentPath?: string } = $props();
</script>

<nav class="sidebar" class:collapsed aria-label="Main navigation">
  <div class="nav-section">Navigation</div>
  {#each NAV_ITEMS as item (item.route)}
    <a
      class="nav-link"
      class:active={isActive(item.route, currentPath)}
      href={item.route}
      title={collapsed ? item.label : null}
    >
      <span class="nav-icon" aria-hidden="true">{item.icon}</span>
      <span class="nav-text">
        <span class="nav-label">{item.label}</span>
        <span class="nav-desc">{item.description}</span>
      </span>
    </a>
  {/each}
  <div class="sidebar-footer">
    <span class="nav-text">v1.0.0 · Mock data</span>
  </div>
</nav>

<style>
  .sidebar {
    width: 232px;
    background: var(--primary);
    color: #c9d6ea;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 16px 10px;
    box-sizing: border-box;
    transition: width 0.2s ease;
  }
  .sidebar.collapsed { width: 64px; }
  .nav-section {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 0 10px 8px;
    color: #7f93b2;
  }
  .collapsed .nav-section, .collapsed .nav-text { display: none; }
  .nav-link {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px;
    margin-bottom: 4px;
    border-radius: 6px;
    color: inherit;
    text-decoration: none;
    border-left: 3px solid transparent;
  }
  .nav-link:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
  .nav-link.active {
    background: rgba(46, 196, 182, 0.14);
    border-left-color: var(--accent);
    color: #fff;
  }
  .nav-icon { font-size: 18px; width: 24px; text-align: center; }
  .nav-text { display: flex; flex-direction: column; }
  .nav-label { font-size: 14px; font-weight: 600; }
  .nav-desc { font-size: 11px; color: #7f93b2; }
  .sidebar-footer { margin-top: auto; padding: 10px; font-size: 11px; color: #7f93b2; }
</style>
