// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Quiz } from "@sambungayat/quiz-engine/quiz/types";
import ResultView from "../../src/components/quiz/ResultView";
import { getDict, t, type Lang } from "../../src/lib/i18n";
import { LANG_CODES, localePath } from "../../src/lib/i18n/core";
import { I18nProvider } from "../../src/lib/i18n/react";
import { DEFAULT_SETTINGS } from "../../src/lib/storage/settings";

const shareText = vi.hoisted(() => vi.fn());
const shareCard = vi.hoisted(() => vi.fn());
vi.mock("../../src/lib/share", () => ({ shareText }));
vi.mock("../../src/lib/shareCard", () => ({ shareCard }));

const DATE = "2026-11-01";
const quiz: Quiz = {
  config: {
    mode: "sambung",
    scope: { kind: "juz", juz: [30] },
    count: 10,
    difficulty: "mudah",
    seed: `${DATE}-harian-v1`,
  },
  questions: [],
  reduced: false,
};
const noop = () => {};

let root: Root;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  shareText.mockResolvedValue("shared");
  shareCard.mockResolvedValue("shared");
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

/** Renders a finished daily challenge, then collects the text sent by every share control. */
async function dailyShareTexts(lang: Lang) {
  const dict = getDict(lang, ["quiz", "lib", "common"]);
  const result = createElement(ResultView, {
    quiz,
    answers: {},
    index: [],
    juz: [],
    settings: DEFAULT_SETTINGS,
    onRead: noop,
    onRepeat: noop,
    onNew: noop,
    onRetryWrong: noop,
    onSetup: noop,
    daily: { date: DATE, official: undefined, countdown: null },
  });
  await act(async () => root.render(createElement(I18nProvider, { lang, dict, children: result })));

  const click = async (key: string) => {
    const button = [...container.querySelectorAll("button")].find(
      (b) => b.textContent === t(dict, key),
    );
    await act(async () => button!.click());
  };
  await click("quiz.share");
  await click("quiz.share.image");
  await vi.waitFor(() => expect(shareCard).toHaveBeenCalledOnce());

  const telegram = container.querySelector<HTMLAnchorElement>('a[href^="https://t.me/"]')!;
  return {
    share: shareText.mock.calls[0]![0] as string,
    image: shareCard.mock.calls[0]![5] as string,
    social: new URL(telegram.href).searchParams.get("text"),
  };
}

describe("daily challenge share text", () => {
  it.each(LANG_CODES)("uses the page language and its own link (%s)", async (lang) => {
    const expected = t(getDict(lang, ["lib"]), "lib.daily.share", {
      date: DATE,
      score: 0,
      total: 0,
      check: "\u2705",
      dash: "\u2014",
    });
    expect(expected.endsWith(` sambungayat.com${localePath(lang, "/harian")}`)).toBe(true);
    expect(await dailyShareTexts(lang)).toEqual({
      share: expected,
      image: expected,
      social: expected,
    });
  });
});
