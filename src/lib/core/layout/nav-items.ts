/** The sidebar's links, as in the Angular SidebarComponent. */
export interface NavItem {
  label: string;
  route: string;
  icon: string;
  description: string;
}

export const NAV_ITEMS: readonly NavItem[] = Object.freeze([
  { label: 'Security Dashboard', route: '/dashboard', icon: '▦', description: 'Posture overview' },
  { label: 'Security Reports', route: '/reports', icon: '☷', description: 'Findings register' },
]);

/**
 * Whether a link is highlighted for the current path, as Angular's `routerLinkActive` (not exact):
 * the route itself or any path below it, so a later /reports/<id> keeps Reports highlighted.
 */
export function isActive(route: string, currentPath: string): boolean {
  return currentPath === route || currentPath.startsWith(`${route}/`);
}
