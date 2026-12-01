import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
export default {
  kit: {
    // A static single-page app: one HTML shell (build/index.html) boots the client router for every path.
    adapter: adapter({ fallback: 'index.html' }),
  },
};
