import { useLayoutEffect, useState, type Ref } from "react";
import { useI18n } from "../../lib/i18n/react";
import { audioUrl } from "@sambungayat/quiz-engine/reciters";
import type { SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import type { Question } from "@sambungayat/quiz-engine/quiz/types";
import type { Settings } from "../../lib/storage/settings";
import { surahDisplayName } from "../../lib/quran/surahDisplayName";
import { answerReaderLink } from "../../lib/surahReaderLink";
import AnswerTranslation from "./AnswerTranslation";
import { answerAyahRef } from "@sambungayat/quiz-engine/quiz/answerRef";
import AnswerAudio from "./AnswerAudio";
import AudioPlayer from "./AudioPlayer";
import AyahText from "./AyahText";
import OptionButton, { type OptionState } from "./OptionButton";

type Props = {
  question: Question;
  headingRef?: Ref<HTMLHeadingElement>;
  index: SurahMeta[];
  settings: Settings;
  /** Chosen option key, or "skip"; undefined while unanswered. */
  answer: string | undefined;
  isLast: boolean;
  onAnswer: (key: string) => void;
  onSkip: () => void;
  onNext: () => void;
  onRead: () => void;
};

export default function QuestionView({
  question: q,
  headingRef,
  index,
  settings,
  answer,
  isLast,
  onAnswer,
  onSkip,
  onNext,
  onRead,
}: Props) {
  const { t, lang } = useI18n();
  const [audioState, setAudioState] = useState<"initial" | "failed" | "retry">("initial");
  const audioFailed = audioState === "failed";

  const revealed = answer !== undefined;
  const correct = answer === q.correctKey;

  // Keyboard: 1-4 choose, Enter continues (the Next button is focused, so Enter works natively).
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      if (e.ctrlKey || e.metaKey || e.altKey || revealed || audioFailed) return;
      const n = Number(e.key);
      const opt = n >= 1 && n <= 4 ? q.options[n - 1] : undefined;
      if (opt) onAnswer(opt.key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, revealed, audioFailed, onAnswer]);

  const nextRef = (el: HTMLButtonElement | null) => el?.focus();
  const surah = q.prompt.ayahRef ? index[q.prompt.ayahRef.s - 1] : undefined;
  const surahName = surah && surahDisplayName(surah, lang);
  const showContext = settings.showContext && q.mode === "sambung" && surahName && q.prompt.ayahRef;

  // Ayah of the correct answer: encoded in the key ("s:a") for ayah options; otherwise the source ayah.
  const answerRef = answerAyahRef(q);
  const answerAudio = audioUrl(settings.reciter, answerRef.s, answerRef.a);
  const readerLink = revealed && answer !== "skip" && answerReaderLink(lang, q, index);

  const stateOf = (key: string): OptionState => {
    if (!revealed) return "idle";
    if (key === q.correctKey) return "correct";
    if (key === answer) return "wrong";
    return "dim";
  };

  return (
    <section
      aria-label={t("quiz.question_label")}
      className="fade-in grid scroll-mt-32 gap-x-10 gap-y-4 lg:grid-cols-2 lg:items-start"
    >
      <h2 ref={headingRef} tabIndex={-1} className="sub lg:col-span-2">{t(`quiz.prompt.${q.mode}`)}</h2>

      <div className="sheet p-4 sm:p-6 lg:sticky lg:top-4">
        {showContext && q.prompt.ayahRef && (
          <p className="num mb-1 text-sm text-muted">
            {t("quiz.context", { surah: surahName ?? "", ayah: q.prompt.ayahRef.a })}
          </p>
        )}
        {audioFailed ? (
          <div className="grid gap-3">
            <p role="status" className="text-muted">
              {t("quiz.audio_failed")}
            </p>
            {answer !== "skip" && (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setAudioState("retry")} className="btn-quiet">
                  {t("quiz.error.retry")}
                </button>
                {!revealed && (
                  <button type="button" onClick={onSkip} className="btn">
                    {t("quiz.skip")}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : q.mode === "tebak-audio" ? (
          <AudioPlayer
            src={audioUrl(settings.reciter, q.source.s, q.source.a)}
            autoplay={settings.autoplay || audioState === "retry"}
            onUnavailable={() => setAudioState("failed")}
          />
        ) : (
          <AyahText
            className="ayah-lead"
            text={q.prompt.text}
            ellipsisStart={q.prompt.ellipsisStart}
            ellipsisEnd={q.prompt.ellipsisEnd}
            hidden={q.prompt.hiddenWords}
          />
        )}
      </div>

      <div>
      {(!audioFailed || revealed) && (
        <div className="flex flex-col gap-2.5" role="group" aria-label={t("quiz.options_label")}>
          {q.options.map((o, i) => (
            <div key={o.key}>
              <OptionButton
                option={o}
                number={i + 1}
                state={stateOf(o.key)}
                disabled={revealed}
                onSelect={onAnswer}
              />
            </div>
          ))}
        </div>
      )}

      <div aria-live="polite" className="mt-4 min-h-7">
        {revealed && answer !== "skip" && (
          <p className={`text-lg font-extrabold ${correct ? "text-good" : "text-bad"}`}>
            {correct ? t("quiz.right") : t("quiz.not_right")}
          </p>
        )}
        {revealed && answer !== "skip" && settings.showTranslation && (
          <p className="mt-1 text-sm text-muted">
            {t("quiz.translation")}: <AnswerTranslation q={q} />
          </p>
        )}
        {revealed && answer !== "skip" && (
          <div className="flex flex-wrap items-center gap-x-3">
            <AnswerAudio src={answerAudio} />
            {readerLink && (
              <a className="lnk mt-2 inline-flex min-h-11 items-center text-sm" href={readerLink} onClick={onRead}>
                {t("quiz.read_in_surah")}
              </a>
            )}
          </div>
        )}
      </div>

      {revealed && (
        <div className="sticky bottom-0 -mx-1 bg-paper px-1 pt-3 pb-[calc(0.75rem+var(--sab))]">
          <button
            ref={nextRef}
            type="button"
            onClick={onNext}
            className="btn btn-lg w-full"
          >
            {isLast ? t("quiz.see_result") : t("quiz.next")}
          </button>
        </div>
      )}
      </div>
    </section>
  );
}
