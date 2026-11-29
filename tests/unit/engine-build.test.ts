import { execFileSync, execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { expect, test } from "vitest";

test("the engine build exposes an ESM entry point and declarations", () => {
  const cwd = new URL("../../", import.meta.url);
  execSync("npm run build -w @sambungayat/quiz-engine", { cwd, stdio: "inherit" });

  expect(existsSync(new URL("packages/quiz-engine/dist/index.d.ts", cwd))).toBe(true);
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "--eval",
      `import assert from "node:assert/strict";
       import { createLoader, generateQuiz } from "@sambungayat/quiz-engine";
       assert.equal(typeof createLoader, "function");
       assert.equal(typeof generateQuiz, "function");`,
    ],
    { cwd },
  );
}, 30_000);
