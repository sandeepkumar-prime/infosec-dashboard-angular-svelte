import type { PageLoad } from './$types';

// Angular: data: { title: 'Security Reports' } on the lazy reports route. The optional `id` (card #32) is
// Angular's child route `:id`, the finding detail drawer; `/reports` and `/reports/<id>` are one page, so the
// table, its filter and its sort are not remounted when the drawer opens or closes.
export const load: PageLoad = () => ({ title: 'Security Reports' });
