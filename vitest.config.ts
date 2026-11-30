import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts", "packages/quiz-engine/tests/**/*.test.ts"],
    passWithNoTests: true,
  },
});
