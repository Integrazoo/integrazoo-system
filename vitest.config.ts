import { defineConfig } from 'vitest/config';
import path from 'node:path';

// Integration tests run the real Next.js route handlers against an in-memory
// Postgres (PGlite) loaded with the real schema. `@/db` and `@/lib/auth` are
// mocked in tests/setup.ts so each test can act as a chosen user.
export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
    include: ['tests/**/*.test.ts'],
    // Each test file gets its own module registry (isolate) → its own PGlite
    // instance, so files don't share DB state.
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
