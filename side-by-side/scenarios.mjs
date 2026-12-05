// Card #34: the 71 scenarios of the Angular reference's docs/MIGRATION_VALIDATION.md (9b6a76d) as data.
// Each starts from a fresh page load of `path`; `steps` act like a person (real mouse and keys over the DevTools
// protocol) and `extra` names what is read at the end (page-side expressions; helpers in browser.mjs).
// `shot: true` takes the 1440 px screenshot of the final state (AC3). Step forms:
//   ['click', selector, text?, inner?]  ['clickLeft', selector]  ['type', selector, text]  ['clear', selector]
//   ['select', selector, option text]  ['key', key]  ['eval', expr]  ['read', 'key' | 'key.sub' | 'key[]', expr]
//   ['shot', state]  ['snapshot'] (take address/title/text now)  ['toastGone', text]  ['waitNoToast']
//   ['export'] (click Export CSV, keep the file)  ['reload']  ['lift'] (hover each KPI card, read its lift)
const path = () => 'location.pathname + location.search';
const ALT_9921 = 'Multiple failed admin logins detected';
const navTo = (label) => ['click', '.nav-link', label];
const ROW = '.findings-table tbody tr';
const rowStatus = `tx(row('F-1001')?.querySelector('td:nth-child(4)'))`;
const history = `$$('.timeline li').length`;
const update = `$$('button').find((b) => tx(b) === 'Update status')?.disabled ?? null`;
const sortMark = (h) => `tx(pick('.findings-table th', '${h}')?.querySelector('.sort-indicator'))`;
const E11 = [['select', '#status-select', 'Resolved'], ['type', '#comment', 'Patched Struts to 2.5.33'], ['click', 'button', 'Update status']];
const D = (id, steps, extra = { rowIds: 'ids()' }) => ({ id, path: '/reports', steps, extra });
const B = (id, extra = {}) => ({ id, path: '/dashboard', steps: [], extra, shot: true });

