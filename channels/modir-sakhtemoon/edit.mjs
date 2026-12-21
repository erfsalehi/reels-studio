#!/usr/bin/env node
/**
 * On-screen overlays, transitions and sound effects for مدیر ساختمون تویی, laid out identically across episodes.
 *
 *   node channels/modir-sakhtemoon/edit.mjs <slug> --words   list every beat's words with 0-based indices for episode.json
 *   node channels/modir-sakhtemoon/edit.mjs <slug>           write reels/<slug>/edit.json and copy shared channel audio in
 *
 * Supports Episode 1 (no recap) and Episodes 2-10 (real audience vote split + previous ruling opening in beat "recap").
 * Run this again after every new voice take.
 */
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
if (!slug || slug.startsWith("-")) {
  console.error("usage: node channels/modir-sakhtemoon/edit.mjs <slug> [--words]");
  process.exit(2);
}
const reel = join(here, "..", "..", "reels", slug);
const json = (f) => JSON.parse(readFileSync(join(reel, f), "utf-8"));
const timing = json("timing.json");
const words = json("audio/captions.json");

if (process.argv.includes("--words")) {
  for (const b of timing.beats)
    if (b.words)
      console.log(
        `${b.id}: ${words
          .slice(...b.words)
          .map((w, k) => `${k} ${w.text}`)
          .join(" | ")}`,
      );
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
  if (!Number.isInteger(k) || k < 0 || a + k >= z) throw new Error(`episode.json: beat "${id}" has words 0-${z - a - 1}, not ${k}`);
  return Math.round(words[a + k].start * 30);
};
const when = (ref, fallbackBeat) => {
  if (typeof ref === "number") return from(fallbackBeat) + ref;
  const b = ref.beat ?? fallbackBeat;
  return (ref.word !== undefined ? at(b, ref.word) : from(b) + (ref.frame ?? 0)) + (ref.shift ?? 0);
};

// ---------------------------------------------------------------- style constants
const YELLOW = "#FFD23F";
const CORAL = "#FF6B5B";
const TEAL = "#1D6A63";
const OPTION_COLOR = { A: "#7FD8FF", B: YELLOW, C: "#FFB0A0" };

const overlays = [];
const text = (t, a, z, y, fontSize, o = {}) => {
  if (z <= a) return;
  overlays.push({ type: "text", text: t, from: a, frames: z - a, y, fontSize, font: "Vazirmatn", direction: "rtl", animate: "pop", ...o });
};
const chip = (t, a, z, y, o = {}) => {
  if (z <= a) return;
  overlays.push({ type: "chip", text: t, from: a, frames: z - a, y, fontSize: 56, font: "Vazirmatn", direction: "rtl", ...o });
};

const sfx = [];
const sound = (name, f, volume = 0.5) => sfx.push({ src: `audio/sfx/${name}.wav`, at: Math.max(0, f), volume });

// ---------------------------------------------------------------- recap (Ep 2+): real audience votes + previous answer
if (ep.recap) {
  const r = ep.recap;
  const a0 = from("recap");
  const z0 = until("recap");
  const ansAt = at("recap", r.answerWord);
  chip(r.chip ?? "قسمت قبل · رأی شما", a0, ansAt, 290, { color: "#14101A", textColor: "#FFFFFF" });
  text(r.audienceVote, at("recap", r.voteWord ?? 0), ansAt, 430, 96, { color: "#F4F1EA", animate: "slam" });
  chip(`جواب درست: ${r.option}`, ansAt, z0, 290, { color: YELLOW, textColor: "#14101A" });
  text(r.verdict, ansAt, z0, 420, 88, { color: YELLOW, animate: "slam" });
  if (r.law) chip(r.law, Math.min(z0 - 12, ansAt + 12), z0, 540, { color: TEAL, textColor: "#FFFFFF" });
  sound("pop", at("recap", r.voteWord ?? 0), 0.5);
  sound("ding", ansAt, 0.7);
  sound("boom", ansAt, 0.45);
}

