import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render } from 'svelte/server';
import { root } from './workflow.js';
import { buildInCopy, removeCopy, outputOf, serve, renderedDom } from './kit-build.js';

// What the title page shows today (main f9aa47c: index.html and src/App.svelte).
const APP_NAME = 'SecureScope 360';
const ORGANISATION = 'Northwind Global Services';

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('AC2 opening / shows the app name and organisation as today', () => {
  let copy;
  let server;
  let setupError;

  beforeAll(async () => {
    try {
      copy = buildInCopy();
      const out = outputOf(copy);
      if (!existsSync(resolve(out, 'index.html'))) throw new Error(`no index.html in ${out}`);
      server = await serve(out);
    } catch (e) {
      setupError = e;
    }
  }, 120000);

  afterAll(() => {
    server?.close();
    removeCopy(copy);
  });

  it('AC2.1 in a browser, / has the tab title, the app name as heading and the organisation', async () => {
    expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
    const dom = await renderedDom(`${server.url}/`);
    expect((dom.match(/<title>([^<]*)<\/title>/) ?? [])[1]).toBe(APP_NAME);
    const h1 = dom.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
    expect(h1 && text(h1[1])).toBe(APP_NAME);
    const p = dom.match(/<p\b[^>]*>([\s\S]*?)<\/p>/);
    expect(p && text(p[1])).toBe(ORGANISATION);
  }, 60000);

  it('AC2.2 the route for / renders the app name as heading and the organisation', async () => {
    const page = resolve(root, 'src/routes/+page.svelte');
    expect(existsSync(page), 'src/routes/+page.svelte').toBe(true);
    const { body } = render((await import(page)).default);
    expect(text((body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) ?? [])[1] ?? '')).toBe(APP_NAME);
    expect(text((body.match(/<p\b[^>]*>([\s\S]*?)<\/p>/) ?? [])[1] ?? '')).toBe(ORGANISATION);
  });
});
