import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// '/' and every path no other route matches go to the Dashboard, as Angular's '' and '**' redirects.
// More specific routes (/dashboard, /reports, a later /reports/[id]) always win over this catch-all.
export const load: PageLoad = () => {
  redirect(307, '/dashboard');
};
