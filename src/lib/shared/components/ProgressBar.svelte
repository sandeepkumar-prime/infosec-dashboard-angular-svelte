<script lang="ts">
  // Horizontal CSS progress bar. `value` and `max` produce the fill width. Ported from Angular's progress-bar.
  import { progressPercent } from '$lib/shared/charts';

  interface Props {
    value?: number;
    max?: number;
    color?: string;
    height?: number;
  }

  let { value = 0, max = 100, color = 'var(--accent)', height = 8 }: Props = $props();
</script>

<div class="track" style:height="{height}px">
  <div class="fill" style:width="{progressPercent(value, max)}%" style:background={color}></div>
</div>

<style>
  .track { width: 100%; background: var(--track); border-radius: 999px; overflow: hidden; }
  .fill { height: 100%; border-radius: 999px; transition: width 0.4s ease; }
</style>
