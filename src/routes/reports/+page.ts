import type { PageLoad } from './$types';

// Angular: data: { title: 'Security Reports' } on the lazy reports route.
export const load: PageLoad = () => ({ title: 'Security Reports' });
