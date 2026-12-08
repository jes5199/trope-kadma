import { defineConfig } from 'vitest/config';
// The box is shared and full (maintainer msg 50584, 2026-12-04: a 3.3 GB vitest worker helped push it out of swap and the
// low-memory guard killed another project's job). One forked worker, each test file in a fresh process, heap capped at
// 1536 MB: a file that needs more fails loudly here instead of starving the box.
export default defineConfig({
  test: {
    globals: true, environment: 'node', include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts', 'tests/loop-watch.ts'],
    pool: 'forks',
    poolOptions: { forks: { maxForks: 1, minForks: 1, isolate: true, execArgv: ['--max-old-space-size=1536'] } },
  },
});
