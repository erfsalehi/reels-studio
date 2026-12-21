import { existsSync, readFileSync, mkdtempSync, writeFileSync, rmSync, readdirSync, renameSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "../../lib/paths";
import { loadReelSpec, loadTiming, loadCaptions, loadEditFile } from "../../lib/spec";
import { duckEnvelope, musicVolumeAt, speakingIntervals, tailFade } from "../../compositor/ducking";
import { SpecError, UsageError } from "../../lib/errors";
import { runChecked, ffmpeg, loudnessChain, duration } from "../../lib/ffmpeg";
import { checkVideo, formatQa } from "../../lib/qa";
import { parse, existingReel, logAsset, num } from "../util";
import type { ReelSpec, Timing, Word } from "../../schema";

export const summary = "mix a local sound library from timed reel.yaml foley cues, or make reusable MLX takes";
const usage =
  "reel foley <slug> [--dry-run | --audition | --preview | --remix] | --list | --generate <name,...> [--model stable|moss] [--seed N]";
const bank = join(ROOT, "scripts", "foley");
const cache = join(ROOT, "out", "foley");
type Library = Record<string, [number, string]>;
export function library(): Library {
  const sounds: Library = Object.create(null);
  for (const file of readdirSync(bank)
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    for (const [key, val] of Object.entries(JSON.parse(readFileSync(join(bank, file), "utf8")) as Library)) {
      if (
        !/^[a-z0-9_-]+$/.test(key) ||
        key in sounds ||
        !Array.isArray(val) ||
        !Number.isFinite(val[0]) ||
        !(val[0] >= 0.5 && val[0] <= 30) ||
        typeof val[1] !== "string" ||
        !val[1].trim()
      )
        throw new SpecError("Check library entry " + key);
      sounds[key] = val;
    }
  }
  return sounds;
}

export function resolveFoley(spec: ReelSpec, timing: Timing, words: Word[], sounds: Library) {
  const bank = spec.foley;
  if (!bank) throw new SpecError("Add foley.cues to reel.yaml. See docs/LOCAL-FOLEY.md");
  if (spec.beats.length !== timing.beats.length || spec.beats.some((b, i) => timing.beats[i].id !== b.id))
    throw new SpecError("Stale timing for local Foley. Run reel timing first.");
  const duration = timing.total_frames / timing.fps;
  return bank.cues.map((c) => {
    const beat = timing.beats.find((b) => b.id === c.beat);
    if (!beat || !Object.hasOwn(sounds, c.sound)) throw new SpecError("Unknown beat or sound: " + c.beat + " / " + c.sound);
    let at = beat.start_frame / timing.fps;
    if (c.word !== undefined) {
      if (!beat.words || beat.words[0] + c.word >= beat.words[1] || !words[beat.words[0] + c.word])
        throw new SpecError("Bad word index in " + c.beat);
      at = words[beat.words[0] + c.word].start;
    }
    at += c.offset;
    if (at < 0 || at >= duration || c.trim >= sounds[c.sound][0]) throw new SpecError("Invalid placement: " + c.sound);
    const model = c.model ?? bank.model,
      seed = c.seed ?? bank.seed;
    return { ...c, model, seed, at, file: join(cache, model, c.sound + "-" + seed + ".wav"), definition: sounds[c.sound] };
  });
}
export async function run(argv: string[]) {
  const { values: v, positionals: pos } = parse(
    argv,
    {
      list: { type: "boolean" },
      generate: { type: "string" },
      model: { type: "string" },
      seed: { type: "string" },
      audition: { type: "boolean" },
      preview: { type: "boolean" },
      remix: { type: "boolean" },
      "dry-run": { type: "boolean" },
    },
    usage,
  );
  const sounds = library();
  if ([v.preview, v.audition, v.list, v.remix].filter(Boolean).length > 1 || (v.list && (pos.length || v.generate !== undefined)))
    throw new UsageError(usage);
  if (v.list) {
    for (const [id, [seconds, prompt]] of Object.entries(sounds)) {
      const takes = ["stable", "moss"].flatMap((m) => {
        const path = join(cache, m);
        return existsSync(path)
          ? readdirSync(path)
              .filter((f) => f.startsWith(id + "-") && /^\d+\.wav$/.test(f.slice(id.length + 1)))
              .map((f) => m + "#" + f.slice(id.length + 1, -4))
          : [];
      });
      console.log(id, seconds + "s", takes.join(", ") || "no takes", prompt);
    }
    return 0;
  }
  const dry = v["dry-run"],
    model = v.model ?? "stable",
    seed = num(v.seed, "--seed") ?? 38;
  if (
    (v.generate !== undefined
      ? pos.length !== 0 || v.audition || v.preview || v.remix
      : pos.length !== 1 || v.model !== undefined || v.seed !== undefined) ||
    !["stable", "moss"].includes(model) ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 4294967295
  )
    throw new UsageError(usage);
  const py = join(ROOT, ".venv/sfx/bin/python");
  const call = async (script: string, payload: unknown, flags: string[] = []) => {
    if (!existsSync(py)) throw new SpecError("Local audio environment missing. See docs/LOCAL-FOLEY.md");
    const dir = mkdtempSync(join(tmpdir(), "reel-foley-"));
    try {
      const path = join(dir, "input.json");
      writeFileSync(path, JSON.stringify(payload));
      const args = [py, join(ROOT, "scripts", script), ...flags, path];
      const env = {
        ...process.env,
        OPENBLAS_NUM_THREADS: "1",
        VECLIB_MAXIMUM_THREADS: "1",
        OMP_NUM_THREADS: "1",
        HF_HUB_OFFLINE: "1",
      };
      for (const k of Object.keys(env)) if (/KEY|SECRET|TOKEN|PASSWORD/.test(k)) delete (env as NodeJS.ProcessEnv)[k];
      if (script === "local_foley.py") await runChecked("/usr/bin/nice", ["-n", "15", ...args], { env, stream: true });
      else await runChecked(py, args.slice(1), { env, stream: true });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  if (v.generate !== undefined) {
    const names = [...new Set(v.generate.split(","))];
    for (const n of names) if (!Object.hasOwn(sounds, n)) throw new UsageError("Unknown local sound " + n);
    console.log("Offline MLX", model, seed, names.join(", "));
    if (!dry) await call("local_foley.py", Object.fromEntries(names.map((n) => [n, sounds[n]])), ["--seed", String(seed), model]);
    return 0;
  }
  const dir = existingReel(pos[0]),
    spec = loadReelSpec(dir),
    timing = loadTiming(dir),
    words = loadCaptions(join(dir, "audio/captions.json"));
  const cues = resolveFoley(spec, timing, words, sounds);
  for (const c of cues)
    console.log(c.at.toFixed(2), c.sound, c.model, c.seed, c.gainDb + "dB", existsSync(c.file) ? "cached" : "missing");
  const missing = [
    ...new Set(
      cues
        .filter((c) => !existsSync(c.file) || !existsSync(c.file.replace(/\.wav$/, ".json")))
        .map((c) => "node reel.mjs foley --generate " + c.sound + " --model " + c.model + " --seed " + c.seed),
    ),
  ];
  if (missing.length) throw new SpecError("Missing local takes. Generate and review first:\n" + missing.join("\n"));
  if (dry) return 0;
  const picture = join(dir, "out", pos[0] + ".mp4");
  if (v.remix) {
    if (
      !existsSync(picture) ||
      statSync(picture).mtimeMs < statSync(join(dir, "timing.json")).mtimeMs ||
      Math.abs((await duration(picture)) - timing.total_s) > 0.08
    )
      throw new SpecError("The picture and timing must match before remixing.");
  }
  const out = v.audition ? "audio/audition.wav" : v.preview || v.remix ? "audio/mix-preview.wav" : "audio/ambient.wav";
  let preview;
  if (v.preview || v.remix) {
    const edit = loadEditFile(dir);
    if (!edit.vo || edit.sfx?.length !== 1 || edit.sfx[0].src !== "audio/ambient.wav" || edit.sfx[0].at !== 0)
      throw new SpecError("Preview needs a narrated edit with a single local Foley bed starting at frame zero.");
    const pathFor = (file: string) => {
      if (!/^audio\/[\w./-]+\.wav$/i.test(file) || file.split("/").includes(".."))
        throw new SpecError("Use reel-local WAV tracks for preview.");
      return join(dir, file);
    };
    const duck = duckEnvelope(speakingIntervals(words), { fps: timing.fps });
    preview = {
      vo: pathFor(edit.vo),
      voVolume: edit.voVolume ?? 1,
      offset: (edit.voStartFrame ?? timing.vo_start_frame) / timing.fps,
      music: edit.music ? pathFor(edit.music) : undefined,
      soundVolume: edit.sfx[0].volume ?? 1,
      musicGain: Array.from(
        { length: timing.total_frames },
        (_, f) => musicVolumeAt(duck(f), edit.musicVolume ?? 0.25, edit.musicDuck ?? 0.45) * tailFade(f, timing.total_frames),
      ),
    };
  }
  await call("mix_foley.py", {
    cues,
    words,
    frames: timing.total_frames,
    fps: timing.fps,
    out: join(dir, out),
    audition: v.audition ?? false,
    preview,
  });
  if (v.remix) {
    const temp = mkdtempSync(join(dir, "out", ".audio-"));
    const candidate = join(temp, "preview.mp4"),
      dest = join(dir, "out", pos[0] + ".remix.mp4");
    const audio = join(dir, out);
    try {
      await ffmpeg([
        "-threads",
        "1",
        "-i",
        picture,
        "-i",
        audio,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-c:v",
        "copy",
        "-af",
        await loudnessChain(audio),
        "-ar",
        "48000",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-movflags",
        "+faststart",
        candidate,
      ]);
      const { ok, lines } = formatQa(await checkVideo(candidate, { minS: timing.total_s - 0.08, maxS: timing.total_s + 0.08 }));
      console.log(lines.join("\n"));
      if (!ok) return 1;
      renameSync(candidate, dest);
      console.log("New audio on unchanged picture", dest);
      return 0;
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  }
  const source = [...new Set(cues.map((c) => (c.model === "stable" ? "Stable Audio 3 Small SFX MLX" : "MOSS SoundEffect 2 MLX")))].join(
    ", ",
  );
  if (
    !v.audition &&
    !v.preview &&
    (!existsSync(join(dir, "assets.md")) ||
      !readFileSync(join(dir, "assets.md"), "utf8").includes("| audio/ambient.wav | " + source + " |"))
  )
    logAsset(dir, [out, source, "generated", "Offline 48 kHz stereo. Source takes in out/foley."]);
  return 0;
}
