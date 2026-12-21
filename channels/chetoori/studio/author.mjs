import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, readdirSync, mkdirSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { z } from "zod";
import { ReelSpec } from "../../../src/schema/reel.ts";
import { RULES } from "../../../src/schema/constants.ts";
import { briefGates, beatsGates } from "../../../src/lib/gates.ts";
import { scriptWords } from "../../../src/lib/timing.ts";
import { library as soundLibrary } from "../../../src/cli/commands/foley.ts";
import { voiceRuns } from "../../../src/cli/commands/vo.ts";
import { action, item } from "../../../src/three/chetoori/schema.ts";
import { places } from "../../../src/three/chetoori/places.ts";
import { details } from "../cutaway.mjs";
import { root, channel, account } from "./catalog.mjs";
import { films } from "../film-list.mjs";

export const read = (file) => readFileSync(file, "utf8");
export const hash = (v) =>
  createHash("sha256")
    .update(typeof v === "string" || Buffer.isBuffer(v) ? v : JSON.stringify(v))
    .digest("hex");
export const check = (v, why) => {
  if (!v) throw Error(why);
};
export function valid(id) {
  check(typeof id === "string" && /^(?:0[1-9]|[1-9]\d{1,2})$/.test(id), "Use a two or three digit episode ID, e.g. 38");
  return id;
}
export function atomic(file, data) {
  const temp = file + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(temp, data, { flag: "wx", mode: 0o600 });
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}
const archive = join(channel, "episodes");
export const scenes = () => ({
  sets: ["workshop", "water", "ice", "wind", ...Object.keys(places)],
  props: item.shape.kind.options,
  actors: action.shape.kind.options,
  actions: action.shape.move.unwrap().options,
});
const titles = z
  .array(
    z
      .string()
      .trim()
      .min(1)
      .max(64)
      .regex(/^[^/\\\x00-\x1f]+$/u),
  )
  .min(1)
  .max(2);
const postSchema = z
  .object({
    id: z.string(),
    title: titles,
    coverTitle: titles.optional(),
    prompt: z.string().trim().min(1),
    copy: z
      .string()
      .trim()
      .min(1)
      .refine((t) => [...t].length <= 2200 && !t.includes("\0")),
    image: z.tuple([z.string(), z.number().min(0).max(1), z.number(), z.number(), z.number().positive()]),
  })
  .strict();

export function archiveOf(id) {
  valid(id);
  const names = readdirSync(archive).filter((name) => name.startsWith(id + "-"));
  check(names.length <= 1, "Duplicate archived episode " + id);
  return names.length ? join(archive, names[0]) : null;
}
export function source(id) {
  const folder = archiveOf(id);
  const yaml = join(folder ?? join(root, "reels", "chetoori-" + id), "reel.yaml");
  check(existsSync(yaml), "No source episode " + id);
  const json = folder && join(folder, "post.json");
  const spec = parse(read(yaml));
  const post = json && existsSync(json) ? JSON.parse(read(json)) : films.find((p) => p.id === id);
  return { id, spec, post, version: hash([spec, post]), yaml };
}

export const takeKey = (s) =>
  hash([s.voice, s.beats.map(({ id, vo, tts, voice, instructions, hold_s }) => [id, vo, tts, voice, instructions, hold_s])]);
