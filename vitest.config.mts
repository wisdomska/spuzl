import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, ".") } },
  test: {
    environment: "node",
    setupFiles: ["./tests/unit/next-cache-setup.ts"],
    include: ["games/**/*.test.ts", "lib/**/*.test.ts", "tests/unit/**/*.test.{ts,tsx}"],
    // Puzzle generators with uniqueness proofs (Market Run, Killer Sums, Trotro Jam) run slower under coverage in CI.
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: [
        "games/**/logic.ts",
        "games/**/generator.ts",
        "games/**/solver.ts",
        "lib/rewards/**",
        "lib/rating/**",
        "lib/streaks/**",
        "lib/leagues/**",
      ],
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 80 },
    },
  },
});
