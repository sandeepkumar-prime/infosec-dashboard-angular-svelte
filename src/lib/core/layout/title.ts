/**
 * The browser tab title for a page, as the Angular AppComponent sets it on each navigation:
 * "<page title> | <app name>", or the app name alone when the page has no title.
 */
export function tabTitle(pageTitle: string | null | undefined, appName: string): string {
  return pageTitle ? `${pageTitle} | ${appName}` : appName;
}
