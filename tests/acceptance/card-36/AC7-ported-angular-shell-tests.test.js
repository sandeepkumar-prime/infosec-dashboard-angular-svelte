import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from 'svelte/server';
import { root } from '../workflow.js';

// The Angular app's src/app/app.component.spec.ts, ported. Where they land is the card's design:
// the sidebar component and the shell's state in src/lib/core/layout/.
const SIDEBAR = resolve(root, 'src/lib/core/layout/Sidebar.svelte');
const SHELL_STATE = resolve(root, 'src/lib/core/layout/shell-state.svelte.ts');

describe('AC7 the Angular shell unit tests have Svelte counterparts', () => {
  it('AC7.1 renders the shell with both navigation links (labels "Security Dashboard", "Security Reports")', async () => {
    expect(existsSync(SIDEBAR), 'src/lib/core/layout/Sidebar.svelte').toBe(true);
    const Sidebar = (await import(SIDEBAR)).default;
    const { body } = render(Sidebar, { props: { collapsed: false, currentPath: '/dashboard' } });
    const labels = [...body.matchAll(/<span\b[^>]*class="nav-label\b[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map((m) =>
      m[1].replace(/<!--[\s\S]*?-->/g, '').trim(),
    );
    expect(labels).toEqual(['Security Dashboard', 'Security Reports']);
  });

  it('AC7.2 toggles the sidebar: it starts expanded and one toggle collapses it', async () => {
    expect(existsSync(SHELL_STATE), 'src/lib/core/layout/shell-state.svelte.ts').toBe(true);
    const { createShellState } = await import(SHELL_STATE);
    const shell = createShellState();
    expect(shell.sidebarCollapsed).toBe(false);
    shell.toggleSidebar();
    expect(shell.sidebarCollapsed).toBe(true);
  });
});
