/** Pure helpers of the header, ported from the Angular HeaderComponent and its template. */

/** The avatar's initials: the first letter of each space-separated word, upper case (Angular's `initials` getter). */
export function initials(currentUser: string): string {
  return currentUser
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = (n: number) => String(n).padStart(2, '0');

/**
 * The reference date as Angular's `date:'dd MMM yyyy, HH:mm':'UTC'` shows it (en-US), for example
 * "18 Nov 2026, 09:00". Built from UTC parts, so neither the machine's locale nor its time zone changes it.
 */
export function formatAsOf(referenceDate: string | Date): string {
  const d = new Date(referenceDate);
  return `${two(d.getUTCDate())} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
}
