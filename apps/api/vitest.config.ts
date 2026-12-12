import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    fileParallelism: false,
    isolate: false,
    pool: 'threads',
    maxWorkers: 1,
    setupFiles: ['./src/test/database-lifecycle.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
});

