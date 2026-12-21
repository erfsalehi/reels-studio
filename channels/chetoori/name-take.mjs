import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tsImport } from "tsx/esm/api";
import { execFileSync } from "node:child_process";
const { readWav, writeWav } = await tsImport("../../src/lib/splice.ts", import.meta.url);

// Re-use the same narrator's isolated exclamation from the train story. The
// recognizer reports this spelling in both, but the original #05 take drops ق.
// A new take with different timings automatically keeps its own audio.
export function nameTake(dir, n) {
  const raw = "audio/vo.wav";
  if (n !== "05") return raw;
  const source = join(dir, "../chetoori-26");
  const load = (base) => JSON.parse(readFileSync(join(base, "audio/vo_words.json"))).find((w) => w.text === "نُقل!");
  if (!existsSync(join(source, raw)) || load(dir)?.start !== 10.28 || load(source)?.start !== 74.68) return raw;
  const { samples, rate } = readWav(join(dir, raw));
  const data = execFileSync("ffmpeg", [
    "-v",
    "error",
    "-ss",
    "74.53",
    "-t",
    "0.63",
    "-i",
    join(source, raw),
    "-af",
    "atempo=1.145,volume=-3.6dB",
    "-f",
    "s16le",
    "pipe:1",
  ]);
  const sound = new Int16Array(data.buffer, data.byteOffset, data.length / 2);
  const start = Math.round(10.115 * rate),
    length = Math.round(0.75 * rate);
  for (let i = 0; i < length; i++) {
    const k = i - Math.round(0.09 * rate);
    const v = Math.max(0, Math.min(1, i / 1100, (length - 1 - i) / 560));
    samples[start + i] = Math.round(samples[start + i] * (1 - v) + (sound[k] ?? 0) * v);
  }
  writeWav(join(dir, "audio/voice-mix.wav"), samples, rate);
  const log = join(dir, "assets.md");
  if (!readFileSync(log, "utf8").includes("voice-mix.wav"))
    appendFileSync(
      log,
      "| audio/voice-mix.wav | narrator from chetoori-05 and one word from chetoori-26 | generated | corrected name, original timing kept |\n",
    );
  return "audio/voice-mix.wav";
}
