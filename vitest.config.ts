import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["packages/**/*.test.ts"],
    exclude: [...configDefaults.exclude, "**/*.integration.test.ts"],
    // Every unit test and hook must finish in under 1 minute; Vitest fails any test that times out.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
