// Card #68's helpers: where AC6.4's wait line sits in card #32's AC6 file, and the session AC6.0-AC6.3 play
// before AC6.4 reloads (resolve F-1001 from the drawer, close it, go to the Dashboard by the sidebar).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { root } from '../workflow.js';
import { readCard } from '../card-27/dashboard.js';
import { openAt, clickRow, clickAt, choose, typeComment, markWindow, sameWindow, UPDATE_BUTTON, CLOSE_BUTTON, DRAWER } from '../card-32/drawer.js';

export const AC6_FILE = 'tests/acceptance/card-32/AC6-submit-and-effects.test.js';

// AC6.4's wait as it was on main 58e01c8 (the wait that reads too early).
export const OLD_WAIT = `document.readyState === 'complete' && document.querySelectorAll('.stat-card').length >= 7`;

// The AC6 file's lines, and AC6.4's wait: the lines after its `Page.reload` up to its first `expect`
// (one line today; a range in case it wraps). `from` is -1 when there is no reload.
export function ac6Lines() {
  const lines = readFileSync(resolve(root, AC6_FILE), 'utf8').split('\n');
  const reload = lines.findIndex((l) => l.includes(`send('Page.reload'`));
  if (reload < 0) return { lines, from: -1, to: -1 };
  let to = reload + 1;
  while (to < lines.length && !/^\s*expect\(/.test(lines[to])) to += 1;
  return { lines, from: reload + 1, to };
}

// The page expression AC6.4 waits for, read from its wait (`waitFor(\`...\``), or null.
export function ac64Wait() {
  const { lines, from, to } = ac6Lines();
  if (from < 0) return null;
  return (lines.slice(from, to).join('\n').match(/\.waitFor\(\s*`([^`]*)`/) ?? [null, null])[1];
}

// AC6.0-AC6.3's session, ending on the Dashboard reached by the sidebar (Critical 3, Resolved 7 in memory).
export async function session(app) {
  await openAt(app, undefined, '/reports');
  await markWindow(app.page);
  await clickRow(app.page, 'F-1001');
  await choose(app.page, '#status-select', 'Resolved');
  await typeComment(app.page, 'Patched Struts to 2.5.33');
  await clickAt(app.page, UPDATE_BUTTON);
  await app.page.waitFor(`document.querySelectorAll('.toast').length >= 1`, 3000).catch(() => {});
  await clickAt(app.page, CLOSE_BUTTON);
  await app.page.waitFor(`!document.querySelector('${DRAWER}') && location.pathname === '/reports'`, 5000).catch(() => {});
  await clickAt(app.page, `document.querySelector('a[href="/dashboard"]')`);
  await app.page.waitFor(`location.pathname === '/dashboard'`, 5000).catch(() => {});
  await app.page.waitFor(`document.querySelectorAll('.panel').length >= 5`, 5000).catch(() => {});
  return { critical: (await readCard(app.page, 'Critical Risks'))?.value ?? null, resolved: (await readCard(app.page, 'Resolved Issues'))?.value ?? null };
}

// AC6.4's steps with the given wait, on a CPU slowed `rate` times: reload, wait, read Critical and Resolved.
// `marked` says the pre-reload page carried AC6.1's marker, so a wait that needs it gone proves a new page.
// A read that throws during the page swap counts as a read with nothing (null).
export async function reloadAndRead(app, wait, rate) {
  const marked = (await sameWindow(app.page).catch(() => null)) === 'same document';
  await app.page.send('Emulation.setCPUThrottlingRate', { rate });
  try {
    await app.page.send('Page.reload', {});
    await app.page.waitFor(wait, 10000).catch(() => {});
    const critical = (await readCard(app.page, 'Critical Risks').catch(() => null))?.value ?? null;
    const resolved = (await readCard(app.page, 'Resolved Issues').catch(() => null))?.value ?? null;
    return { marked, critical, resolved };
  } finally {
    await app.page.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
}
