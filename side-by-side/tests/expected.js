// The expected result of each scenario of the Angular repository's docs/MIGRATION_VALIDATION.md (at 9b6a76d),
// written as checks on one app's reading. A reading is what the run recorded at the end of the scenario's steps:
//   { address, title, text: [visible text lines], extra: { named readings }, file: { name, content } | null,
//     timing: { not compared between apps } }
// `address` is the path and query. `text` is innerText split into trimmed non-empty lines. The `extra` keys
// named here are part of the run's contract: the run must record them. Where the document names a colour by word
// ("amber", "red"), the check here is that the colour was read; AC2 then requires the Svelte colour to equal the
// Angular one.
//
// Steps the run follows where the document leaves them open:
//   E1, E6: start at /reports?severity=Critical, open F-1001; E6 closes it three times (x, backdrop, Esc),
//           recording each address in extra.closeAddresses.
//   E12, E13: one session: E11's steps, then the dashboard (E12) or a reload of /reports/F-1001 (E13).
//   F6: the file of F1, every field checked for RFC 4180 quoting.
import { csvFields } from './helpers.js';

const FILE_NAME = /^security-findings-\d{4}-\d{2}-\d{2}\.csv$/;
const sorted = (a) => [...a].sort();
const defined = (v) => v !== undefined && v !== null && v !== '';
const inOrder = (...words) => ({ order: words });
const lines = (file) => file.content.split(/\r?\n/).filter((l) => l !== '');

