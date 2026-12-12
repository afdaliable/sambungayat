import { tokenize } from "@sambungayat/quiz-engine/quran/tokenize";

export function splitFirstWord(text: string): [first: string, rest: string] {
  const [first] = tokenize(text);
  if (!first) return [text, ""];

  let end = first.length;
  if (!text.startsWith(first)) {
    end = 0;
    for (const char of first.replaceAll(" ", "")) {
      end = text.indexOf(char, end) + char.length;
    }
  }
  return [text.slice(0, end), text.slice(end)];
}
