# Card #34: Angular feature coverage, walked

Every table row of the Angular reference's `docs/ANGULAR_FEATURE_COVERAGE.md` (at `9b6a76d`), with the Svelte
file(s) that provide it on this branch, or why it does not apply. First column: the reference row's first cell,
word for word. Paths are from the repository root.

Rows that need the finding detail drawer name the files of card #32 (pull request #62, merged into main at
`58e01c8` and into this branch): `src/lib/features/reports/FindingDetail.svelte`,
`src/lib/features/reports/finding-form.ts`, and the optional-id route `src/routes/reports/[[id]]/`.

## 1. Architecture & modules

| Angular construct | Svelte file(s) | How |
|---|---|---|
| Root `NgModule` + `bootstrap` | `src/app.html`, `src/routes/+layout.svelte`, `svelte.config.js` | SvelteKit boots the client router from the static shell; the root layout is the app shell |
| Core module with `@Optional() @SkipSelf()` guard | Does not apply: no module system; the singletons are module-level state (`src/lib/core/services/security-data.svelte.ts`) | |
| Shared module exporting declarations | Does not apply: no module system; components are imported directly (`src/lib/shared/components/`) | |
| Lazy-loaded feature modules (`loadChildren`) | `src/routes/dashboard/+page.svelte`, `src/routes/reports/[[id]]/+page.svelte` | SvelteKit splits code per route |
| Feature routing modules (`forChild`) | `src/routes/dashboard/+page.ts`, `src/routes/reports/[[id]]/+page.ts` | Route folders are the route table |

## 2. Routing & navigation