// ---------------------------------------------------------------- hook
if (ep.hook) {
  const h = ep.hook;
  const a = h.word !== undefined ? at("hook", h.word) : from("hook") + (h.frame ?? 4);
  const z = h.untilWord !== undefined ? at("hook", h.untilWord) : until("hook");
  if (h.chip) chip(h.chip, from("hook") + 2, z, 307, { color: CORAL, textColor: "#FFFFFF", dot: "#FFD23F" });
  if (h.shout) text(h.shout, a, z, h.y ?? 395, h.size ?? 108, { color: YELLOW, animate: "slam" });
}

// ---------------------------------------------------------------- claim (Telegram / lobby alert)
if (ep.claim) {
  const c = ep.claim;
  const a = c.word !== undefined ? at("claim", c.word) : from("claim") + 4;
  const z = until("claim");
  const lineAt = c.lineWord !== undefined ? at("claim", c.lineWord) : a + 6;
  if (c.chip) chip(c.chip, a, c.line ? lineAt : z, 308, { color: "#176597", textColor: "#FFFFFF", dot: "#FFD23F", exitFrames: 5 });
  if (c.line) text(c.line, lineAt, z, 319, 86, { color: YELLOW, animate: "pop" });
}

// ---------------------------------------------------------------- title (Yas Building + manager stamp)
{
  const t = ep.title;
  const a0 = from("title");
  const z0 = until("title");
  const slamAt = at("title", t.slamWord);
  if (t.pre) text(t.pre, a0 + 2, slamAt - 2, 312, 82, { color: "#FFFFFF", animate: "pop" });
  chip(`ساختمون یاس · قسمت ${ep.episode}`, slamAt, z0, 306, { color: "#14101A", textColor: YELLOW });
  text("مدیر ساختمون تویی!", slamAt, z0, 464, 92, { color: YELLOW, animate: "slam" });
  sound("boom", slamAt, 0.55);
  sound("thud", slamAt, 0.85);
}

// ---------------------------------------------------------------- clues (1, 2, 3)
{
  const items = ep.clues;
  items.forEach((c, i) => {
    const a = at("clues", c.word) - 2;
    const z = i < items.length - 1 ? at("clues", items[i + 1].word) - 4 : until("clues");
    const twistAt = c.twistWord !== undefined ? at("clues", c.twistWord) : null;
    text(c.label, a, twistAt ?? z, 315, 74, { color: YELLOW, animate: "pop" });
    if (twistAt !== null && c.twistLabel) {
      text(c.twistLabel, twistAt, z, 315, 74, { color: "#FFFFFF", animate: "slam" });
      sound("sting", twistAt, 0.55);
    }
    sound("pop", a, 0.5);
    if (i > 0) sound("whoosh", a - 5, 0.35);
  });
}

// ---------------------------------------------------------------- side 1 & side 2 speaker badges
if (ep.side1) {
  chip(ep.side1.badge, from("side1") + 3, until("side1"), 307, { color: ep.side1.color ?? "#E84A3C", textColor: "#FFFFFF" });
}
if (ep.side2) {
  const z = ep.side2.untilWord !== undefined ? at("side2", ep.side2.untilWord) : until("side2");
  chip(ep.side2.badge, from("side2") + 3, z, 307, { color: ep.side2.color ?? "#1E5BD8", textColor: "#FFFFFF" });
}

// ---------------------------------------------------------------- vote (options above the 3D scales)
{
  const v = ep.vote;
  const a0 = from("vote");
  const z0 = until("vote");
  // The closing line takes the question's place, so the last frame reads: how to answer, the three options, who to send it to.
  const ctaAt = v.cta ? at("vote", v.cta.word) : z0;
  text(v.question ?? "حکمت چیه، جناب مدیر؟", a0 + 2, ctaAt, 298, 77, { color: YELLOW, animate: "pop" });
  if (v.cta) text(v.cta.text, ctaAt, z0, 298, 77, { color: "#FFFFFF", animate: "slam" });
  if (v.share) {
    const shareAt = at("vote", v.share.word);
    chip(v.share.text, shareAt, z0, v.share.y ?? 1215, { color: YELLOW, textColor: "#14101A" });
    sound("ding", shareAt, 0.5);
  }
  v.options.forEach((opt, i) => {
    const letter = "ABC"[i];
    const start = at("vote", opt.word);
    // Keep the Latin keys aligned independently of the RTL answers, clear of the brass beam.
    const y = 401 + i * 101;
    chip(letter, start, z0, y, { x: 845, fontSize: 50, color: OPTION_COLOR[letter], textColor: "#151226", direction: "ltr" });
    text(opt.text, start, z0, y, 62, { width: 603, x: 465, align: "center", color: "#FFF7E5", strokeColor: "#151226" });
    sound("pop", start, 0.52);
  });
  if (v.stampWord !== undefined) sound("thud", at("vote", v.stampWord), 0.72);
}

