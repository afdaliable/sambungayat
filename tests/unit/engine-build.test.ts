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

  const pack = execSync("npm pack --dry-run --json --workspace @sambungayat/quiz-engine", { cwd });
  const [archive] = JSON.parse(pack.toString()) as { files: { path: string }[] }[];
  expect(archive?.files.map(({ path }) => path).sort()).toEqual([
    "LICENSE",
    "README.md",
    "dist/index.d.ts",
    "dist/index.js",
    "package.json",
  ]);
}, 30_000);