export function template(id, from) {
  valid(id);
  if (from) {
    const { spec, post } = source(valid(from));
    spec.slug = "chetoori-" + id;
    delete spec.reuse_voice_from;
    if (from !== id && existsSync(join(root, "reels", "chetoori-" + from, "audio/vo.wav"))) spec.reuse_voice_from = from;
    const next = { id, spec, post: post ? { ...post, id } : postFor(id, spec.beats[0]) };
    if (from === id) next.version = source(id).version;
    return next;
  }
  const spec = parse(read(join(channel, "reel.yaml")));
  spec.slug = "chetoori-" + id;
  spec.length = { target_s: 52, min_s: 42, max_s: 55 };
  spec.title = "";
  spec.logline = "";
  spec.notes = "";
  spec.sources = [];
  spec.beats = ["hook", "problem", "attempt", "setback", "solution", "finish"].map((id, i) => ({
    id,
    vo: "",
    on_screen: "",
    label: "",
    detail: "",
    route: "three",
    cuts: 3,
    view: [
      [0, 0, 85, 340],
      [0.5, 0, 90, 278],
      [1, 0, 85, 340],
    ],
    cast: ["sami"],
    blocking: [{ kind: "sami", x: -64, y: 0, move: i === 0 ? "point" : "idle" }],
    items: [],
  }));
  return { id, spec, post: postFor(id, spec.beats[0]) };
}
function postFor(id, b) {
  return { id, title: ["", ""], prompt: "", copy: "", image: [b.id, 0.4, ...b.view[0].slice(1)] };
}
export function assess(draft) {
  const { id, spec: s, post } = draft;
  valid(id);
  const parsed = ReelSpec.parse(s);
  check(parsed.slug === "chetoori-" + id, "Episode ID and slug disagree.");
  check(/^[a-zA-Z0-9_-]+$/.test(s.style ?? "cartoon"), "Invalid style.");
  const data = { spec: { ok: true, value: parsed }, styleExists: existsSync(join(root, "styles", parsed.style, "style.yaml")) };
  const failures = [...briefGates(data), ...beatsGates(data)].filter((g) => g.status === "fail").map((g) => g.detail);
  const warnings = [];
  const board = [];
  const words = scriptWords(parsed);
  const detail = s.beats.every((b) => typeof b.detail === "string" && b.detail.trim());
  const workshop = s.scene === "workshop";
  const readySet = scenes().sets.includes(s.scene);
  if (!s.title?.trim()) failures.push("Missing episode title");
  if (!readySet) failures.push("Create or select a registered Three.js scene: " + s.scene);
  if (!detail && !details[s.scene]) failures.push("Supply detail for each beat to use the Persian subtitle compositor.");
  if (!detail && details[s.scene] && details[s.scene].length !== s.beats.length) failures.push("Check beat count for " + s.scene);
  if (s.reuse_voice_from) {
    valid(s.reuse_voice_from);
    if (s.reuse_voice_from === id || takeKey(source(s.reuse_voice_from).spec) !== takeKey(s))
      failures.push("Voice source and script differ. Remove reuse_voice_from for a new take.");
  }
  if (!s.voice?.model?.includes("gemini-") || !s.voice.model.endsWith("-tts")) failures.push("Hala Chi needs a Gemini TTS model.");
  if (s.music?.mode === "file" && s.music.file !== "audio/score.wav")
    failures.push("Use audio/score.wav for the local channel score.");
  if (s.music?.mode === "generated" && !["lyria-4", "google/lyria-4"].includes(s.music.model))
    failures.push("Use lyria-4 for generated music.");
  let count = 0;
  for (const [i, b] of s.beats.entries()) {
    const n = words.filter((w) => w.beat === i).length;
    const bad = (why) => failures.push(b.id + ": " + why);
    if (!n || b.route !== "three" || !b.on_screen?.trim() || !b.label?.trim()) bad("Need voiced Three.js beat, on_screen and label");
    const v = b.view;
    if (
      !Array.isArray(v) ||
      v.length < 2 ||
      v.some(
        (k, j) => !Array.isArray(k) || k.length !== 4 || !k.every(Number.isFinite) || k[3] <= 0 || (j && k[0] <= v[j - 1][0]),
      ) ||
      v[0][0] !== 0 ||
      v.at(-1)[0] !== 1
    )
      bad("Invalid camera path");
    const idx = (k) => Number.isInteger(k) && k >= 0 && k < n;
    if (b.label_word != null && !idx(b.label_word)) bad("Invalid label word");
    if (
      b.caption_ends &&
      (!Array.isArray(b.caption_ends) ||
        b.caption_ends.at(-1) !== n ||
        b.caption_ends.some((k, j) => !Number.isInteger(k) || k <= (b.caption_ends[j - 1] ?? 0)))
    )
      bad("Invalid caption boundaries");
    if (b.cues?.some(([k, name]) => !idx(k) || !/^[a-z0-9_-]+$/.test(name))) bad("Invalid sound cue");
    if (!workshop && b.items?.length) bad("Items are supported on the workshop set");
    if (workshop && !b.items?.length && !b.blocking?.length) bad("Stage is empty");
    const actors = action.array().parse(b.blocking ?? []);
    for (const a of [...actors, ...item.array().parse(b.items ?? [])]) {
      if (!idx(a.fromWord ?? 0) || (a.untilWord != null && !idx(a.untilWord)) || (a.untilWord ?? n) <= (a.fromWord ?? 0))
        bad("Invalid word range for " + a.kind);
      if (
        actors.some(
          (o) => o !== a && o.kind === a.kind && (a.fromWord ?? 0) < (o.untilWord ?? n) && (o.fromWord ?? 0) < (a.untilWord ?? n),
        )
      )
        bad("Overlapping actor " + a.kind);
    }
    board.push({
      id: b.id,
      words: n,
      estimatedStart: +(count / RULES.wordsPerSecond).toFixed(2),
      label: b.label,
      action: b.on_screen,
    });
    count += n;
  }
  const missing = new Set();
  const sounds = parsed.foley ? soundLibrary() : {};
  for (const cue of parsed.foley?.cues ?? []) {
    const b = board.find((b) => b.id === cue.beat);
    if (!b || (cue.word ?? 0) >= b.words) failures.push("Invalid Foley anchor: " + cue.beat);
    if (!Object.hasOwn(sounds, cue.sound) || cue.trim >= sounds[cue.sound][0])
      failures.push("Unknown or empty Foley take: " + cue.sound);
    const model = cue.model ?? parsed.foley.model,
      seed = cue.seed ?? parsed.foley.seed;
    const base = join(root, "out/foley", model, cue.sound + "-" + seed);
    if (!existsSync(base + ".wav") || !existsSync(base + ".json"))
      missing.add("node reel.mjs foley --generate " + cue.sound + " --model " + model + " --seed " + seed);
  }
  const meta = postSchema.safeParse(post);
  if (!meta.success) failures.push(...meta.error.issues.map((x) => "post." + x.path.join(".") + ": " + x.message));
  else if (post.id !== id || !board.some((b) => b.id === post.image[0])) failures.push("Check cover beat and post ID");
  const question = words.findIndex((w) => /[؟?]/.test(w.text));
  const questionBy = question < 0 ? null : +((question + 1) / RULES.wordsPerSecond).toFixed(2);
  const estimatedSeconds = +(count / RULES.wordsPerSecond + RULES.defaultTailS).toFixed(2);
  if (questionBy === null || questionBy > 4) warnings.push("Check whether the viewer understands the question by 4s.");
  if (estimatedSeconds < 45 || estimatedSeconds > 55) warnings.push("Outside the recent 45–55s target. Check pacing.");
  if (!s.sources?.length && !/https?:/.test(s.notes ?? ""))
    warnings.push("Verify factual claims and record sources or mark the story as fiction.");
  const hasTake = existsSync(join(root, "reels", parsed.slug, "audio/vo.wav"));
  const voiceRequests =
    hasTake || s.reuse_voice_from || parsed.voice.source !== "tts"
      ? 0
      : voiceRuns(parsed, parsed.voice.voice ?? "Charon", parsed.voice.instructions).length;
  return {
    ok: !failures.length,
    id,
    scene: s.scene,
    words: count,
    estimatedSeconds,
    questionBy,
    board,
    failures,
    warnings,
    missingTakes: [...missing],
    potentialRequests: { geminiTTS: voiceRequests, lyria: parsed.music.mode === "generated" ? "up to one on cache miss" : "off" },
  };
}
export function saveDraft(draft, q) {
  const report = assess(draft);
  check(report.ok, report.failures.join(" / "));
  const { id, spec, post } = draft;
  const current = archiveOf(id);
  const dir = join(root, "reels", "chetoori-" + id);
  if (current) {
    const previous = source(id);
    check(draft.version === previous.version, "Draft changed. Export a fresh template --from " + id);
    check(
      !existsSync(join(dir, "out", "chetoori-" + id + ".mp4")) && q.row(id).state === "draft",
      "Create a revision with a new ID.",
    );
    if (existsSync(join(dir, "audio/vo.wav")))
      check(takeKey(spec) === takeKey(previous.spec), "Keep this voice intact. Use a new ID for a different script.");
    const row = q.row(id);
    check(row.caption === (previous.post?.copy ?? "") || row.caption === post.copy, "Resolve the separate studio caption first.");
  } else check(!existsSync(dir) && !q.items.has(id), "Episode already exists.");
  const path = current ?? join(archive, id + "-" + spec.scene);
  const tmp = current ?? join(archive, ".draft-" + randomUUID());
  const yaml = stringify(spec, { lineWidth: 0 }).replace(/^title:.*$/m, () => "title: " + JSON.stringify(spec.title));
  check(!/[\r\n]/.test(spec.title) && hash(parse(yaml)) === hash(spec), "Use a single-line title and plain YAML data.");
  if (!current) mkdirSync(tmp);
  try {
    atomic(join(tmp, "reel.yaml"), yaml);
    atomic(join(tmp, "post.json"), JSON.stringify(post, null, 2) + "\n");
    if (!current) renameSync(tmp, path);
  } catch (e) {
    if (!current) rmSync(tmp, { recursive: true, force: true });
    throw e;
  }
  if (current && q.row(id).caption !== post.copy) q.transaction(() => q.update(id, "save", { caption: post.copy }));
  return { id, version: source(id).version, account, path, report };
}
