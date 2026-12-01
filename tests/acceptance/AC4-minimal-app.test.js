import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { build } from 'vite';
import { root } from './workflow.js';
import { buildInCopy, removeCopy, outputOf } from './kit-build.js';

// UI component kits and chart libraries the Angular app does without (local rule).
const UI_OR_CHART = [
  /chart/i, /^d3(-|$)/, /plotly/, /echarts/, /highcharts/, /apexcharts/, /^recharts$/, /^layercake$/, /^@?visx/,
  /bootstrap/, /tailwind/, /material/, /^@smui\//, /flowbite/, /^@skeletonlabs\//, /carbon-components/, /^bits-ui$/,
  /^@melt-ui\//, /^shadcn/, /^daisyui$/, /^bulma$/, /primeng|primevue|primesvelte/i, /^svelte-ui/, /^attractions$/,
];

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? filesUnder(p) : [p];
  });
}

describe('AC4 a minimal Svelte app: no UI or chart libraries, core/shared/features, builds, has a passing test', () => {
  it('AC4.1 it is a Svelte app built with Vite', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps).toHaveProperty('svelte');
    expect(deps).toHaveProperty('vite');
    // SvelteKit keeps its HTML shell in src/app.html, not a root index.html (amended on card #35, the person's item 2).
    expect(existsSync(resolve(root, 'src/app.html'))).toBe(true);
    expect(filesUnder(resolve(root, 'src')).some((f) => f.endsWith('.svelte'))).toBe(true);
  });

  it('AC4.2 it has no UI or chart library among its dependencies', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies });
    const banned = names.filter((n) => UI_OR_CHART.some((re) => re.test(n)));
    expect(banned).toEqual([]);
  });

  it('AC4.3 it keeps the Angular app structure: core, shared and features folders', () => {
    for (const folder of ['core', 'shared', 'features']) {
      const p = resolve(root, 'src/lib', folder);
      expect(existsSync(p) && statSync(p).isDirectory(), `src/lib/${folder}`).toBe(true);
    }
  });

  it('AC4.4 it has at least one unit test of its own, beside these acceptance tests', () => {
    const own = filesUnder(resolve(root, 'src')).filter((f) => /\.test\.(js|ts)$/.test(f));
    expect(own.length).toBeGreaterThan(0);
  });

  // Amended on card #35 (the person's item 2): SvelteKit's adapter chooses the output folder (build/), so the app's
  // own build runs in a copy of the repository and the adapter's folder is read, instead of an in-process build
  // into a chosen folder.
  it('AC4.5 it builds: index.html and a script bundle come out', () => {
    let copy;
    try {
      copy = buildInCopy();
      const outDir = outputOf(copy);
      expect(existsSync(join(outDir, 'index.html'))).toBe(true);
      expect(filesUnder(outDir).some((f) => f.endsWith('.js'))).toBe(true);
    } finally {
      removeCopy(copy);
    }
  }, 120000);
});
