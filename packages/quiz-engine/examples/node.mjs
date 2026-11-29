import { log } from "node:console";
import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import { register } from "tsx/esm/api";

register();
const { createLoader, generateQuiz } = await import("@sambungayat/quiz-engine/index");

const dataRoot = new URL("../../../public/data/v1/", import.meta.url);
const loader = createLoader(async (path) =>
  JSON.parse(await readFile(new URL(path, dataRoot), "utf8")),
);
const config = {
  mode: "sambung",
  scope: { kind: "juz", juz: [30] },
  count: 5,
  difficulty: "mudah",
  seed: "kelas-5a",
};

const { questions } = generateQuiz(config, await loader.load(config.scope));
log(JSON.stringify(questions, null, 2));
