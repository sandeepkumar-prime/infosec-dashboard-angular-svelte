<script lang="ts">
  // The Angular reports page (reports.component.html): page header, then a panel with the result count and
  // the findings table. The filter is fixed at its default until card #31 adds the filter controls and their
  // URL parameters; the Export CSV button (the person's answer on card #30) and the finding detail drawer
  // come with their own cards. The sort lives in the page, not in the URL, as in Angular.
  import type { SortColumn, SortState } from '$lib/core/models/security.models';
  import { applyQuery, DEFAULT_FILTER, DEFAULT_SORT, nextSort } from '$lib/core/services/finding-query';
  import { securityData } from '$lib/core/services/security-data.svelte';
  import FindingsTable from '$lib/features/reports/FindingsTable.svelte';
  import Panel from '$lib/shared/components/Panel.svelte';

  let sort: SortState = $state(DEFAULT_SORT);
  const total = $derived(securityData.findings.length);
  const rows = $derived(applyQuery(securityData.findings, DEFAULT_FILTER, sort));

  function onSortChange(column: SortColumn) {
    sort = nextSort(sort, column);
  }
</script>

<section class="page">
  <div class="page-header">
    <div>
      <h1 class="page-title">Security Reports</h1>
      <p class="page-subtitle">Detailed register of security findings across all domains</p>
    </div>
  </div>

  <Panel>
    <div class="result-count">
      Showing <strong>{rows.length}</strong> of {total} findings
    </div>

    <FindingsTable findings={rows} {sort} {onSortChange} />
  </Panel>
</section>

<style>
  .result-count {
    font-size: 13px;
    color: var(--text-muted);
    margin: 4px 0 10px;
  }
</style>
