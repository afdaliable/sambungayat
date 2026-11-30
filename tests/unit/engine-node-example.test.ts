import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

it("prints five questions reproducibly when run with Node", () => {
  const run = () =>
    execFileSync(process.execPath, ["packages/quiz-engine/examples/node.mjs"], {
      encoding: "utf8",
    });

  const output = run();
  expect(JSON.parse(output)).toHaveLength(5);
  expect(run()).toBe(output);
});
