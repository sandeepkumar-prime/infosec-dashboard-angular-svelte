/**
 * Builds and downloads CSV files in the browser (no backend), ported line for line from the Angular app's
 * core/services/csv-export.service.ts. The injectable class becomes pure functions with the same names; the
 * file name, the bytes (no byte-order mark, CR LF between lines and none after the last) and the download are
 * as Angular's.
 */
import type { Finding } from '../models/security.models';

export const CSV_COLUMNS: { header: string; value: (f: Finding) => string | number }[] = [
  { header: 'ID', value: (f) => f.id },
  { header: 'Title', value: (f) => f.title },
  { header: 'Severity', value: (f) => f.severity },
  { header: 'Status', value: (f) => f.status },
  { header: 'Domain', value: (f) => f.domain },
  { header: 'Asset', value: (f) => f.asset },
  { header: 'Owner', value: (f) => f.owner },
  { header: 'CVSS', value: (f) => f.cvssScore.toFixed(1) },
  { header: 'Discovered On', value: (f) => f.discoveredOn },
  { header: 'Due Date', value: (f) => f.dueDate },
];

/** Escapes a value per RFC 4180: wrap in quotes when it contains a comma, quote or newline. */
export function escape(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

export function toCsv(findings: Finding[]): string {
  const header = CSV_COLUMNS.map((c) => c.header).join(',');
  const rows = findings.map((f) => CSV_COLUMNS.map((c) => escape(c.value(f))).join(','));
  return [header, ...rows].join('\r\n');
}

/** The machine's clock, not the app's fixed reference date, and its UTC day, as Angular. */
export function buildFileName(date: Date = new Date()): string {
  return 'security-findings-' + date.toISOString().substring(0, 10) + '.csv';
}

/** Downloads the findings as a CSV file through a temporary link; returns the file name. */
export function download(findings: Finding[]): string {
  const fileName = buildFileName();
  const blob = new Blob([toCsv(findings)], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return fileName;
}
