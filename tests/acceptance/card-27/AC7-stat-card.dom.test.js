// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { mount, unmount, flushSync } from 'svelte';
import { root } from '../workflow.js';

// The Angular app's shared/components/stat-card/stat-card.component.spec.ts (2 tests), ported with the same
// expected values. The component is mounted in a DOM (jsdom) and clicked, as Angular's TestBed does.
// Svelte has no output events: `cardClick` becomes the `onclick` callback prop (the card's design).
// Angular flips `clickable` on the same card; here a second card is mounted with clickable true.
const STAT_CARD = resolve(root, 'src/lib/shared/components/StatCard.svelte');

describe('AC7 the Angular stat card unit tests have Svelte counterparts with the same expected values', () => {
  const mounted = [];

  async function mountCard(props) {
    expect(existsSync(STAT_CARD), 'src/lib/shared/components/StatCard.svelte').toBe(true);
    const StatCard = (await import(STAT_CARD)).default;
    const target = document.createElement('div');
    document.body.appendChild(target);
    const component = mount(StatCard, { target, props: { label: 'Critical Risks', value: 4, variant: 'critical', ...props } });
    mounted.push({ component, target });
    flushSync();
    return target;
  }

  afterEach(() => {
    for (const { component, target } of mounted.splice(0)) {
      unmount(component);
      target.remove();
    }
  });

  it('AC7.11 renders label and value', async () => {
    const el = await mountCard({});
    expect(el.querySelector('.stat-label').textContent).toContain('Critical Risks');
    expect(el.querySelector('.stat-value').textContent.trim()).toBe('4');
    expect([...el.querySelector('.stat-card').classList]).toContain('variant-critical');
  });

  it('AC7.12 calls onclick (Angular: emits cardClick) only when clickable', async () => {
    const calls = [];
    const plain = await mountCard({ onclick: () => calls.push('plain') });
    plain.querySelector('.stat-card').click();
    flushSync();
    expect(calls).toEqual([]);

    const clickable = await mountCard({ clickable: true, onclick: () => calls.push('clickable') });
    clickable.querySelector('.stat-card').click();
    flushSync();
    expect(calls).toEqual(['clickable']);
  });
});