export const EXPECTED = {
  A1: { extra: { build: 'ok' } },
  A2: { address: '/dashboard' },
  A3: { address: '/dashboard' },
  A4: { text: ['SecureScope 360', 'Northwind Global Services', 'Data as of 18 Nov 2026, 09:00 UTC', 'SA', 'Security Analyst'] },
  A5: { text: ['Security Dashboard', 'Posture overview', 'Security Reports', 'Findings register'], extra: { activeLink: 'Security Dashboard' } },
  A6: { extra: { sidebar: ['expanded', 'collapsed', 'expanded'] } },
  A7: { extra: { titles: { '/dashboard': 'Security Dashboard | SecureScope 360', '/reports': 'Security Reports | SecureScope 360' } } },
  A8: { extra: { reloaded: false } },

  B1: { text: ['75'], extra: { scoreColour: defined } },
  B2: { text: ['3,309', '96.6% of 3,427 assets'] },
  B3: { extra: { riskCards: { Critical: 4, High: 6, Medium: 7, Low: 4 } } },
  B4: { extra: { openIncidents: 5 } },
  B5: { extra: { resolvedIssues: 6 } },
  B6: { text: [/\b4\s+open findings are past their remediation due date\./] },
  B7: {
    text: ['21', 'OPEN RISKS', /Critical\s*4\s*\/?\s*19%/, /High\s*6\s*\/?\s*29%/, /Medium\s*7\s*\/?\s*33%/, /Low\s*4\s*\/?\s*19%/],
    extra: { segmentColours: (v) => Array.isArray(v) && v.length === 4 && new Set(v).size === 4 },
  },
  B8: {
    text: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', /Net change over period:\s*\+16 findings/],
    extra: { trend: [[42, 35], [38, 40], [51, 39], [46, 44], [33, 41], [29, 24]], netChangeColour: defined },
  },
  B9: {
    text: ['Network Security', 'Identity & Access', 'Application Security', 'Data Protection', 'Endpoint Security', 'Cloud Security',
      '40/48', '25/36', '26/42', '23/30', '25/28', '29/40', /\b1 open finding\b(?!s)/],
    extra: {
      domains: {
        'Network Security': { score: 82, trend: '▲', open: 5 },
        'Identity & Access': { score: 68, trend: '▼', open: 5 },
        'Application Security': { score: 61, trend: '▬', open: 5 },
        'Data Protection': { score: 77, trend: '▲', open: 3 },
        'Endpoint Security': { score: 88, trend: '▲', open: 2 },
        'Cloud Security': { score: 72, trend: '▼', open: 1 },
      },
    },
  },
  B10: {
    // extra.scoreColours: domain score -> colour of its number and bar, e.g. { "82": "rgb(...)", ... }
    extra: {
      scoreColours: (c) =>
        !!c && c['82'] === c['88'] && c['68'] === c['72'] && c['72'] === c['77'] &&
        new Set([c['82'], c['68'], c['61']]).size === 3,
    },
  },
  B11: {
    // The person's answer on the card (2026-12-04): neither app shows alert IDs, so the alert titles are checked
    // newest first (ALT-9921, -9919, -9914, -9908, -9902, -9897 of the mock data).
    text: [inOrder('Multiple failed admin logins detected', 'Ransomware signature matched in email attachment',
      'Port scan from external IP 203.0.113.45', 'Privilege escalation attempt on Linux host',
      'Expired TLS certificate on internal service', 'Anomalous data download volume'), '5 awaiting acknowledgement',
      '18 min ago', '1 h ago', '5 h ago', '11 h ago', '18 h ago', '1 d ago', 'Acknowledged'],
  },
  B12: {
    text: [/81\s*\/\s*87/, '93.1%', /64\s*\/\s*64/, '100.0%'],
    // extra.coverageColours: category -> colour; Applications differs from every other category
    extra: {
      coverageColours: (c) =>
        !!c && Object.keys(c).length === 6 && defined(c.Applications) &&
        Object.entries(c).every(([k, v]) => k === 'Applications' || v !== c.Applications),
    },
  },
  B13: { text: [inOrder('INC-2041', 'INC-2038', 'INC-2036', 'INC-2033', 'INC-2024'), 'Investigating', 'Contained', '5 incidents not closed'] },

  C1: { address: '/reports?severity=Critical', text: ['Showing 5 of 30 findings'], extra: { severityFilter: 'Critical' } },
  C2: { address: '/reports?status=Resolved', text: ['Showing 6 of 30 findings'] },
  C3: { address: '/reports?overdue=true', extra: { overdueChecked: true, rowIds: (r) => same(r, ['F-1001', 'F-1006', 'F-1013', 'F-1020']) } },
  C4: { address: '/reports?severity=High', text: ['Showing 9 of 30 findings'] },
  C5: {
    text: ['Acknowledged', '4 awaiting acknowledgement', 'Alert ALT-9921 acknowledged'],
    extra: { rowDimmed: true },
    timing: { toastGoneMs: (ms) => ms >= 3000 && ms <= 6500 },
  },
  C6: { extra: { alertCounts: [5, 6] } }, // shown after ticking, then after unticking
  C7: { text: ['No unacknowledged alerts. 🎉'] },
  C8: { address: '/reports' },
  C9: {
    // extra.lift: KPI card title -> whether it lifts on hover
    extra: { lift: (l) => !!l && l['Total Assets Monitored'] === false && l['Open Incidents'] === false && Object.values(l).some((v) => v === true) },
  },

  D1: { text: ['Showing 30 of 30 findings'], extra: { rowIds: (r) => r?.length === 30 && r[0] === 'F-1001' && r[29] === 'F-1030' } },
  D2: {
    // The person's answer on the card (2026-12-04): no fixed header text and no ignoring case. The headers as shown
    // (innerText) are read into extra.headers, and AC2's second half requires the Svelte ones to equal the Angular
    // ones exactly, case included.
    text: [/\b\d{2} [A-Z][a-z]{2} \d{4}\b/, /\b\d\.\d\b/],
    extra: {
      headers: (h) => Array.isArray(h) && h.length === 8 && h.every((x) => typeof x === 'string' && x !== ''),
      leftBorderColours: (v) => !!v && Object.keys(v).length >= 4, // severity -> row border colour
    },
  },
  D3: { extra: { overdueTagged: (r) => same(r, ['F-1001', 'F-1006', 'F-1013', 'F-1020']) } },
  D4: { extra: { rowIds: ['F-1005'] } },
  D5: { extra: { rowIds: (r) => r?.length === 6 } },
  D6: { extra: { rowIds: (r) => same(r, ['F-1001', 'F-1011', 'F-1016', 'F-1029']) } },
  D7: { extra: { rowIds: (r) => r?.length === 5 } },
  D8: { extra: { rowIds: (r) => r?.length === 30, searchValue: '', searchFocused: true } },
  D9: { extra: { searchFocused: true } },
  D10: { extra: { rowIds: (r) => r?.length === 5 } },
  D11: { extra: { statusCounts: { Open: 15, 'In Progress': 6, Resolved: 6, 'Accepted Risk': 3 } } },
  D12: { extra: { rowIds: (r) => same(r, ['F-1001', 'F-1003']) } },
  D13: { extra: { rowIds: (r) => same(r, ['F-1006', 'F-1008', 'F-1009', 'F-1011', 'F-1013']) } },
  D14: { extra: { rowIds: (r) => same(r, ['F-1006', 'F-1013']) } },
  D15: { text: ['Showing 0 of 30 findings', 'No findings match the current filters.'], extra: { rowIds: [] } },
  D16: { address: '/reports', extra: { rowIds: (r) => r?.length === 30, resetDisabledWhenClear: true } },
  D17: { extra: { rowIds: (r) => r?.[0] === 'F-1028' && r?.[1] === 'F-1030', sortIndicator: '▲' } },
  D18: { extra: { rowIds: (r) => r?.[0] === 'F-1001' && r?.[1] === 'F-1005' && r?.[2] === 'F-1002', sortIndicator: '▼' } },
  D19: { extra: { rowIds: (r) => r?.[0] === 'F-1029' && r?.[1] === 'F-1011' && r?.at(-1) === 'F-1008' } },
  D20: { extra: { rowIds: (r) => r?.[0] === 'F-1014' && r?.[1] === 'F-1018' && r?.[2] === 'F-1004' } },
  D21: { extra: { rowIds: (r) => r?.[0] === 'F-1030' } },
  D22: { extra: { rowIds: (r) => Array.isArray(r) && r.length > 0 } },

  E1: { address: '/reports/F-1001?severity=Critical', extra: { backdrop: true, rowHighlighted: 'F-1001' } },
  E2: {
    text: ['F-1001', 'Critical', 'Open', 'Overdue by 7 days', 'Application Security', 'web-app-07', 'Priya Sharma', '9.8',
      '28 Oct 2026', '11 Nov 2026', 'Automated Scanner', /28 Oct 2026,?\s*10:00/],
    extra: { historyEntries: 1 },
  },
  E3: { extra: { dueTexts: { 'F-1003': 'Due in 1 day', 'F-1017': 'Due today', 'F-1002': 'Due in 2 days' } } },
  E4: { address: '/reports/F-1001', extra: { drawerOpen: true, rowIds: (r) => r?.length === 30 } },
  E5: { address: '/reports/F-9999', text: ['Finding not found', 'No finding exists with ID F-9999.'] },
  E6: {
    address: '/reports?severity=Critical',
    extra: { closeAddresses: { x: '/reports?severity=Critical', backdrop: '/reports?severity=Critical', esc: '/reports?severity=Critical' }, severityFilter: 'Critical' },
  },
  E7: { extra: { updateDisabled: true, statusValue: 'Open' } },
  E8: { text: ['Comment must be at least 10 characters.', '3/300'], extra: { updateDisabled: true } },
  E9: { text: ['Comment is required.'] },
  E10: { text: ['Select a status different from the current status.'], extra: { updateDisabled: true } },
  E11: {
    text: ['Finding F-1001 updated to "Resolved"', 'Patched Struts to 2.5.33', 'Security Analyst'],
    extra: { updateDisabled: true, rowStatus: 'Resolved', overdueShown: false, historyEntries: 2 },
  },
  E12: { address: '/dashboard', extra: { dashboard: { critical: 3, resolved: 7, overdue: 3, openRisks: 20, applicationSecurityOpen: 4 } } },
  E13: { address: '/reports/F-1001', extra: { rowStatus: 'Open', historyEntries: 1 } },

  F1: {
    text: [/Exported 30 findings to security-findings-\d{4}-\d{2}-\d{2}\.csv/],
    file: (f) => FILE_NAME.test(f?.name) && lines(f).length === 31,
  },
  F2: { file: (f) => !!f && lines(f)[0] === 'ID,Title,Severity,Status,Domain,Asset,Owner,CVSS,Discovered On,Due Date' },
  F3: {
    file: (f) => !!f && lines(f).includes('F-1001,Remote code execution in Apache Struts,Critical,Open,Application Security,web-app-07,Priya Sharma,9.8,2026-10-28,2026-11-11'),
  },
  F4: { file: (f) => !!f && lines(f).length === 6 },
  F5: { text: ['No findings to export'], file: (f) => f === null },
  F6: { file: (f) => !!f && lines(f).length === 31 && lines(f).every((l) => csvFields(l)?.length === 10) },
};

