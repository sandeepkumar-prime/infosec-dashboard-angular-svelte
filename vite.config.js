import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';

// Tests that mount components in a DOM (jsdom) and need Svelte's client build.
const DOM_TESTS = ['src/**/*.svelte.spec.ts', 'tests/**/*.dom.test.js'];

export default defineConfig({
  plugins: [sveltekit()],
  test: {
    testTimeout: 60000,
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['src/**/*.{test,spec}.{js,ts}', 'tests/**/*.{test,spec}.{js,ts}'],
          exclude: DOM_TESTS,
          environment: 'node',
        },
      },
      {
        extends: true,
        resolve: { conditions: ['browser'] },
        test: {
          name: 'dom',
          include: DOM_TESTS,
          environment: 'jsdom',
        },
      },
    ],
  },
});
