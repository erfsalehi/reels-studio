import { existsSync, readFileSync as read, writeFileSync as write } from "node:fs";
import { nameTake } from "./name-take.mjs";
import { cutawayEdit } from "./cutaway.mjs";
import { tsImport } from "tsx/esm/api";
import { parse } from "yaml";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
const { storyboard, action } = await tsImport("../../src/three/chetoori/schema.ts", import.meta.url);
const n = process.argv[2];
if (!/^\d{2,3}$/.test(n)) throw Error("Give an episode number e.g. 01");
const dir = join(process.env.REEL_REELS_DIR || fileURLToPath(new URL("../../reels/", import.meta.url)), "chetoori-" + n);
const json = (name) => JSON.parse(read(join(dir, name + ".json"), "utf8"));
const save = (name, data) => write(join(dir, name + ".json"), JSON.stringify(data, null, 2) + "\n");
const spec = parse(read(join(dir, "reel.yaml"), "utf8")),
  time = json("timing"),
  caps = json("audio/captions");
const shots = [],
  overlays = [],
  sfx = [];

if (time.beats.length !== spec.beats.length) throw Error("Stale timing");
const beats = spec.beats.map(({ id, view, cues = [], label, blocking, items }, i) => {
  const b = time.beats[i];
  if (
    b.id !== id ||
    !b.words ||
    !view ||
    view[0][0] !== 0 ||
    view.at(-1)[0] !== 1 ||
    view.some(([u, x, y, w], j) => ![u, x, y, w].every(Number.isFinite) || w <= 0 || (j > 0 && u <= view[j - 1][0]))
  )
    throw Error("Bad camera or timing in " + id);
  const words = caps.slice(...b.words).map((w) => Math.round(w.start * time.fps) - b.start_frame);
  shots.push({ type: "frames", src: "renders/shot_" + String(i + 1).padStart(2, "0"), beat: id });
  if (label) {
    const hero = i === 0 || id === "finish";
    const start = i === 0 ? 0 : Math.round(b.frames * (id === "finish" ? 0.12 : 0.29));
    const span = Math.min(hero ? 94 : 72, b.frames - start - 3);
    overlays.push(
      hero
        ? {
            type: "text",
            text: label,
            from: b.start_frame + start,
            frames: span,
            y: 315,
            fontSize: i === 0 ? 88 : 95,
            font: "Vazirmatn",
            direction: "rtl",
            color: "#FFE387",
            strokeColor: "#271A2C",
            animate: i === 0 ? "none" : "pop",
          }
        : {
            type: "chip",
            text: label,
            from: b.start_frame + start,
            frames: span,
            y: 324,
            fontSize: 51,
            color: "#103648",
            textColor: "#FFF1D6",
            dot: "#45E9C9",
            exitFrames: 6,
          },
    );
  }
  for (const [idx, sound] of cues) {
    if (words[idx] === undefined) throw Error(id + " has no word " + idx);
    sfx.push({ src: "audio/sfx/" + sound + ".wav", at: b.start_frame + words[idx], volume: 0.34 });
  }
  if (blocking) {
    const tracks = action.array().parse(blocking);
    for (const a of tracks) {
      const start = a.fromWord ?? 0,
        end = a.untilWord ?? words.length;
      if (end <= start || start >= words.length || end > words.length || a.untilWord === words.length)
        throw Error("Invalid word range in " + id);
      if (tracks.some((o) => o !== a && a.kind === o.kind && (o.fromWord ?? 0) < end && start < (o.untilWord ?? words.length)))
        throw Error("Overlapping actions in " + id);
    }
  }
  if (items?.length && spec.scene !== "workshop") throw Error("items require the workshop scene");
  return { id, view, words, blocking, items };
});
const storyCaption = cutawayEdit(spec.scene, beats, overlays, time, caps, spec);
if (spec.foley) {
  sfx.splice(0,sfx.length,{src:"audio/ambient.wav",at:0,volume:1});
} else if (storyCaption && spec.scene !== "workshop") {
  for (const cue of sfx) cue.volume = cue.src.endsWith("/water.wav") ? 0.125 : 0.25;
  sfx.push({ src: "audio/ambient.wav", at: 0, volume: 0.86 });
}
const lyria = process.argv.includes("--lyria") || (spec.music?.mode === "generated" && ["lyria-4", "google/lyria-4"].includes(spec.music.model));
const music = lyria ? "audio/lyria-bed.wav" : spec.music.file;
if (lyria && !existsSync(join(dir, music))) throw Error("Generate or restore the Lyria bed with build.mjs " + n + " --lyria");
save("plan", storyboard.parse({ scene: spec.scene, beats }));
save("edit", {
  shots,
  overlays,
  sfx,
  vo: nameTake(dir, n),
  music,
  musicVolume: spec.foley ? 0.072 : spec.scene === "fenjan" && lyria ? 0.235 : storyCaption ? (spec.scene === "echo" ? 0.045 : 0.115) : 0.19,
  musicDuck: 0.53,
  captions: "audio/captions.json",
  caption: storyCaption ?? {
    style: "kinetic",
    font: "Vazirmatn",
    emphasisColor: spec.captions.emphasis_color,
    y: spec.captions.y,
    fontSize: spec.captions.font_size,
    maxLines: 1,
    wordsPerGroup: 3,
  },
});
console.log(n, shots.length, "shots", sfx.length, "sound cues");