export const SCENARIOS = [
  { id: 'A1', build: true },
  { id: 'A2', path: '/', steps: [], shot: true },
  { id: 'A3', path: '/does-not-exist', steps: [], shot: true },
  { id: 'A4', path: '/dashboard', steps: [], shot: true },
  { id: 'A5', path: '/dashboard', steps: [], extra: { activeLink: `tx(document.querySelector('.nav-link.active .nav-label'))` }, shot: true },
  {
    id: 'A6', path: '/dashboard', shot: true,
    steps: [['read', 'sidebar[]', `document.querySelector('.sidebar').classList.contains('collapsed') ? 'collapsed' : 'expanded'`],
      ['click', '.menu-btn'], ['read', 'sidebar[]', `document.querySelector('.sidebar').classList.contains('collapsed') ? 'collapsed' : 'expanded'`],
      ['shot', 'collapsed'], ['click', '.menu-btn'],
      ['read', 'sidebar[]', `document.querySelector('.sidebar').classList.contains('collapsed') ? 'collapsed' : 'expanded'`]],
  },
  {
    id: 'A7', path: '/dashboard', shot: true,
    steps: [['read', 'titles./dashboard', 'document.title'], navTo('Security Reports'), ['read', 'titles./reports', 'document.title']],
  },
  {
    id: 'A8', path: '/dashboard', shot: true,
    steps: [['eval', 'window.sbsMarker = 34'], navTo('Security Reports'), ['read', 'addresses[]', path()], navTo('Security Dashboard'),
      ['read', 'addresses[]', path()]],
    extra: { reloaded: 'window.sbsMarker !== 34' },
  },

  B('B1', { scoreColour: `col(document.querySelector('.posture-value span'))` }),
  B('B2'),
  B('B3', { riskCards: `Object.fromEntries(['Critical', 'High', 'Medium', 'Low'].map((s) => [s, num(card(s + ' Risks')?.querySelector('.stat-value'))]))` }),
  B('B4', { openIncidents: `num(card('Open Incidents')?.querySelector('.stat-value'))` }),
  B('B5', { resolvedIssues: `num(card('Resolved Issues')?.querySelector('.stat-value'))` }),
  B('B6'),
  B('B7', { segmentColours: `$$('.legend-row .swatch').map((e) => col(e, 'backgroundColor'))`, donut: `col(document.querySelector('.donut'), 'backgroundImage')` }),
  B('B8', { trend: `$$('.group').map((g) => $$('.bar-value', g).map(num))`, netChangeColour: `col(document.querySelector('.trend-summary strong'))` }),
  B('B9', {
    domains: `Object.fromEntries($$('.domain').map((d) => [tx(d.querySelector('.domain-name')), { score: num(d.querySelector('.domain-score span')),
      trend: tx(d.querySelector('.trend')), open: parseInt(tx(d.querySelector('.domain-meta span:last-child'))) }]))`,
  }),
  B('B10', {
    scoreColours: `Object.fromEntries($$('.domain-score span').map((e) => [tx(e), col(e)]))`,
    barColours: `Object.fromEntries($$('.domain').map((d) => [tx(d.querySelector('.domain-score span')), col(d.querySelector('.fill'), 'backgroundColor')]))`,
  }),
  B('B11'),
  B('B12', {
    coverageColours: `Object.fromEntries($$('.asset-row').map((r) => [tx(r.querySelector('.asset-name')), col(r.querySelector('.fill'), 'backgroundColor')]))`,
    percentColours: `Object.fromEntries($$('.asset-row').map((r) => [tx(r.querySelector('.asset-name')), col(r.querySelector('.asset-pct'))]))`,
  }),
  B('B13'),

  { id: 'C1', path: '/dashboard', steps: [['click', '.stat-card', 'Critical Risks']], extra: { severityFilter: `document.querySelector('#severity').value` }, shot: true },
  { id: 'C2', path: '/dashboard', steps: [['click', '.stat-card', 'Resolved Issues']], shot: true },
  {
    id: 'C3', path: '/dashboard', steps: [['click', 'button', 'Review overdue findings →']], shot: true,
    extra: { overdueChecked: `document.querySelector('input[name=overdueOnly]').checked`, rowIds: 'ids()' },
  },
  { id: 'C4', path: '/dashboard', steps: [['click', '.legend-row', 'High']], shot: true },
  {
    id: 'C5', path: '/dashboard',
    steps: [['click', '.alert-item', ALT_9921, 'button'], ['snapshot'], ['read', 'rowDimmed',
      `(e => !!e && e.classList.contains('acked') && Number(getComputedStyle(e).opacity) < 1)($$('.alert-item').find((e) => tx(e).includes('${ALT_9921}')))`],
      ['read', 'toastColours', `(e => e ? [col(e, 'backgroundColor'), col(e, 'borderLeftColor'), col(e)] : null)(pick('.toast', 'Alert ALT-9921'))`], ['toastGone', 'Alert ALT-9921 acknowledged']],
  },
  {
    id: 'C6', path: '/dashboard',
    steps: [['click', '.alerts-toolbar input'], ['read', 'alertCounts[]', `$$('.alert-item').length`], ['read', 'hidden', `!$$('.alert-item').some((e) => e.classList.contains('acked'))`],
      ['click', '.alerts-toolbar input'], ['read', 'alertCounts[]', `$$('.alert-item').length`]],
  },
  {
    id: 'C7', path: '/dashboard',
    steps: [...Array(5).fill(['click', '.alert-item button']), ['click', '.alerts-toolbar input'], ['waitNoToast']],
  },
  { id: 'C8', path: '/dashboard', steps: [['click', 'a', 'All findings →']] },
  { id: 'C9', path: '/dashboard', steps: [['lift']] },

  D('D1', []),
  D('D2', [], {
    headers: `$$('.findings-table thead th').map((h) => h.innerText.replace(/\\s+/g, ' ').trim())`,
    leftBorderColours: `Object.fromEntries($$('${ROW}.sev-row').map((r) => { const s = [r, r.cells[0]].map((e) => getComputedStyle(e)).find((s) => parseFloat(s.borderLeftWidth) > 0);
      return [r.dataset.severity, s ? s.borderLeftColor : null]; }))`,
  }),
  D('D3', [], {
    overdueTagged: `$$('${ROW}').filter((r) => r.querySelector('.overdue-tag')).map((r) => tx(r.querySelector('.col-id')))`,
    dueColours: `Object.fromEntries(['F-1001', 'F-1017'].map((id) => [id, col(row(id)?.cells[7])]))`,
  }),
  D('D4', [['type', '#search', 'sql']]),
  D('D5', [['type', '#search', 'PRIYA']]),
  D('D6', [['type', '#search', 'web-app']]),
  D('D7', [['type', '#search', 'cloud']]),
  D('D8', [['type', '#search', 'sql'], ['click', '.clear']],
    { rowIds: 'ids()', searchValue: `document.querySelector('#search').value`, searchFocused: `document.activeElement?.id === 'search'` }),
  D('D9', [['click', '.page-title'], ['key', '/']], { searchFocused: `document.activeElement?.id === 'search'`, searchValue: `document.querySelector('#search').value` }),
  D('D10', [['select', '#severity', 'Critical']]),
  D('D11', ['Open', 'In Progress', 'Resolved', 'Accepted Risk'].flatMap((s) => [['select', '#status', s], ['read', `statusCounts.${s}`, 'ids().length']]), {}),
  D('D12', [['select', '#severity', 'Critical'], ['select', '#status', 'Open']]),
  D('D13', [['select', '#severity', 'High'], ['select', '#status', 'Open']]),
  D('D14', [['click', 'input[name=overdueOnly]'], ['select', '#severity', 'High']]),
  D('D15', [['type', '#search', 'zzz']]),
  {
    id: 'D16', path: '/reports?severity=Critical',
    steps: [['select', '#status', 'Open'], ['click', 'button', 'Reset filters']],
    extra: { rowIds: 'ids()', resetDisabledWhenClear: `pick('button', 'Reset filters').disabled` },
  },
  D('D17', [['click', '.findings-table th', 'CVSS']], { rowIds: 'ids()', sortIndicator: sortMark('CVSS') }),
  D('D18', [['click', '.findings-table th', 'CVSS'], ['click', '.findings-table th', 'CVSS']], { rowIds: 'ids()', sortIndicator: sortMark('CVSS') }),
  D('D19', [['click', '.findings-table th', 'Finding']]),
  D('D20', [['click', '.findings-table th', 'Due Date']]),
  D('D21', [['click', '.findings-table th', 'ID'], ['click', '.findings-table th', 'ID']]),
  D('D22', [['click', '.findings-table th', 'CVSS'], ['select', '#severity', 'High'], ['read', 'sortedThenFiltered', 'ids()'],
    ['select', '#severity', 'All severities'], ['select', '#status', 'Open'], ['click', '.findings-table th', 'Due Date']], { rowIds: 'ids()', sortIndicator: sortMark('Due Date') }),

  {
    id: 'E1', path: '/reports?severity=Critical', steps: [['click', ROW, 'F-1001']], shot: true,
    extra: { backdrop: `(e => !!e && getComputedStyle(e).display !== 'none')(document.querySelector('.backdrop'))`, rowHighlighted: `tx(document.querySelector('${ROW}.selected .col-id')) || null` },
  },
  { id: 'E2', path: '/reports/F-1001', steps: [], extra: { historyEntries: history } },
  {
    id: 'E3', path: '/reports',
    steps: ['F-1003', 'F-1017', 'F-1002'].flatMap((id) => [['click', ROW, id], ['read', `dueTexts.${id}`, `tx(document.querySelector('.drawer .due'))`], ['key', 'Escape']]),
  },
  { id: 'E4', path: '/reports/F-1001', steps: [], extra: { drawerOpen: `!!document.querySelector('.drawer')`, rowIds: 'ids()' } },
  { id: 'E5', path: '/reports/F-9999', steps: [] },
  {
    id: 'E6', path: '/reports?severity=Critical', shot: true,
    steps: [['click', ROW, 'F-1001'], ['click', '.close-btn'], ['read', 'closeAddresses.x', path()],
      ['click', ROW, 'F-1001'], ['clickLeft', '.backdrop'], ['read', 'closeAddresses.backdrop', path()],
      ['click', ROW, 'F-1001'], ['key', 'Escape'], ['read', 'closeAddresses.esc', path()]],
    extra: { severityFilter: `document.querySelector('#severity').value` },
  },
  { id: 'E7', path: '/reports/F-1001', steps: [], extra: { updateDisabled: update, statusValue: `document.querySelector('#status-select')?.selectedOptions[0]?.text.trim() ?? null` } },
  { id: 'E8', path: '/reports/F-1001', steps: [['select', '#status-select', 'Resolved'], ['type', '#comment', 'fix']], extra: { updateDisabled: update } },
  { id: 'E9', path: '/reports/F-1001', steps: [['type', '#comment', 'Some comment'], ['clear', '#comment']] },
  { id: 'E10', path: '/reports/F-1001', steps: [['type', '#comment', 'A valid comment']], extra: { updateDisabled: update } },
  {
    id: 'E11', path: '/reports/F-1001', steps: E11,
    extra: { updateDisabled: update, rowStatus, historyEntries: history, toastColours: `(e => e ? [col(e, 'backgroundColor'), col(e, 'borderLeftColor'), col(e)] : null)(pick('.toast', 'Finding F-1001'))`,
      overdueShown: `!!document.querySelector('.drawer .due.overdue') || !!row('F-1001')?.querySelector('.overdue-tag')` },
  },
  {
    id: 'E12', path: '/reports/F-1001', steps: [...E11, ['key', 'Escape'], navTo('Security Dashboard'), ['waitNoToast']],
    extra: {
      dashboard: `({ critical: num(card('Critical Risks')?.querySelector('.stat-value')), resolved: num(card('Resolved Issues')?.querySelector('.stat-value')),
        overdue: num(document.querySelector('.overdue-banner strong')), openRisks: num(document.querySelector('.donut-value')),
        applicationSecurityOpen: parseInt(tx($$('.domain').find((d) => tx(d).includes('Application Security'))?.querySelector('.domain-meta span:last-child'))) })`,
    },
  },
  { id: 'E13', path: '/reports/F-1001', steps: [...E11, ['reload']], extra: { rowStatus, historyEntries: history } },

  { id: 'F1', path: '/reports', steps: [['export']], extra: { toastColours: `(e => e ? [col(e, 'backgroundColor'), col(e, 'borderLeftColor'), col(e)] : null)(pick('.toast', 'Exported'))` } },
  { id: 'F2', path: '/reports', steps: [['export']] },
  { id: 'F3', path: '/reports', steps: [['export']] },
  { id: 'F4', path: '/reports', steps: [['select', '#severity', 'Critical'], ['export']] },
  { id: 'F5', path: '/reports', steps: [['type', '#search', 'zzz'], ['export']], extra: { toastColours: `(e => e ? [col(e, 'backgroundColor'), col(e, 'borderLeftColor'), col(e)] : null)(pick('.toast', 'No findings'))` } },
  { id: 'F6', path: '/reports', steps: [['export']] },
];
