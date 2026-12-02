/** Thresholds shared by all score visualisations. Ported from Angular's score-color.directive.ts. */
export function scoreLevel(score: number): 'good' | 'fair' | 'poor' {
  if (score >= 80) return 'good';
  return score >= 65 ? 'fair' : 'poor';
}

export const SCORE_COLORS = { good: '#2e7d32', fair: '#e09b00', poor: '#c62828' };

/** The text colour for a 0-100 score (>= 80 green, >= 65 amber, otherwise red). */
export const scoreColorOf = (score: number): string => SCORE_COLORS[scoreLevel(score)];

/**
 * Svelte action for Angular's `[appScoreColor]` directive: sets the element's inline text colour.
 * Usage: <span use:scoreColor={domain.score}>{domain.score}</span>
 */
export function scoreColor(node: HTMLElement, score: number) {
  node.style.color = scoreColorOf(score);
  return {
    update(next: number) {
      node.style.color = scoreColorOf(next);
    },
  };
}
