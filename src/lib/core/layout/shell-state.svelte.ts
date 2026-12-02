/** The shell's own state, as the Angular AppComponent holds it: the sidebar starts expanded. */
export interface ShellState {
  readonly sidebarCollapsed: boolean;
  toggleSidebar(): void;
}

export function createShellState(): ShellState {
  let sidebarCollapsed = $state(false);
  return {
    get sidebarCollapsed() {
      return sidebarCollapsed;
    },
    toggleSidebar() {
      sidebarCollapsed = !sidebarCollapsed;
    },
  };
}
