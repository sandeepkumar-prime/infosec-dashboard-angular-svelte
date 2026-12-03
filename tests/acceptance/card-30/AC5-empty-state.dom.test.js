// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { mount, unmount, flushSync } from 'svelte';
import { root } from '../workflow.js';

// Angular's findings table shows one row reading "No findings match the current filters." across all eight
// columns when it is given no findings. No filter control can empty the table until card #31, so the table
// component (the card's design: src/lib/features/reports/FindingsTable.svelte) is mounted with no rows.
const TABLE = resolve(root, 'src/lib/features/reports/FindingsTable.svelte');

describe('AC5 the table shows "No findings match the current filters." when it has no rows', () => {
  const mounted = [];

  afterEach(() => {
    for (const { component, target } of mounted.splice(0)) {
      unmount(component);
      target.remove();
    }
  });

  it('AC5.9 an empty table has one row with the message, spanning the eight columns', async () => {
    expect(existsSync(TABLE), 'src/lib/features/reports/FindingsTable.svelte').toBe(true);
    const FindingsTable = (await import(TABLE)).default;
    const target = document.createElement('div');
    document.body.appendChild(target);
    const component = mount(FindingsTable, {
      target,
      props: { findings: [], sort: { column: 'severity', direction: 'desc' }, onSortChange: () => {} },
    });
    mounted.push({ component, target });
    flushSync();
    const rows = [...target.querySelectorAll('tbody tr')];
    expect(rows.length).toBe(1);
    const cell = rows[0].querySelector('td.empty-state');
    expect(cell?.textContent.trim()).toBe('No findings match the current filters.');
    expect(cell?.getAttribute('colspan')).toBe('8');
    expect(target.querySelectorAll('thead th').length).toBe(8);
  });
});
