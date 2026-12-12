import { audioUrl, RECITERS } from "@sambungayat/quiz-engine/reciters";

let failed = 0;
for (const { id } of RECITERS) {
  const url = audioUrl(id, 1, 1);
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(20_000) });
    const type = res.headers.get("content-type");
    const ok = res.ok && (type?.includes("audio") ?? false);
    console.log(
      `${ok ? "OK  " : "FAIL"} ${id} (${res.status}, ${type}, ${res.headers.get("content-length")} bytes)`,
    );
    if (!ok) failed++;
  } catch (err) {
    console.log(`FAIL ${id} (${String(err)})`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
