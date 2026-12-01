import type { PageLoad } from './$types';

// Angular: data: { title: 'Security Dashboard' } on the lazy dashboard route.
export const load: PageLoad = () => ({ title: 'Security Dashboard' });
