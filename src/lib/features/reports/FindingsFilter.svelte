<script lang="ts">
  // The findings filter bar, ported from Angular's features/reports/components/findings-filter. It works on a
  // local copy of the filter, re-taken whenever the `filter` prop changes (Angular's ngOnChanges), and emits
  // the whole filter on every change; search emits on each keystroke, as ngModelChange does.
  import { FINDING_STATUSES, SEVERITIES, type FindingFilter } from '$lib/core/models/security.models';
  import { hasActiveFilters } from '$lib/core/services/finding-query';

  interface Props {
    filter: FindingFilter;
    onFilterChange: (filter: FindingFilter) => void;
    onReset: () => void;
  }

  let { filter, onFilterChange, onReset }: Props = $props();

  // A writable derived: a fresh copy whenever `filter` changes, overwritten by the controls in between.
  let model: FindingFilter = $derived({ ...filter });
  let searchInput: HTMLInputElement | undefined = $state();

  const active = $derived(hasActiveFilters(model));

  function emitChange() {
    onFilterChange({ ...model });
  }

  // The controls set the model themselves (no bind:), so the model is updated before the filter is emitted.
  function update(change: Partial<FindingFilter>) {
    model = { ...model, ...change };
    emitChange();
  }

  function clearSearch() {
    update({ search: '' });
    searchInput?.focus();
  }

  // Keyboard shortcut: "/" focuses the search box, unless the person is already typing in a field.
  function onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    const typing = !!target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    if (event.key === '/' && !typing) {
      event.preventDefault();
      searchInput?.focus();
    }
  }

  function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    emitChange();
  }
</script>

<svelte:document onkeydown={onKeydown} />

<form class="filters" novalidate onsubmit={onSubmit}>
  <div class="field search-field">
    <label for="search">Search</label>
    <div class="search-box">
      <input
        id="search"
        bind:this={searchInput}
        type="text"
        name="search"
        placeholder="ID, title, asset, owner or domain  ( / )"
        autocomplete="off"
        value={model.search}
        oninput={(e) => update({ search: e.currentTarget.value })}
      />
      {#if model.search}
        <button type="button" class="clear" aria-label="Clear search" onclick={clearSearch}>×</button>
      {/if}
    </div>
  </div>

  <div class="field">
    <label for="severity">Severity</label>
    <select id="severity" name="severity" value={model.severity}
      onchange={(e) => update({ severity: e.currentTarget.value as FindingFilter['severity'] })}>
      <option value="All">All severities</option>
      {#each SEVERITIES as s (s)}
        <option value={s}>{s}</option>
      {/each}
    </select>
  </div>

  <div class="field">
    <label for="status">Status</label>
    <select id="status" name="status" value={model.status}
      onchange={(e) => update({ status: e.currentTarget.value as FindingFilter['status'] })}>
      <option value="All">All statuses</option>
      {#each FINDING_STATUSES as s (s)}
        <option value={s}>{s}</option>
      {/each}
    </select>
  </div>

  <div class="field checkbox-field">
    <label class="checkbox">
      <input type="checkbox" name="overdueOnly" checked={model.overdueOnly}
        onchange={(e) => update({ overdueOnly: e.currentTarget.checked })} />
      Overdue only
    </label>
  </div>

  <div class="field actions">
    <button type="button" class="btn btn-secondary" disabled={!active} onclick={onReset}>Reset filters</button>
  </div>
</form>

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 14px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--border);
    margin-bottom: 10px;
  }
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field label { font-size: 12px; font-weight: 600; color: var(--text-muted); }
  .search-field { flex: 1; min-width: 240px; }
  .search-box { position: relative; }
  .search-box input { width: 100%; padding-right: 28px; }
  .clear {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%);
    border: none; background: transparent; font-size: 16px; cursor: pointer; color: var(--text-muted);
  }
  .checkbox-field { padding-bottom: 8px; }
  .checkbox { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text); cursor: pointer; }
  .checkbox-field label { font-weight: 500; }
</style>