// ---------------------------------------------------------------- episode-specific extra sounds & texts
for (const s of ep.sounds ?? []) sound(s.name, when(s, s.beat), s.volume ?? 0.5);
for (const t of ep.extraTexts ?? []) {
  const a = when(t, t.beat);
  const z = t.until ? when(t.until, t.beat) : until(t.beat);
  text(t.text, a, z, t.y ?? 340, t.size ?? 80, { color: t.color ?? YELLOW, animate: t.animate ?? "pop" });
}

// ---------------------------------------------------------------- shot transitions
const ENTER = {
  hook: ep.recap ? { type: "whip", frames: 6 } : null,
  title: { type: "whip", frames: 6 },
  side1: { type: "whip", frames: 6 },
  side2: { type: "whip", frames: 6 },
  vote: { type: "slide-up", frames: 8 },
};
for (const [id, tr] of Object.entries(ENTER)) {
  if (tr && timing.beats.some((b) => b.id === id)) sound("whoosh", from(id) - 6, 0.38);
}
const PUNCH = new Set(["side1", "side2"]);

// ---------------------------------------------------------------- shared channel audio copy
mkdirSync(join(reel, "audio", "sfx"), { recursive: true });
const copied = [];
const sharedSfxDir = join(here, "audio", "sfx");
if (existsSync(sharedSfxDir)) {
  for (const f of readdirSync(sharedSfxDir)) {
    const dst = join(reel, "audio", "sfx", f);
    if (!existsSync(dst)) {
      copyFileSync(join(sharedSfxDir, f), dst);
      copied.push(`sfx/${f}`);
    }
  }
}
const sharedTheme = join(here, "audio", "theme.wav");
const music = existsSync(join(reel, "audio", "music.wav")) ? "audio/music.wav" : existsSync(sharedTheme) ? "audio/theme.wav" : "audio/music.wav";
if (music === "audio/theme.wav" && !existsSync(join(reel, "audio", "theme.wav"))) {
  copyFileSync(sharedTheme, join(reel, "audio", "theme.wav"));
  copied.push("theme.wav");
}
if (copied.length && existsSync(join(reel, "assets.md"))) {
  appendFileSync(join(reel, "assets.md"), "| audio/sfx/*.wav | channels/modir-sakhtemoon/audio/sfx | original / shared studio sfx | channel sound effects |\n");
}

const edit = {
  shots: timing.beats.map((b, i) => ({
    type: "frames",
    src: `renders/shot_${String(i + 1).padStart(2, "0")}`,
    beat: b.id,
    ...(ENTER[b.id] ? { transition: ENTER[b.id] } : {}),
    ...(PUNCH.has(b.id) ? { punch: true } : {}),
  })),
  overlays,
  sfx,
  vo: "audio/vo.wav",
  voVolume: 1,
  music,
  musicVolume: 0.22,
  musicDuck: 0.45,
  captions: "audio/captions.json",
  caption: { style: "kinetic", font: "Vazirmatn", emphasisColor: YELLOW, wordsPerGroup: 3, maxLines: 1, y: 1355, fontSize: 86 },
};
writeFileSync(join(reel, "edit.json"), `${JSON.stringify(edit, null, 2)}\n`);
console.log(`reels/${slug}/edit.json: ${overlays.length} overlays, ${sfx.length} sounds${copied.length ? `; copied ${copied.length} audio files` : ""}`);
if (ep.recap) {
  console.log(
    `after the final render, take the cover from the hook:\n  ffmpeg -y -ss ${(from("hook") / 30 + 0.5).toFixed(2)} -i reels/${slug}/out/${slug}.mp4 -frames:v 1 reels/${slug}/out/cover.jpg`,
  );
}