// JSON with object keys sorted, so key order never decides equality.
export function canon(v) {
  if (Array.isArray(v)) return `[${v.map(canon).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}

function same(actual, wanted) {
  return Array.isArray(actual) && JSON.stringify(sorted(actual)) === JSON.stringify(sorted(wanted));
}

// Returns the list of failed checks for one reading (empty when the expected result holds).
export function failedChecks(id, reading) {
  const want = EXPECTED[id];
  const failed = [];
  if (!want) return [`no expected result for ${id}`];
  if (!reading) return ['no reading'];
  if (want.address !== undefined && reading.address !== want.address) failed.push(`address ${reading.address} != ${want.address}`);
  const text = (reading.text ?? []).join('\n');
  for (const t of want.text ?? []) {
    if (t instanceof RegExp) {
      if (!t.test(text)) failed.push(`text lacks ${t}`);
    } else if (t && typeof t === 'object' && t.order) {
      const at = t.order.map((w) => text.indexOf(w));
      if (at.some((i) => i < 0) || at.some((i, k) => k > 0 && i <= at[k - 1])) failed.push(`text order ${t.order.join(' < ')}`);
    } else if (!reading.text?.some((l) => l.includes(t))) failed.push(`text lacks "${t}"`);
  }
  for (const [group, checks] of [['extra', want.extra], ['timing', want.timing]]) {
    for (const [k, v] of Object.entries(checks ?? {})) {
      const got = reading[group]?.[k];
      const ok = typeof v === 'function' ? v(got) : canon(got) === canon(v);
      if (!ok) failed.push(`${group}.${k} = ${JSON.stringify(got)}`);
    }
  }
  if (want.file && !want.file(reading.file ?? null)) failed.push(`file ${reading.file?.name ?? 'none'}`);
  return failed;
}
