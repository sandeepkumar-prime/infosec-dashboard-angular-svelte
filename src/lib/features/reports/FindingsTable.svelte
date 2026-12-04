<script lang="ts">
  // The findings register table, ported from Angular's findings-table component: renders the rows and
  // reports a header click through `onSortChange` (Angular's sortChange output) and a row click through
  // `onRowSelect` (Angular's rowSelect output); the row of `selectedId` is highlighted (card #32).
  import type { Finding, SortColumn, SortState } from '$lib/core/models/security.models';
  import { securityData } from '$lib/core/services/security-data.svelte';
  import SeverityBadge from '$lib/shared/components/SeverityBadge.svelte';
  import StatusBadge from '$lib/shared/components/StatusBadge.svelte';
  import { dayMonthYear, truncate } from '$lib/shared/format';

  interface Props {
    findings?: Finding[];
    sort?: SortState;
    onSortChange?: (column: SortColumn) => void;
    selectedId?: string | null;
    onRowSelect?: (finding: Finding) => void;
  }

  let { findings = [], sort, onSortChange, selectedId = null, onRowSelect }: Props = $props();

  interface ColumnDef {
    key: SortColumn;
    label: string;
    cssClass?: string;
  }

  const columns: ColumnDef[] = [
    { key: 'id', label: 'ID', cssClass: 'col-id' },
    { key: 'title', label: 'Finding' },
    { key: 'severity', label: 'Severity' },
    { key: 'status', label: 'Status' },
    { key: 'domain', label: 'Domain' },
    { key: 'cvssScore', label: 'CVSS', cssClass: 'col-num' },
    { key: 'discoveredOn', label: 'Discovered' },
    { key: 'dueDate', label: 'Due Date' },
  ];

  function sortIndicator(column: SortColumn): string {
    if (!sort || sort.column !== column) return '↕';
    return sort.direction === 'asc' ? '▲' : '▼';
  }

  function ariaSort(column: SortColumn): 'none' | 'ascending' | 'descending' {
    if (!sort || sort.column !== column) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  // Angular's number:'1.1-1' (en-US): exactly one decimal.
  const oneDecimal = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
</script>

<div class="table-wrap">
  <table class="table findings-table">
    <thead>
      <tr>
        {#each columns as col (col.key)}
          <th class={col.cssClass} class:sorted={sort?.column === col.key} aria-sort={ariaSort(col.key)} onclick={() => onSortChange?.(col.key)}>
            {col.label} <span class="sort-indicator">{sortIndicator(col.key)}</span>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each findings as finding, i (finding.id)}
        {@const overdue = securityData.isOverdue(finding)}
        <tr class="sev-row" data-severity={finding.severity.toLowerCase()} title="{finding.severity} severity" class:odd={i % 2 === 1} class:selected={finding.id === selectedId} onclick={() => onRowSelect?.(finding)}>
          <td class="col-id mono">{finding.id}</td>
          <td class="col-title">
            <div class="title">{truncate(finding.title, 48)}</div>
            <div class="sub">{finding.asset} · {finding.owner}</div>
          </td>
          <td><SeverityBadge severity={finding.severity} /></td>
          <td><StatusBadge status={finding.status} /></td>
          <td>{finding.domain}</td>
          <td class="col-num">{oneDecimal(finding.cvssScore)}</td>
          <td>{dayMonthYear(finding.discoveredOn)}</td>
          <td class:overdue>{dayMonthYear(finding.dueDate)}{#if overdue}{' '}<span class="overdue-tag">Overdue</span>{/if}</td>
        </tr>
      {/each}
      {#if !findings.length}
        <tr>
          <td colspan={columns.length} class="empty-state">No findings match the current filters.</td>
        </tr>
      {/if}
    </tbody>
  </table>
</div>

<style>
  .table-wrap { overflow-x: auto; }
  .findings-table th { cursor: pointer; user-select: none; white-space: nowrap; }
  .findings-table th:hover { color: var(--text-strong); }
  .findings-table th.sorted { color: var(--primary); }
  .sort-indicator { font-size: 10px; color: var(--text-muted); margin-left: 2px; }
  .findings-table tbody tr { cursor: pointer; }
  .findings-table tbody tr.odd { background: var(--surface-alt); }
  .findings-table tbody tr:hover { background: var(--hover); }
  .findings-table tbody tr.selected { background: #e3f2fd; }
  .col-id { width: 72px; }
  .col-num { text-align: right; }
  .title { font-weight: 600; color: var(--text-strong); }
  .sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
  .overdue { color: var(--sev-critical); font-weight: 600; white-space: nowrap; }
  .overdue-tag {
    display: inline-block;
    margin-left: 4px;
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 8px;
    background: #fdecea;
    color: var(--sev-critical);
  }
</style>
