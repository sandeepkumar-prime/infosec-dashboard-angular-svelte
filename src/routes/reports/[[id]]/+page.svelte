<script lang="ts">
  // The Angular reports page (reports.component.html): page header, then a panel with the filter bar (card #31),
  // the result count and the findings table. The address presets the filter: each time it changes, its
  // severity, status and overdue parameters fully define the filter (Angular's queryParamMap subscription);
  // changing a control does not write the address, and Reset removes the parameters (the person's answer on
  // card #31: as Angular). The sort lives in the page, not in the address. Export CSV (card #33) downloads the
  // rows as shown, filtered and sorted, as Angular's exportCsv().
  // Card #32: `/reports/<id>` (Angular's child route `:id`) opens the finding detail drawer over this page. A row
  // click opens it and closing returns to `/reports`, both keeping the query string (Angular's
  // queryParamsHandling: 'preserve'); the selected row is highlighted.
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { Finding, FindingFilter, SortColumn, SortState } from '$lib/core/models/security.models';
  import { download } from '$lib/core/services/csv-export';
  import { applyQuery, DEFAULT_FILTER, DEFAULT_SORT, filterFromParams, nextSort } from '$lib/core/services/finding-query';
  import { notifications } from '$lib/core/services/notifications.svelte';
  import { securityData } from '$lib/core/services/security-data.svelte';
  import FindingDetail from '$lib/features/reports/FindingDetail.svelte';
  import FindingsFilter from '$lib/features/reports/FindingsFilter.svelte';
  import FindingsTable from '$lib/features/reports/FindingsTable.svelte';
  import Panel from '$lib/shared/components/Panel.svelte';

  // Taken from the address before the first render (the app is client only), so a drill-down never shows
  // the unfiltered rows for a frame.
  let filter: FindingFilter = $state(filterFromParams(page.url.searchParams));
  let sort: SortState = $state(DEFAULT_SORT);
  const total = $derived(securityData.findings.length);
  const rows = $derived(applyQuery(securityData.findings, filter, sort));
  const selectedId = $derived(page.params.id ?? null);

  // Each new address (a drill-down, Back, Reset) defines the filter again. Reading `search` makes the effect
  // depend on the query string only, so it does not re-run, and wipe the person's choices, for anything else.
  let lastSearch = page.url.search;
  $effect.pre(() => {
    const search = page.url.search;
    if (search === lastSearch) return;
    lastSearch = search;
    filter = filterFromParams(page.url.searchParams);
  });

  function onFilterChange(next: FindingFilter) {
    filter = { ...next };
  }

  function onReset() {
    filter = { ...DEFAULT_FILTER };
    // Angular navigate([], { queryParams: {} }): drop the drill-down parameters, adding a history entry.
    if (page.url.search) goto('/reports', { keepFocus: true, noScroll: true });
  }

  function onSortChange(column: SortColumn) {
    sort = nextSort(sort, column);
  }

  // Angular onSelect: navigate([finding.id], { relativeTo: route, queryParamsHandling: 'preserve' }).
  function onRowSelect(finding: Finding) {
    goto(`/reports/${encodeURIComponent(finding.id)}${page.url.search}`, { keepFocus: true, noScroll: true });
  }

  // Angular close(): navigate(['../'], { relativeTo: route, queryParamsHandling: 'preserve' }).
  function onClose() {
    goto(`/reports${page.url.search}`, { noScroll: true });
  }

  // Angular reports.component.ts exportCsv(): nothing to export gives a red toast and no file.
  function exportCsv() {
    if (!rows.length) {
      notifications.show('No findings to export', 'error');
      return;
    }
    const fileName = download(rows);
    notifications.show(`Exported ${rows.length} findings to ${fileName}`, 'success');
  }
</script>

<section class="page">
  <div class="page-header">
    <div>
      <h1 class="page-title">Security Reports</h1>
      <p class="page-subtitle">Detailed register of security findings across all domains</p>
    </div>
    <button type="button" class="btn btn-primary" onclick={exportCsv}>⭳ Export CSV</button>
  </div>

  <Panel>
    <FindingsFilter {filter} {onFilterChange} {onReset} />

    <div class="result-count">
      Showing <strong>{rows.length}</strong> of {total} findings
    </div>

    <FindingsTable findings={rows} {sort} {onSortChange} {selectedId} {onRowSelect} />
  </Panel>
</section>

{#if selectedId}
  <FindingDetail id={selectedId} {onClose} />
{/if}

<style>
  .result-count {
    font-size: 13px;
    color: var(--text-muted);
    margin: 4px 0 10px;
  }
</style>
