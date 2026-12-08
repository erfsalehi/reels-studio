#!/usr/bin/env node
/**
 * The on-screen text, sounds and transitions of a یه لحظه فکر کن riddle, laid out the same way every time.
 *
 *   node channels/moamma/edit.mjs <slug> --words   list every beat's words with their numbers, for episode.json
 *   node channels/moamma/edit.mjs <slug>           write reels/<slug>/edit.json; copy the series' sounds and theme in
 *
 * Reads reels/<slug>/episode.json, timing.json and audio/captions.json. The countdown, the title pill, the doubt and the
 * call to comment are the same in every riddle and live here; a riddle's own lines are in episode.json "texts" and
 * "sounds". A time there is { beat, word } (the frame that word is spoken) or { beat, frame }, plus an optional "shift"
 * in frames; "until" is a time too (default: the end of the beat). Run it again after every new voice take.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
if (!slug || slug.startsWith("-")) {
  console.error("usage: node channels/moamma/edit.mjs <slug> [--words]");
  process.exit(2);
}
const reel = join(here, "..", "..", "reels", slug);
const json = (f) => JSON.parse(readFileSync(join(reel, f), "utf-8"));
const timing = json("timing.json");
const words = json("audio/captions.json");
if (process.argv.includes("--words")) {
  for (const b of timing.beats) if (b.words) console.log(`${b.id}: ${words.slice(...b.words).map((w, k) => `${k} ${w.text}`).join(" | ")}`);
  process.exit(0);
}

const ep = json("episode.json");
const beat = (id) => {
  const b = timing.beats.find((x) => x.id === id);
  if (!b) throw new Error(`reel.yaml has no beat "${id}"`);
  return b;
};
const from = (id) => beat(id).start_frame;
const until = (id) => beat(id).start_frame + beat(id).frames;
const at = (id, k) => {
  const [a, z] = beat(id).words;
  if (!Number.isInteger(k) || k < 0 || a + k >= z) throw new Error(`beat "${id}" has words 0-${z - a - 1}, not ${k}`);
  return Math.round(words[a + k].start * 30);
};
const when = (t, id) => (t.word !== undefined ? at(t.beat ?? id, t.word) : from(t.beat ?? id) + (t.frame ?? 0)) + (t.shift ?? 0);

// ---------------------------------------------------------------- style
const YELLOW = "#FFD23F";
const LOOK = {
  big: { color: YELLOW, animate: "slam" }, // the number or word that matters
  line: { animate: "pop" },
  still: { animate: "none" },
};
const overlays = [];
const text = (t, a, z, y, fontSize, o = {}) => overlays.push({ type: "text", text: t, from: a, frames: z - a, y, fontSize, font: "Vazirmatn", direction: "rtl", ...LOOK.line, ...o });
const sfx = [];
const sound = (name, f, volume) => sfx.push({ src: `audio/sfx/${name}.wav`, at: Math.max(0, f), volume });

// ---------------------------------------------------------------- the riddle's own lines
for (const t of ep.texts) {
  const a = when(t, t.beat);
  const z = t.until ? when(t.until, t.beat) : until(t.beat);
  text(t.text, a, z, t.y, t.size, { ...LOOK[t.look ?? "line"], ...(t.color ? { color: t.color } : {}), ...(t.x ? { x: t.x, width: t.width } : {}) });
}
for (const s of ep.sounds) sound(s.name, when(s, s.beat), s.volume ?? 0.5);

// ---------------------------------------------------------------- five seconds to think: the last 150 frames of the question
{
  const end = until("question");
  const start = end - 150;
  ep.givens.forEach((g, i) => text(g, at("question", ep.thinkWord) - 4, end, 290 + i * 78, 62, LOOK.still));
  ["۵", "۴", "۳", "۲", "۱"].forEach((d, i) => {
    text(d, start + i * 30, start + (i + 1) * 30, 655, 160, { animate: "slam", color: i < 3 ? "#FFFFFF" : "#FF8A7A" });
    sound("tick", start + i * 30, 0.6 + i * 0.08);
  });
}

// ---------------------------------------------------------------- the tempting answer, the doubt, the call
{
  const d = ep.doubt;
  const sure = at("doubt", d.sureWord) - 3;
  const call = at("doubt", d.callWord) - 3;
  text(d.wrong, at("doubt", d.wrongWord), sure, 330, 130, { animate: "slam" });
  text("مطمئنی؟", sure + 9, call, 330, 150, LOOK.big);
  text("جوابت رو کامنت کن", call + 4, until("doubt"), 320, 100, LOOK.big);
  text("جواب درست: قسمت بعد", at("doubt", d.nextWord), until("doubt"), 440, 64);
  sound("ding", at("doubt", d.wrongWord) - 2, 0.7);
  sound("burnout", sure, 0.8);
  sound("pop", call + 4, 0.6);
}

/** How each beat comes in. None = a hard cut. */
const ENTER = { setup: { type: "whip", frames: 6 }, rule: { type: "slide-up", frames: 7 }, question: { type: "whip", frames: 6 } };
for (const id of Object.keys(ENTER)) if (timing.beats.some((b) => b.id === id)) sound("whoosh", from(id) - 6, 0.35);

// ---------------------------------------------------------------- the series' sounds
mkdirSync(join(reel, "audio", "sfx"), { recursive: true });
for (const f of readdirSync(join(here, "audio", "sfx"))) copyFileSync(join(here, "audio", "sfx", f), join(reel, "audio", "sfx", f));
if (!existsSync(join(reel, "audio", "theme.mp3"))) copyFileSync(join(here, "audio", "theme.mp3"), join(reel, "audio", "theme.mp3"));

const edit = {
  shots: timing.beats.map((b, i) => ({ type: "frames", src: `renders/shot_${String(i + 1).padStart(2, "0")}`, beat: b.id, ...(ENTER[b.id] ? { transition: ENTER[b.id] } : {}) })),
  overlays,
  sfx,
  vo: "audio/vo.wav",
  voVolume: 1,
  music: "audio/theme.mp3",
  musicVolume: 0.26,
  musicDuck: 0.5,
  captions: "audio/captions.json",
  caption: { style: "kinetic", font: "Vazirmatn", emphasisColor: YELLOW, wordsPerGroup: 3, y: 1345, fontSize: 88 },
};
writeFileSync(join(reel, "edit.json"), `${JSON.stringify(edit, null, 2)}\n`);
console.log(`reels/${slug}/edit.json: ${overlays.length} overlays, ${sfx.length} sounds`);
