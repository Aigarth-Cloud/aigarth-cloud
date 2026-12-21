import { defineConfig } from "vitest/config";

// Vitest config for the ANN service.
//
// - Uses node environment (no DOM)
// - Tests live under src/tests/ and any *.test.ts files in src/
// - Coverage reports to ./coverage to match the root turbo `test`
//   task's `outputs: ["coverage"]` contract
// - hookTimeout: 60s — the routes.test.ts beforeAll imports the entire
//   server (Fastify + all 13 route files). Vitest 5 spawns one worker per
//   test file and transforms each one through Vite 8, which is markedly
//   slower than the Vite 5 pipeline Vitest 2 used. With 15 test files
//   running in parallel, the import can take well over 20s before the
//   hook even starts running, so the old 20s budget expired during
//   collection rather than during the hook itself.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/tests/**/*.test.ts", "src/**/*.test.ts"],
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov", "json-summary"],
      reportsDirectory: "coverage",
      include: ["src/**/*.ts"],
      exclude: [
        "src/tests/**",
        "src/**/*.test.ts",
        // The route file is exercised via fastify integration tests;
        // its branch coverage depends on the DB, which we don't
        // mock here. The unit tests cover the service layer.
        "src/index.ts",
        "src/server.ts",
        "src/db/migrate.ts",
      ],
    },
  },
});
