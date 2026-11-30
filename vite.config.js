import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  test: {
    include: ['src/**/*.test.{js,ts}', 'tests/**/*.test.{js,ts}'],
    environment: 'node',
    testTimeout: 60000,
  },
});
