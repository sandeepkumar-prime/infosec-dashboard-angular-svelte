<script lang="ts">
  // Pure-CSS donut chart built with a conic-gradient. Ported from Angular's donut-chart component.
  import { donutGradient, type ChartSegment } from '$lib/shared/charts';

  interface Props {
    segments?: ChartSegment[];
    centerValue?: string | number;
    centerLabel?: string;
    size?: number;
  }

  let { segments = [], centerValue, centerLabel, size = 160 }: Props = $props();
</script>

<div class="donut" style:width="{size}px" style:height="{size}px" style:background={donutGradient(segments)}>
  <div class="donut-hole">
    <span class="donut-value">{centerValue}</span>
    <span class="donut-label">{centerLabel}</span>
  </div>
</div>

<style>
  .donut {
    border-radius: 50%;
    position: relative;
    flex-shrink: 0;
  }
  .donut-hole {
    position: absolute;
    inset: 22%;
    top: 22%; left: 22%; right: 22%; bottom: 22%;
    background: var(--surface);
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  .donut-value { font-size: 26px; font-weight: 700; color: var(--text-strong); }
  .donut-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
</style>
