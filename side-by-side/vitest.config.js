// Card #34's acceptance tests. Run only by the side-by-side job (`npx vitest run --config side-by-side/vitest.config.js`)
// after `npm run side-by-side`: they read its report. The main config (vite.config.js) does not include them.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['side-by-side/tests/**/*.test.js'],
    environment: 'node',
    testTimeout: 120000,
  },
});
