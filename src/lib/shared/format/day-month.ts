const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * "2026-11-07" -> "07 Nov" (Angular's `date:'dd MMM'` in en-US). Angular reads a plain "yyyy-MM-dd" as a local
 * date, so the day shown never moves with the time zone; `new Date("2026-11-07")` would be UTC midnight and show
 * "06 Nov" west of UTC. The parts are read directly instead. Other date strings go through `Date`.
 */
export function dayMonth(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (m) return `${m[3]} ${MONTHS[Number(m[2]) - 1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}`;
}
