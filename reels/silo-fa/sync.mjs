import { readFileSync as read, writeFileSync as write } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { tsImport } from "tsx/esm/api";
const { readWav, writeWav } = await tsImport("../../src/lib/splice.ts", import.meta.url);
const { computeTiming } = await tsImport("../../src/lib/timing.ts", import.meta.url);
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const spec = parse(read("reel.yaml", "utf8")),
  original = JSON.parse(read("renders/take/words.json", "utf8"));
const { samples, rate } = readWav("renders/take/voice.wav");
const { timing, captions } = computeTiming(spec, original);
const count = 2127,
  duration = count / 30;
const result = new Int16Array(Math.round(duration * rate)),
  adjusted = [];
const idx = (t) => Math.round(t * rate);
const sec = (t) => Math.round(t * 1000) / 1000;
const lastWord = duration - spec.beats.at(-1).hold_s;
const cuts = timing.beats.map((b, i) => {
  if (i === 0) return 0;
  // Quietest 8 ms near the boundary. Keep consonants, especially Persian sibilants.
  const cut = idx(b.start_s),
    search = Math.min(0.09, 0.024 + Math.max(0, captions[b.words[0]].start - captions[b.words[0] - 1].end) / 3);
  let min = Infinity,
    at = cut;
  for (let j = cut - idx(search); j <= cut + idx(search); j += 24) {
    let energy = 0;
    for (let k = j - 192; k < j + 192; k++) energy += samples[k] ** 2;
    energy *= 1 + Math.abs(j - cut) / 600;
    if (energy < min) {
      min = energy;
      at = j;
    }
  }
  return at;
});
cuts.push(samples.length);
for (const [i, b] of timing.beats.entries()) {
  const [l, r] = b.words,
    from = cuts[i],
    to = cuts[i + 1];
  const length = (to - from) / rate,
    endWord = captions[r - 1].end;
  const isLast = i === timing.beats.length - 1;
  const start = spec.beats[i].source_s,
    end = spec.beats[i + 1]?.source_s ?? duration;
  const speed = isLast ? (endWord - from / rate) / (lastWord - start) : Math.max(0.865, length / (end - start - 0.028));
  const input = Buffer.from(samples.buffer, from * 2, (to - from) * 2);
  const buf = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-f",
      "s16le",
      "-ar",
      String(rate),
      "-ac",
      "1",
      "-i",
      "pipe:0",
      "-af",
      "apad=pad_dur=0.16,atempo=" + speed,
      "-f",
      "s16le",
      "pipe:1",
    ],
    { input, maxBuffer: 1600000 },
  );
  const take = new Int16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
  const n = Math.min(take.length, idx(end - start), idx(length / speed + 0.018));
  const offset = isLast ? 0 : Math.min(0.165, Math.max(0, (end - start - n / rate) * 0.31));
  const at = idx(start + offset);
  for (let j = 0; j < n; j++)
    result[at + j] = Math.round(take[j] * Math.min(1, j / (0.004 * rate), (n - 1 - j) / (0.005 * rate)));
  const time = (t) => sec(start + offset + (t - from / rate) / speed);
  for (const w of captions.slice(l, r)) adjusted.push({ text: w.text, start: time(w.start), end: time(w.end) });
  console.log(b.id, sec(speed), adjusted[l].start, adjusted[r - 1].end);
}
const pass = computeTiming(spec, adjusted);
if (pass.timing.total_frames !== count) throw Error("Unexpected duration");
writeWav("audio/vo.wav", result, rate);
write("audio/vo_words.json", JSON.stringify(adjusted, null, 1) + "\n");
execFileSync(process.execPath, ["../../reel.mjs", "timing", "silo-fa"], { stdio: "inherit" });
