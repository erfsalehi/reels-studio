// Local assembly, no cloud call: episode 35's narration with three new lines, and «توی کابین» cut out.
// take-*.wav are the raw recordings; hook/garden/finish.wav are the same takes at a slightly faster tempo:
//   ffmpeg -i take-hook.wav -af atempo=1.1 …   garden 1.03   finish 1.08
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { estimateWordTimings } from "../../src/lib/gemini.ts";
import { parse } from "yaml";
import { readWav, setPauses, spliceBeats, writeWav } from "../../src/lib/splice.ts";

const dir = fileURLToPath(new URL(".", import.meta.url));
const donor = dir + "../chetoori-35/audio/";
const spec = parse(readFileSync(dir + "reel.yaml", "utf8"));
const beat = (id) => spec.beats.find((b) => b.id === id);
if (createHash("sha256").update(readFileSync(donor + "vo.wav")).digest("hex") !== "4cc3ed2c5acc2995c42e9feae66cc782e1256ab0d37f3c3b682146fc95f3b86f") throw Error("Episode 35's narration changed.");

const { samples, rate } = readWav(donor + "vo.wav");
const at = (s) => Math.round(s * rate);
let words = JSON.parse(readFileSync(donor + "vo_words.json", "utf8"));

// 1. «می‌ذاری [توی کابین.] آب که…»
const [from, to] = [41.58, 42.1];
const gone = (at(to) - at(from)) / rate;
const kept = new Int16Array(samples.length - (at(to) - at(from)));
kept.set(samples.subarray(0, at(from)));
kept.set(samples.subarray(at(to)), at(from));
const fade = at(0.016);
for (let i = 0; i < fade; i++) {
  kept[at(from) - 1 - i] = Math.round((kept[at(from) - 1 - i] * i) / fade);
  kept[at(from) + i] = Math.round((kept[at(from) + i] * i) / fade);
}
const i = words.findIndex((w) => w.text === "کابین.");
if (words[i - 1].text !== "توی") throw Error("Unexpected words around the cut.");
words = [
  ...words.slice(0, i - 2),
  { ...words[i - 2], text: "می‌ذاری." }, // now ends the sentence
  ...words.slice(i + 1).map((w) => ({ ...w, start: w.start - gone, end: w.end - gone })),
];

// 2. New lines. One [start, end] in seconds per caption group, measured on the audio.
const groups = {
  hook: [[0.03, 1.34], [1.58, 2.11], [2.19, 3.02], [3.33, 3.79], [3.8, 4.56], [4.85, 5.54], [5.97, 6.72]],
  garden: [[0.01, 1.01], [1.02, 1.64], [1.74, 2.58], [2.59, 3.17], [3.7, 4.49]],
  finish: [[0, 1.17], [1.18, 2.12], [2.52, 3.92], [4.32, 5.24], [5.3, 6.03], [6.04, 6.78], [7.06, 8.02]],
};
const pauses = { hook: [[9, 0.3]], garden: [], finish: [[4, 0.32], [6, 0.3]] };
function retake(id, position) {
  const take = readWav(dir + "audio/" + id + ".wav");
  if (take.rate !== rate) throw Error("Sample rates differ.");
  const tokens = beat(id).vo.split(/\s+/),
    ends = beat(id).caption_ends;
  if (ends.length !== groups[id].length) throw Error("Caption groups changed in " + id);
  const timed = [];
  ends.forEach((n, k) => {
    const [a, b] = groups[id][k],
      group = tokens.slice(ends[k - 1] ?? 0, n);
    const est = estimateWordTimings(group.join(" ").replace(/[.!?…,،؛:؟]/gu, ""), take.samples.subarray(at(a), at(b)), rate);
    if (est.length !== group.length) throw Error("Check text in " + id);
    est.forEach((w, j) =>
      timed.push({ text: group[j], start: j ? a + w.start : a, end: j === group.length - 1 ? b : Math.min(b, a + w.end) }),
    );
  });
  const set = setPauses({ samples: take.samples, words: timed }, pauses[id].map(([after, seconds]) => ({ after, seconds })), rate);
  return { ...set, first: position, last: position };
}
const counts = [25, 23, 23, 23, 21, 19, 22, 21]; // words per beat in the old take, after the cut
let done = spliceBeats({ samples: kept, words }, counts, [retake("hook", 0), retake("garden", 6), retake("finish", 7)], rate);

// 3. The narrator stays quiet after «پوستِ هندونه‌ها!» while the empty tank rides back up.
const total = spec.beats.map((b) => b.vo.split(/\s+/).length);
const last = total.slice(0, 7).reduce((a, b) => a + b, 0) - 1;
done = setPauses(done, [{ after: last, seconds: beat("garden").hold_s + 0.2 }], rate);
const script = spec.beats.flatMap((b) => b.vo.split(/\s+/));
const off = script.findIndex((t, k) => t !== done.words[k]?.text);
if (off >= 0 || script.length !== done.words.length) throw Error("Audio and script differ at word " + off + ": " + script[off] + " / " + done.words[off]?.text);
const round = (n) => Math.round(n * 1000) / 1000;
writeWav(dir + "audio/vo.wav", done.samples, rate);
writeFileSync(dir + "audio/vo_words.json", JSON.stringify(done.words.map((w) => ({ text: w.text, start: round(w.start), end: round(w.end) })), null, 1) + "\n");
console.log("seconds", round(done.samples.length / rate));
let n = 0;
for (const [k, b] of spec.beats.entries()) {
  console.log(b.id, round(done.words[n].start), round(done.words[n + total[k] - 1].end));
  n += total[k];
}
