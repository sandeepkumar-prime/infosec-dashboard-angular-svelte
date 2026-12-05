<script lang="ts">
  // A finding's status as a coloured dot and label. Ported from Angular's status-badge.
  // The unstyled .badge-host span stands for Angular's component host element: as a flex item it lays out
  // the badge as Angular does (card #66).
  import type { FindingStatus } from '$lib/core/models/security.models';
  import { STATUS_CLASSES } from '$lib/shared/constants';

  let { status }: { status: FindingStatus } = $props();
</script>

<span class="badge-host"><span class="status {STATUS_CLASSES[status] || ''}"><span class="dot"></span>{status}</span></span>

<style>
  .status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
  .status-open { color: #c62828; }
  .status-progress { color: #1565c0; }
  .status-resolved { color: #2e7d32; }
  .status-accepted { color: #6a5acd; }
</style>
