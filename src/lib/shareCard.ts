import QRCode from "qrcode";
import type { QuizConfig } from "@sambungayat/quiz-engine/quiz/types";
import type { SurahMeta } from "@sambungayat/quiz-engine/quran/types";
import { SITE } from "../config/site";
import type { Dict, Lang } from "./i18n/core";
import { isNative } from "./native/platform";
import { resultCardData } from "./resultCardData";

type CardResult = {
  title: string;
  mode: string;
  score: number;
  total: number;
  date: string;
  extra?: string;
};

const W = 1080;
const H = 1350;
const FONT = '"Sofia Sans Semi Condensed", system-ui, sans-serif';
const FILENAME = "sambungayat-hasil.png";
const PAPER = "#f6f0de";
const CARD = "#fffcf2";
const TEAL = "#0d5750";
const STAMP = "#7a4a1e";
const INK = "#1f2d2a";

async function renderCard(d: CardResult & ReturnType<typeof resultCardData>): Promise<Blob> {
  const logo = new Image();
  logo.src = "/brand/simbol-warna.svg";
  await Promise.all([
    logo.decode(),
    document.fonts
      .load(
        `700 80px ${FONT}`,
        [SITE.name, d.title, d.mode, d.scope, d.date, d.extra, d.callToAction].join(" "),
      )
      .catch(() => []),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");

  const rtl = d.dir === "rtl";
  const start = (offset: number) => (rtl ? W - offset : offset);
  const box = (offset: number, width: number) => start(offset + (rtl ? width : 0));
  const text = (
    value: string,
    y: number,
    weight: number,
    size: number,
    color: string,
    x = W / 2,
    maxWidth = W - 160,
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    const width = ctx.measureText(value).width;
    if (width > maxWidth) ctx.font = `${weight} ${Math.floor((size * maxWidth) / width)}px ${FONT}`;
    ctx.fillText(value, x, y);
  };

  ctx.direction = d.dir;
  ctx.textBaseline = "middle";
  ctx.textAlign = "start";
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0, W, 184);
  ctx.fillStyle = CARD;
  ctx.beginPath();
  ctx.roundRect(box(80, 104), 40, 104, 104, 16);
  ctx.fill();
  ctx.drawImage(logo, box(96, 72), 56, 72, 72);
  text(SITE.name, 94, 700, 72, PAPER, start(216), W - 296);

  ctx.textAlign = "center";
  text(d.title, 252, 700, 60, TEAL);
  ctx.strokeStyle = STAMP;
  for (const [radius, width] of [
    [174, 12],
    [154, 4],
  ] as const) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(W / 2, 485, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.direction = "ltr";
  text(`${d.score}/${d.total}`, 485, 800, 142, STAMP, W / 2, 280);
  ctx.direction = d.dir;

  text(d.mode, 728, 700, 64, TEAL);
  text(d.scope, 806, 600, 50, INK);
  text(d.date, 879, 500, 44, INK);
  if (d.extra) text(d.extra, 941, 600, 39, TEAL);

  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 1004, W, 346);
  const qr = QRCode.create(d.quizUrl).modules;
  const scale = Math.floor(262 / (qr.size + 8));
  const size = (qr.size + 8) * scale;
  const left = box(80 + Math.floor((262 - size) / 2), size);
  const top = 1004 + Math.floor((346 - size) / 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(left, top, size, size);
  ctx.fillStyle = INK;
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (qr.get(row, col))
        ctx.fillRect(left + (col + 4) * scale, top + (row + 4) * scale, scale, scale);
    }
  }
  ctx.textAlign = "start";
  text(d.callToAction, 1147, 700, 56, PAPER, start(382), W - 462);
  text(new URL(SITE.url).hostname, 1214, 600, 42, PAPER, start(382), W - 462);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG encoding failed"))),
      "image/png",
    );
  });
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function shareCard(
  config: QuizConfig,
  index: SurahMeta[],
  lang: Lang,
  dict: Dict,
  result: CardResult,
  text: string,
): Promise<"shared" | "saved" | "canceled"> {
  const blob = await renderCard({ ...result, ...resultCardData(config, index, lang, dict) });
  const native = isNative();
  try {
    if (native) {
      const [{ Filesystem, Directory }, { Share }] = await Promise.all([
        import("@capacitor/filesystem"),
        import("@capacitor/share"),
      ]);
      const { uri } = await Filesystem.writeFile({
        path: FILENAME,
        data: await toBase64(blob),
        directory: Directory.Cache,
      });
      await Share.share({ text, files: [uri] });
      return "shared";
    }
    const files = [new File([blob], FILENAME, { type: "image/png" })];
    if (navigator.share && navigator.canShare?.({ files })) {
      await navigator.share({ files, text });
      return "shared";
    }
  } catch (error) {
    if (
      (error as { name?: string }).name === "AbortError" ||
      /share canceled/i.test(String(error))
    ) {
      return "canceled";
    }
    if (native) throw error;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = FILENAME;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "saved";
}
