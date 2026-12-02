import { DEFAULT_APP_CONFIG, type AppConfig } from '../../core/config/app-config';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Describes a due date relative to the reference date: "Overdue by N days", "Due today", "Due in N days".
 * Ported from Angular's DueStatusPipe.
 */
export function dueStatus(dueDate: string, config: Readonly<AppConfig> = DEFAULT_APP_CONFIG): string {
  if (!dueDate) return '';
  const today = Date.parse(config.referenceDate.substring(0, 10));
  const days = Math.round((Date.parse(dueDate) - today) / DAY_MS);
  if (days < 0) return 'Overdue by ' + Math.abs(days) + (days === -1 ? ' day' : ' days');
  if (days === 0) return 'Due today';
  return 'Due in ' + days + (days === 1 ? ' day' : ' days');
}
