// Local assembly, no cloud call: episode 39's narration without the "epic" beat, then the new last line.
// Also writes the phrase starts for align.mjs, bound to this exact audio.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readWav, setPauses, spliceBeats, writeWav } from "../../src/lib/splice.ts";

const dir = fileURLToPath(new URL(".", import.meta.url));
const donor = dir + "../chetoori-39/audio/";
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const from39 = read(dir + "../../channels/chetoori/episodes/39-chelle/anchors.json");
if (sha(donor + "vo.wav") !== from39.sha256) throw Error("Episode 39's narration changed.");

// 1. Take out "epic", cutting in the middle of the pauses around it.
const { samples, rate } = readWav(donor + "vo.wav");
const all = read(donor + "vo_words.json");
const counts39 = { hook: 10, table: 18, count: 16, big: 17, sadeh: 15, epic: 22, little: 15, nights: 17, finish: 9 };
const before = 10 + 18 + 16 + 17 + 15,
  after = before + counts39.epic;
const mid = (a, b) => (a.end + b.start) / 2;
const out = Math.round(mid(all[before - 1], all[before]) * rate),
  back = Math.round(mid(all[after - 1], all[after]) * rate);
const gone = (back - out) / rate;
const kept = new Int16Array(samples.length - (back - out));
kept.set(samples.subarray(0, out));
kept.set(samples.subarray(back), out);
const fade = Math.round(0.008 * rate);
for (let i = 0; i < fade; i++) {
  kept[out - 1 - i] = Math.round((kept[out - 1 - i] * i) / fade);
  kept[out + i] = Math.round((kept[out + i] * i) / fade);
}
const words = [...all.slice(0, before), ...all.slice(after).map((w) => ({ ...w, start: w.start - gone, end: w.end - gone }))];

// 2. The new last line. Speech edges measured on audio/finish-take.wav.
const take = readWav(dir + "audio/finish-take.wav");
if (take.rate !== rate) throw Error("Sample rates differ.");
const line = setPauses(
  { samples: take.samples, words: [{ text: "یه دونه کمه!", start: 9.07, end: 9.97 }, { text: "سام، تو خوردیش؟", start: 10.72, end: 11.63 }] },
  [{ after: 0, seconds: 0.5 }],
  rate,
);
const counts = Object.entries(counts39).filter(([id]) => id !== "epic").map(([, n]) => n);
const done = spliceBeats({ samples: kept, words }, counts, [{ ...line, first: 7, last: 7 }], rate);
writeWav(dir + "audio/vo.wav", done.samples, rate);

// 3. Phrase starts, shifted with the audio.
const phrases = {};
for (const [id, edges] of Object.entries(from39.phrases)) {
  if (id === "epic") continue;
  phrases[id] = edges.map((t) => +(["little", "nights"].includes(id) ? t - gone : t).toFixed(3));
}
const [a, b] = done.words.slice(-2);
phrases.finish = [a.start, b.start, b.end];
writeFileSync(
  dir + "../../channels/chetoori/episodes/50-chelle/anchors.json",
  JSON.stringify({ sha256: sha(dir + "audio/vo.wav"), phrases }, null, 2) + "\n",
);
console.log({ gone, seconds: done.samples.length / rate, finish: phrases.finish, nightsEnd: phrases.nights.at(-1) });
