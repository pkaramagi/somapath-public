import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    maxWorkers: 2, // Bound parallel catalogue/PDF work on shared developer machines.
    testTimeout: 30_000,
    include: ['src/**/*.test.ts'],
  },
});
