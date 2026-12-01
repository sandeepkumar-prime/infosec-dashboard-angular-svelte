/**
 * Application-wide configuration, ported from the Angular app's core/config/app-config.ts
 * (there provided through an InjectionToken; here a plain module).
 */
export interface AppConfig {
  appName: string;
  organization: string;
  currentUser: string;
  /**
   * Fixed "now" used for relative times and overdue calculations so that the
   * baseline application and the migrated application render identical output.
   */
  referenceDate: string;
}

export const DEFAULT_APP_CONFIG: Readonly<AppConfig> = Object.freeze({
  appName: 'SecureScope 360',
  organization: 'Northwind Global Services',
  currentUser: 'Security Analyst',
  referenceDate: '2026-11-18T09:00:00Z',
});

/** The fixed reference instant as a Date (a new object on each call, so callers cannot change it). */
export function referenceNow(config: Readonly<AppConfig> = DEFAULT_APP_CONFIG): Date {
  return new Date(config.referenceDate);
}
