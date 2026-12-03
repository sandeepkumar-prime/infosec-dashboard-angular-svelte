// Card #30's helpers for the findings register's acceptance tests. They open the built app at /reports in
// headless Chrome (card #36's helper, card #27's closeApp) and read the findings table as Angular's markup
// names it (table.findings-table, th with aria-sort and .sort-indicator, tbody tr.sev-row, .overdue-tag).
import { expect } from 'vitest';
import { openApp, closeApp } from '../card-27/dashboard.js';

export { openApp, closeApp };

export const HEADERS = ['ID', 'Finding', 'Severity', 'Status', 'Domain', 'CVSS', 'Discovered', 'Due Date'];

// Colours as the browser reports them (getComputedStyle), Angular's --sev-* palette.
export const SEVERITY_RGB = {
  Critical: 'rgb(198, 40, 40)',
  High: 'rgb(239, 108, 0)',
  Medium: 'rgb(242, 182, 0)',
  Low: 'rgb(46, 125, 50)',
};

// Opens /reports (optionally in a given time zone) as a fresh load, so the sort is back at its default, and
// waits until the table has rows, or 10 s pass; the assertions then say what is missing.
export async function openReports(app, setupError, timezoneId) {
  expect(setupError, String(setupError?.stderr ?? setupError ?? '')).toBeUndefined();
  if (timezoneId) await app.page.send('Emulation.setTimezoneOverride', { timezoneId });
  await app.page.goto(`${app.url}/reports`);
  await app.page.waitFor(`document.querySelectorAll('table.findings-table tbody tr').length >= 1`).catch(() => {});
}

const TEXT = `const text = (el) => el ? el.innerText.replace(/\\s+/g, ' ').trim() : null;`;

// The header cells: label (without the indicator), indicator, aria-sort and whether it has the `sorted` class.
export function readHeaders(page) {
  return page.eval(`(() => { ${TEXT}
    return [...document.querySelectorAll('table.findings-table thead th')].map((th) => {
      const ind = th.querySelector('.sort-indicator');
      const label = [...th.childNodes].filter((n) => n !== ind).map((n) => n.textContent).join('').replace(/\\s+/g, ' ').trim();
      return { label, indicator: text(ind), ariaSort: th.getAttribute('aria-sort'), sorted: th.classList.contains('sorted') };
    }); })()`);
}

// The ID column of every body row, in the order shown.
export function readIds(page) {
  return page.eval(`[...document.querySelectorAll('table.findings-table tbody tr.sev-row')].map((tr) => tr.querySelector('td')?.innerText.trim())`);
}

// Every body row as shown: the cells' text and the parts the criteria name.
export function readRows(page) {
  return page.eval(`(() => { ${TEXT}
    return [...document.querySelectorAll('table.findings-table tbody tr.sev-row')].map((tr) => {
      const td = [...tr.querySelectorAll('td')];
      const badge = td[2]?.querySelector('.badge');
      const status = td[3]?.querySelector('.status');
      const due = td[7];
      return {
        id: text(td[0]),
        title: text(td[1]?.querySelector('.title')),
        sub: text(td[1]?.querySelector('.sub')),
        severity: text(badge),
        badgeClasses: badge ? [...badge.classList].filter((c) => c.startsWith('badge')).sort() : null,
        status: text(status),
        // Angular's classes only: a framework may add its own scoping class (Svelte's svelte-xxxx).
        statusClasses: status ? [...status.classList].filter((c) => c.startsWith('status')).sort() : null,
        domain: text(td[4]),
        cvss: text(td[5]),
        discovered: text(td[6]),
        due: due ? due.childNodes[0]?.textContent.trim() ?? null : null,
        dueText: text(due),
        overdueClass: due ? due.classList.contains('overdue') : null,
        dueColor: due ? getComputedStyle(due).color : null,
        overdueTag: text(due?.querySelector('.overdue-tag')),
        dataSeverity: tr.getAttribute('data-severity'),
        borderLeft: td[0] ? getComputedStyle(td[0]).borderLeftColor : null,
        borderLeftWidth: td[0] ? getComputedStyle(td[0]).borderLeftWidth : null,
      };
    }); })()`);
}

// Clicks the header labelled `label` with a real mouse click and waits for the indicator to change.
export async function clickHeader(page, label) {
  const index = HEADERS.indexOf(label);
  const before = await page.eval(`document.querySelectorAll('table.findings-table thead th')[${index}]?.getAttribute('aria-sort')`);
  await page.click(`table.findings-table thead th:nth-child(${index + 1})`);
  await page
    .waitFor(`document.querySelectorAll('table.findings-table thead th')[${index}]?.getAttribute('aria-sort') !== ${JSON.stringify(before)}`, 5000)
    .catch(() => {});
}
