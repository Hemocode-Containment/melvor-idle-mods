import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    include: ["packages/**/*.test.ts"],
    // Every unit test and hook must finish in under 1 minute; Vitest fails any test that times out.
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
