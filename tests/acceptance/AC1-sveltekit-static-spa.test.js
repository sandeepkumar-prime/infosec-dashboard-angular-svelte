import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from './workflow.js';
import { buildInCopy, removeCopy, outputOf, filesUnder } from './kit-build.js';

describe('AC1 the app builds with SvelteKit as a static single-page app', () => {
  let copy;
  let buildError;

  beforeAll(() => {
    try {
      copy = buildInCopy();
    } catch (e) {
      buildError = e;
    }
  }, 120000);

  afterAll(() => removeCopy(copy));

  it('AC1.1 SvelteKit and its static adapter are among the dependencies', () => {
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps).toHaveProperty('@sveltejs/kit');
    expect(deps).toHaveProperty('@sveltejs/adapter-static');
  });

  it('AC1.2 svelte.config.js uses the static adapter with a fallback page', async () => {
    const source = readFileSync(resolve(root, 'svelte.config.js'), 'utf8');
    expect(source).toMatch(/@sveltejs\/adapter-static/);
    expect(source).toMatch(/\bfallback\s*:/);
    const config = (await import(resolve(root, 'svelte.config.js'))).default;
    expect(config?.kit?.adapter?.name).toBe('@sveltejs/adapter-static');
  });

  it('AC1.3 the root layout turns server rendering off, as the Angular app is client-only', async () => {
    const layout = resolve(root, 'src/routes/+layout.ts');
    expect(existsSync(layout), 'src/routes/+layout.ts').toBe(true);
    const mod = await import(layout);
    expect(mod.ssr).toBe(false);
  });

  it('AC1.4 the build writes a static single-page app: an HTML shell and script bundles, the page drawn in the browser', () => {
    expect(buildError, String(buildError?.stderr ?? buildError ?? '')).toBeUndefined();
    const out = outputOf(copy);
    expect(existsSync(resolve(out, 'index.html')), 'build/index.html').toBe(true);
    expect(filesUnder(out).some((f) => f.endsWith('.js')), 'a script bundle under build/').toBe(true);
    const html = readFileSync(resolve(out, 'index.html'), 'utf8');
    // Server rendering off: the shell holds no page text; the client draws it.
    expect(html).not.toMatch(/Northwind Global Services/);
    expect(html).toMatch(/_app\//);
  });
});
