<script lang="ts">
  // A finding's or incident's severity as a coloured badge. Ported from Angular's severity-badge.
  // The unstyled .badge-host span stands for Angular's component host element: as a flex item it lays out
  // the badge as Angular does (card #66).
  import type { Severity } from '$lib/core/models/security.models';

  let { severity }: { severity: Severity } = $props();
</script>

<span class="badge-host"><span class="badge badge-{severity?.toLowerCase()}">{severity}</span></span>

<style>
  .badge {
    display: inline-block;
    min-width: 64px;
    text-align: center;
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: #fff;
  }
  .badge-critical { background: var(--sev-critical); }
  .badge-high { background: var(--sev-high); }
  .badge-medium { background: var(--sev-medium); color: #3d2f00; }
  .badge-low { background: var(--sev-low); }
</style>