| Angular construct | Svelte file(s) | How |
|---|---|---|
| `redirectTo` / wildcard `**` | `src/routes/[...rest]/+page.ts` | Catch-all route redirects to `/dashboard` |
| `routerLink`, `routerLinkActive` | `src/lib/core/layout/Sidebar.svelte`, `src/lib/core/layout/nav-items.ts`, `src/routes/dashboard/+page.svelte` | Plain links; active class from the current path |
| Child route with param `:id` + nested `<router-outlet>` | `src/routes/reports/[[id]]/+page.ts`, `src/lib/features/reports/FindingDetail.svelte` | Card #32: optional `[[id]]` route with the drawer |
| `ActivatedRoute.paramMap` | `src/lib/features/reports/FindingDetail.svelte` | Card #32: `page.params.id` |
| `ActivatedRoute.queryParamMap` | `src/routes/reports/[[id]]/+page.svelte`, `src/lib/core/services/finding-query.ts` | `page.url.searchParams` read into the filter |
| `Router.navigate` with `queryParams`, `relativeTo`, `queryParamsHandling: 'preserve'` | `src/routes/dashboard/+page.svelte`, `src/routes/reports/[[id]]/+page.svelte`, `src/lib/features/reports/FindingDetail.svelte` | `goto()`; the drawer keeps `?search` (card #32) |
| `NavigationEnd` events + route `data.title` + `Title` service | `src/routes/+layout.svelte`, `src/lib/core/layout/title.ts` | `<svelte:head><title>` from the route's `title` data |
| `scrollPositionRestoration` | `src/routes/+layout.svelte` | SvelteKit scrolls to the top on navigation by default |

## 3. Dependency injection & services

| Angular construct | Svelte file(s) | How |
|---|---|---|
| `@Injectable({ providedIn: 'root' })` | `src/lib/core/services/security-data.svelte.ts`, `src/lib/core/services/notifications.svelte.ts`, `src/lib/core/services/finding-query.ts`, `src/lib/core/services/csv-export.ts` | Module singletons |
| `InjectionToken` + `useValue` provider + `@Inject()` | `src/lib/core/config/app-config.ts` | Exported config constant |
| Service-to-service injection | `src/lib/core/services/finding-query.ts`, `src/lib/core/services/security-data.ts` | Direct import |
| Injection into pipes | `src/lib/shared/format/relative-time.ts`, `src/lib/shared/format/due-status.ts` | Plain functions importing the config |
| RxJS `BehaviorSubject` state | `src/lib/core/services/security-data.svelte.ts`, `src/lib/core/services/notifications.svelte.ts` | Svelte 5 `$state` |
| RxJS `map`, `combineLatest`, `switchMap`, `filter`, `startWith`, `takeUntil` | `src/routes/reports/[[id]]/+page.svelte`, `src/routes/dashboard/+page.svelte` | `$derived` and `$effect` |

## 4. Components & templates

| Angular construct | Svelte file(s) | How |
|---|---|---|
| `@Input()` | `src/lib/shared/components/StatCard.svelte`, `src/lib/shared/components/Panel.svelte`, `src/lib/shared/components/ProgressBar.svelte` | `$props()` |
| `@Output()` + `EventEmitter` | `src/lib/shared/components/StatCard.svelte`, `src/lib/features/dashboard/RiskDistribution.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/lib/features/reports/FindingsFilter.svelte`, `src/lib/features/reports/FindingsTable.svelte`, `src/lib/core/layout/Header.svelte` | Callback props |
| Content projection, default + `select="[panel-actions]"` | `src/lib/shared/components/Panel.svelte` | `children` and `actions` snippets |
| Inline `template` / `styles` vs `templateUrl` / `styleUrls` | `src/lib/shared/components/SeverityBadge.svelte`, `src/lib/shared/components/ProgressBar.svelte`, `src/lib/features/dashboard/IncidentTrend.svelte` | Single-file components with scoped `<style>` |
| `:host` styling | `src/lib/shared/components/Panel.svelte` | Wrapper element styling |
| Component getters as computed values | `src/lib/shared/components/DonutChart.svelte`, `src/lib/shared/components/BarChart.svelte`, `src/lib/features/dashboard/IncidentTrend.svelte`, `src/lib/shared/components/StatusBadge.svelte` | `$derived` |
| Lifecycle `OnInit`, `OnDestroy`, `OnChanges` | `src/routes/reports/[[id]]/+page.svelte`, `src/lib/features/reports/FindingsFilter.svelte`, `src/lib/shared/score-color.ts` | `$effect`, action `update()` |
| `@ViewChild` (static) + `ElementRef` | `src/lib/features/reports/FindingsFilter.svelte` | `bind:this` |
| `@HostListener('document:keydown')`, `('document:keydown.escape')` | `src/lib/features/reports/FindingsFilter.svelte`, `src/lib/features/reports/FindingDetail.svelte` | `<svelte:document onkeydown>`; Escape in the drawer (card #32) |
| `@HostBinding` (class, attribute) | `src/lib/features/reports/FindingsTable.svelte` | `sev-row` class, `data-severity` and `title` set on the row |

## 5. Template syntax & built-in directives

| Angular construct | Svelte file(s) | How |
|---|---|---|
| Interpolation `{{ }}` | `src/lib/core/layout/Header.svelte` | `{ }` everywhere |
| Property binding `[prop]`, `[attr.x]`, `[class.x]`, `[style.x.px]`, `[style.width.%]` | `src/lib/shared/components/StatCard.svelte`, `src/lib/shared/components/BarChart.svelte`, `src/lib/shared/components/ProgressBar.svelte`, `src/lib/features/reports/FindingsTable.svelte` | Attributes, `class:`, `style:` |
| Event binding `(click)`, `(change)`, `(keydown.enter)`, `(ngSubmit)` | `src/lib/shared/components/StatCard.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/lib/features/reports/FindingsFilter.svelte` | `onclick`, `onchange`, key check, submit handler |
| `*ngFor` with `index`, `odd`, `trackBy` | `src/lib/shared/components/BarChart.svelte`, `src/lib/features/reports/FindingsTable.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte` | Keyed `{#each}` |
| `*ngIf` / `*ngIf … else` / `*ngIf="obs$ | `src/routes/dashboard/+page.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/lib/features/reports/FindingDetail.svelte` | `{#if}{:else}`; drawer in card #32. The reference row reads "obs$ (pipe) async as x"; its unescaped pipe splits the cell, so this row is split the same way |
| `[ngSwitch]` / `*ngSwitchCase` / `*ngSwitchDefault` | `src/lib/features/dashboard/DomainOverview.svelte`, `src/routes/dashboard/+page.svelte` | `{#if}{:else if}{:else}` |
| `[ngClass]` | `src/lib/shared/components/StatCard.svelte`, `src/lib/shared/components/SeverityBadge.svelte`, `src/lib/core/layout/Toast.svelte` | `class={...}` |
| `<ng-container>`, `<ng-template #ref>` | `src/routes/dashboard/+page.svelte`, `src/lib/features/dashboard/RecentAlerts.svelte`, `src/lib/features/reports/FindingDetail.svelte` | `{#if}` blocks; drawer in card #32 |

## 6. Forms

| Angular construct | Svelte file(s) | How |
|---|---|---|
| Template-driven form: `FormsModule`, `ngForm`, `[(ngModel)]` + `(ngModelChange)` on text, select, checkbox | `src/lib/features/reports/FindingsFilter.svelte` | Value and change handlers |
| Reactive form: `UntypedFormBuilder`, `UntypedFormGroup` (typed forms opted out in v14), `formControlName`, `[ngValue]` | `src/lib/features/reports/FindingDetail.svelte`, `src/lib/features/reports/finding-form.ts` | Card #32: local state and `bind:value` |
| Built-in validators `required`, `minLength`, `maxLength` | `src/lib/features/reports/finding-form.ts` | Card #32: hand-written validation |
| Custom group validator (`statusChangedValidator`) | `src/lib/features/reports/finding-form.ts` | Card #32: hand-written validation |
| `dirty` / `touched` / `markAllAsTouched` / `reset` / `ng-invalid` CSS | `src/lib/features/reports/FindingDetail.svelte`, `src/lib/features/reports/finding-form.ts` | Card #32: flags tracked by hand |
| `[disabled]` bound to form validity | `src/lib/features/reports/FindingDetail.svelte` | Card #32: `disabled={!valid}` |

## 7. Pipes

| Pipe | Svelte file(s) | How |
|---|---|---|
| `relativeTime` | `src/lib/shared/format/relative-time.ts` | Formatter function |
| `truncate` (with args) | `src/lib/shared/format/truncate.ts` | Formatter function |
| `dueStatus` | `src/lib/shared/format/due-status.ts` | Formatter function |
| `date` (with format + timezone `'UTC'`) | `src/lib/shared/format/day-month-year.ts`, `src/lib/shared/format/day-month.ts` | Fixed-format UTC date text |
| `number` (`'1.1-1'`, default grouping) | `src/lib/shared/format/numbers.ts` | Number formatter |
| `percent` (`'1.0-0'`, `'1.1-1'`) | `src/lib/shared/format/numbers.ts` | Percent formatter |
| `lowercase` | `src/lib/shared/components/SeverityBadge.svelte` | `.toLowerCase()` |
| `async` | `src/routes/dashboard/+page.svelte`, `src/routes/reports/[[id]]/+page.svelte`, `src/lib/core/layout/Toast.svelte` | Runes read directly |

## 8. Custom directives

| Directive | Svelte file(s) | How |
|---|---|---|
| `[appSeverityHighlight]` | `src/lib/features/reports/FindingsTable.svelte` | Inline attributes on the row |
| `[appScoreColor]` | `src/lib/shared/score-color.ts` | Svelte action with `update()` |
