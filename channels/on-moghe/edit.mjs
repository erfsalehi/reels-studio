#!/usr/bin/env node
/**
 * The on-screen text, sound effects and transitions of an اون موقع چند بود؟ episode, laid out the same way every time.
 *
 *   node channels/on-moghe/edit.mjs <slug> --words   list every beat's words with their numbers, for episode.json
 *   node channels/on-moghe/edit.mjs <slug>           write reels/<slug>/edit.json; copy the series' sounds and theme in
 *
 * Reads reels/<slug>/episode.json (the episode's text; "word" numbers count from 0 inside the beat), timing.json and
 * audio/captions.json. Every position, size and colour of the series is here and nowhere else: change the look here and
 * re-run, never by hand in edit.json. Run it again after every new voice take.
 */
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
if (!slug || slug.startsWith("-")) {
  console.error("usage: node channels/on-moghe/edit.mjs <slug> [--words]");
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
/** First frame of a beat, and of the beat after it. */
const from = (id) => beat(id).start_frame;
const until = (id) => beat(id).start_frame + beat(id).frames;
/** Frame on which the k-th word of a beat is spoken. */
const at = (id, k) => {
  const [a, z] = beat(id).words;
  if (!Number.isInteger(k) || k < 0 || a + k >= z) throw new Error(`episode.json: beat "${id}" has words 0-${z - a - 1}, not ${k}`);
  return Math.round(words[a + k].start * 30);
};

// ---------------------------------------------------------------- style
const YELLOW = "#FFD23F";
const OPTION = { A: "#7FD8FF", B: YELLOW, C: "#FFB0A0" };
/** "B · ۱۰ میلیون": the right-to-left mark keeps the letter first when Persian digits follow it. */
const option = (letter, text) => `${letter}\u200F · ${text}`;
const overlays = [];
/** One line of text, centred on y. Plain lines pop in; numbers and years slam in, in yellow. */
const text = (t, a, z, y, fontSize, o = {}) => overlays.push({ type: "text", text: t, from: a, frames: z - a, y, fontSize, font: "Vazirmatn", direction: "rtl", animate: "pop", ...o });
const SLAM = { color: YELLOW, animate: "slam" };
const STILL = { animate: "none" };
const sfx = [];
const sound = (name, f, volume) => sfx.push({ src: `audio/sfx/${name}.wav`, at: Math.max(0, f), volume });

// ---------------------------------------------------------------- recap (from episode 2): last episode's answer
if (ep.recap) {
  const r = ep.recap;
  text("جواب قسمت قبل", from("recap") + 2, until("recap"), 300, 56, STILL);
  text(r.question, from("recap") + 2, until("recap"), 410, 88);
  text(option(r.option, r.answer), at("recap", r.word), until("recap"), 560, 112, SLAM);
  // a real comment's wrong guess stands there until the answer takes its place
  if (r.guess) text(`${option(r.guess.option, r.guess.text)}؟`, at("recap", r.guess.word), at("recap", r.word), 560, 96, { color: OPTION[r.guess.option] });
  if (r.guess) sound("pop", at("recap", r.guess.word), 0.5);
  if (r.off !== undefined) sound("whoosh", at("recap", r.off) - 2, 0.5);
  if (r.votes) text(r.votes, at("recap", r.word) + 10, until("recap"), 690, 56);
  sound("ding", at("recap", r.word), 0.7);
}

// ---------------------------------------------------------------- hook
{
  const h = ep.hook;
  const start = from("hook");
  const cut = at("hook", h.cut) - 4;
  text(h.shout, start + 6, cut, 400, 130, SLAM);
  text(h.card, cut, until("hook"), 320, 56);
  text(h.price, at("hook", h.priceWord), until("hook"), 500, 112, SLAM);
  sound("boom", start + 6, 0.8);
  sound("sting", at("hook", h.priceWord), 0.5);
}

// ---------------------------------------------------------------- rewind
{
  const r = ep.rewind;
  text(r.when, at("rewind", r.whenWord), until("rewind"), 380, 150, SLAM);
  text("اون موقع چند بود؟", at("rewind", r.askWord), until("rewind"), 540, 96);
  sound("rewind", from("rewind"), 0.5);
  sound("ding", at("rewind", r.thingWord) - 3, 0.45);
}

// ---------------------------------------------------------------- options and count
{
  const o = ep.options;
  const count = o.count.map((k) => at("options", k));
  const cut = count[0] - 4;
  text(`اون موقع چند بود؟ · قسمت ${ep.episode}`, from("options"), cut, 300, 56, STILL);
  o.items.forEach((t, i) => text(option("ABC"[i], t), at("options", o.words[i]), cut, 440 + i * 150, 96, { color: OPTION["ABC"[i]] }));
  text(o.reminder, cut, until("options"), 300, 64, STILL);
  ["۳", "۲", "۱"].forEach((d, i) => text(d, count[i] - 1, i < 2 ? count[i + 1] - 1 : until("options"), 580, 340, { animate: "slam" }));
  o.words.forEach((k) => sound("pop", at("options", k), 0.5));
  count.forEach((c) => sound("tick", c - 1, 0.7));
}

// ---------------------------------------------------------------- answer
text(option(ep.answer.option, ep.options.items["ABC".indexOf(ep.answer.option)]), at("answer", ep.answer.word), until("answer"), 400, 124, SLAM);
sound("ding", at("answer", ep.answer.word), 0.7);

// ---------------------------------------------------------------- bar race: the year on the cut, the price on its word
{
  const bars = ep.bars.items;
  const n = bars.length;
  const cuts = [from("bars"), ...bars.slice(1).map((b) => at("bars", b.cut) - 3), until("bars")];
  // low columns: text centred above them; the last three are tall, so the text stands to their left
  const place = (i) =>
    i === n - 1 ? { y: 480, size: 112, o: { x: 330, width: 480 } }
    : i === n - 2 ? { y: 440, size: 80, o: { x: 305, width: 430 } }
    : i === n - 3 ? { y: 360, size: 88, o: { x: 330, width: 480 } }
    : { y: 360, size: 116, o: {} };
  bars.forEach((b, i) => {
    const p = place(i);
    text(b.year, cuts[i], cuts[i + 1], p.y, 72, p.o);
    text(b.label, at("bars", b.word), cuts[i + 1], p.y + 125, p.size, { ...SLAM, ...p.o });
    sound("rise", at("bars", b.rise ?? b.word), 0.35 + i * 0.08);
  });
  text(ep.bars.source, from("bars"), until("bars"), 268, 30, STILL);
  sound("boom", at("bars", bars[n - 1].word), 0.6);
}

// ---------------------------------------------------------------- payoff
{
  const p = ep.payoff;
  text(p.one, from("payoff") + 8, at("payoff", p.manyWord) - 4, 400, 92);
  text(p.many, at("payoff", p.manyWord), until("payoff"), 310, 104, SLAM);
  // `lands`: the words on which a few big things land; without it, a run of seven for a whole field
  if (p.lands) for (const k of p.lands) sound("thud", at("payoff", k), 0.6);
  else for (let i = 0; i < 7; i++) sound("thud", at("payoff", p.start) + 4 + i * 8, 0.35);
  sound("boom", at("payoff", p.manyWord), 0.6);
}

// ---------------------------------------------------------------- next question
{
  const q = ep.next;
  text(q.when, at("next", q.whenWord), until("next"), 330, 120, SLAM);
  text(q.question, at("next", q.questionWord), until("next"), 470, 88);
  q.items.forEach((t, i) => text(option("ABC"[i], t), at("next", q.words[i]), until("next"), 640 + i * 130, 84, { color: OPTION["ABC"[i]] }));
  sound("whoosh", from("next") - 8, 0.45);
  q.words.forEach((k) => sound("pop", at("next", k), 0.5));
}

/** How each beat comes in. None = a hard cut: the answer lands on the beat. */
const ENTER = {
  hook: ep.recap ? { type: "whip", frames: 6 } : null,
  rewind: { type: "whip", frames: 6 },
  options: { type: "zoom", frames: 8 },
  bars: { type: "slide-up", frames: 8 },
  payoff: { type: "whip", frames: 6 },
  next: { type: "fade", frames: 8 },
};

// ---------------------------------------------------------------- the series' sounds
mkdirSync(join(reel, "audio", "sfx"), { recursive: true });
const copied = [];
const bring = (name) => {
  const to = join(reel, "audio", name);
  if (existsSync(to)) return;
  copyFileSync(join(here, "audio", name), to);
  copied.push(name);
};
for (const f of readdirSync(join(here, "audio", "sfx"))) bring(`sfx/${f}`);
// episode 1 still plays the full-length original of the theme
const music = existsSync(join(reel, "audio", "music.wav")) ? "audio/music.wav" : "audio/theme.mp3";
if (music.endsWith(".mp3")) bring("theme.mp3");
if (copied.length) appendFileSync(join(reel, "assets.md"), "| audio/theme.mp3, audio/sfx/*.wav | channels/on-moghe/audio (theme: OpenRouter music google/lyria-3-pro-preview; effects synthesised) | generated / original | the series' own sounds |\n");

const edit = {
  shots: timing.beats.map((b, i) => ({ type: "frames", src: `renders/shot_${String(i + 1).padStart(2, "0")}`, beat: b.id, ...(ENTER[b.id] ? { transition: ENTER[b.id] } : {}) })),
  overlays,
  sfx,
  vo: "audio/vo.wav",
  voVolume: 1,
  music,
  musicVolume: 0.22,
  musicDuck: 0.45,
  captions: "audio/captions.json",
  caption: { style: "kinetic", font: "Vazirmatn", emphasisColor: YELLOW, wordsPerGroup: 3, y: 1345, fontSize: 88 },
};
writeFileSync(join(reel, "edit.json"), `${JSON.stringify(edit, null, 2)}\n`);
console.log(`reels/${slug}/edit.json: ${overlays.length} overlays, ${sfx.length} sounds${copied.length ? `; copied ${copied.length} audio files` : ""}`);
// `reel render` takes the cover at 0.5 s, which is the recap from episode 2 on: the cover is the hook
if (ep.recap) console.log(`after the final render, take the cover from the hook:
  ffmpeg -y -ss ${(from("hook") / 30 + 0.5).toFixed(2)} -i reels/${slug}/out/${slug}.mp4 -frames:v 1 reels/${slug}/out/cover.jpg`);
