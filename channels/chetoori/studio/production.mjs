import {
  existsSync,
  readFileSync,
  readdirSync,
  mkdirSync,
  statSync,
  copyFileSync,
  constants,
  appendFileSync,
  unlinkSync,
  openSync,
  closeSync,
  writeFileSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { parse } from "yaml";
import { root, channel, folder, output, account } from "./catalog.mjs";
import { read, hash, check, source, valid, atomic, assess, takeKey } from "./author.mjs";
import { loadReelData, voGates } from "../../../src/lib/gates.ts";

export const stages = [
  "story",
  "workspace",
  "voice",
  "timing",
  "music",
  "edit",
  "sound",
  "foley",
  "listen",
  "preview",
  "shots",
  "render",
  "cover",
  "audit",
  "package",
];
const receiptPath = (id) => join(folder, "builds", valid(id) + ".json");
const readState = (id) => (existsSync(receiptPath(id)) ? JSON.parse(read(receiptPath(id))) : { steps: {} });
const fileHash = (p) => (existsSync(p) ? hash(readFileSync(p)) : null);
function stamp(p) {
  if (!existsSync(p)) return null;
  const s = statSync(p, { bigint: true });
  if (s.isDirectory())
    return hash(
      readdirSync(p)
        .filter((n) => /^\d+\.png$/.test(n))
        .sort()
        .map((n) => {
          const f = statSync(join(p, n), { bigint: true });
          return [n, String(f.size), String(f.mtimeNs)];
        }),
    );
  return s.size === 0n ? null : s.size < 24000000n ? fileHash(p) : hash([String(s.size), String(s.mtimeNs), String(s.ino)]);
}
function code(dir) {
  return hash(
    readdirSync(dir)
      .filter((n) => /\.tsx?$/.test(n))
      .sort()
      .map((n) => [n, fileHash(join(dir, n))]),
  );
}
function lock() {
  const p = join(folder, "builds", "render.lock");
  mkdirSync(dirname(p), { recursive: true });
  if (existsSync(p)) {
    const pid = Number(read(p));
    check(Number.isSafeInteger(pid) && pid > 0, "Build lock pending. Check the owning job.");
    try {
      process.kill(pid, 0);
    } catch (e) {
      if (e.code === "ESRCH") unlinkSync(p);
      else throw e;
    }
  }
  const fd = openSync(p, "wx");
  try {
    writeFileSync(fd, String(process.pid));
  } finally {
    closeSync(fd);
  }
  return () => unlinkSync(p);
}
export function execute(args) {
  const env = { ...process.env, REEL_LOW_LOAD: "1", VECLIB_MAXIMUM_THREADS: "1", OPENBLAS_NUM_THREADS: "1", OMP_NUM_THREADS: "1" };
  delete env.REEL_REELS_DIR;
  const res = spawnSync(process.execPath, args, { cwd: root, env, stdio: ["ignore", 2, 2] });
  if (res.error) throw res.error;
  check(res.status === 0, "Failed: node " + args.join(" "));
}
function lastError(dir) {
  const bad = voGates(loadReelData(dir)).filter((g) => g.status === "fail");
  return bad.map((g) => g.detail).join(" / ");
}
export function describe(q, id) {
  valid(id);
  const job = q.items.get(id);
  check(job && !job.idea, "Unknown episode " + id);
  const s = source(id),
    state = readState(id),
    row = q.row(id);
  const report = assess(s),
    audio = join(job.dir, "audio"),
    review = join(job.dir, "renders/review");
  const vo = existsSync(join(audio, "vo.wav")),
    timed = vo && job.time && job.caps && existsSync(join(audio, "vo_words.json"));
  const preview = join(review, "sheet.png");
  const qa = q.auditFor(job);
  const done = job.ready && qa?.ok && (!job.signature || job.signature === qa.videoHash);
  const last = state.last?.startsWith("shots/") ? "shots" : state.last;
  const following = last ? stages[stages.indexOf(last) + 1] : null;
  const errors = timed ? lastError(job.dir) : null;
  const next =
    row.state !== "draft"
      ? row.state
      : done
        ? "review"
        : !report.ok
          ? "author"
          : (state.error?.stage ??
            (!existsSync(join(job.dir, "reel.yaml"))
              ? "workspace"
              : !vo
                ? "voice"
                : !timed || errors
                  ? "timing"
                  : job.hasVideo
                    ? !job.hasCover
                      ? "cover"
                      : !qa?.ok
                        ? "audit"
                        : "package"
                    : (following ?? "edit")));
  return {
    id,
    account,
    title: job.title,
    state: row.state,
    version: s.version,
    next,
    ready: !!done,
    published: row.published,
    report,
    voice: vo
      ? "on disk"
      : s.spec.reuse_voice_from
        ? "copy from " + s.spec.reuse_voice_from
        : "requires --voice for paid Gemini TTS",
    music: s.spec.music?.model ?? (state.lyria ? "lyria-4" : s.spec.music?.mode),
    foley: s.spec.foley?.cues.length ?? 0,
    timing: timed ? { seconds: job.seconds, errors } : null,
    source: s.yaml,
    post: s.post,
    caption: row.caption,
    paths: {
      ...job.paths,
      voice: job.audio,
      preview: existsSync(preview) ? preview : null,
      review: existsSync(join(review, "final.jpg")) ? join(review, "final.jpg") : null,
    },
    qa: qa && { ok: qa.ok, voice: qa.voice, picture: qa.picture, cover: qa.art, errors: qa.errors, scores: qa.scores },
    checkpoints: Object.keys(state.steps),
    lastFailure: state.error ?? null,
    metrics: row.stats ? JSON.parse(row.stats) : null,
  };
}

export async function prepare(q, id, opts = {}, exec = execute) {
  const goal = opts.through ?? "package";
  check(stages.includes(goal), "Use --through " + stages.join("|"));
  const item = q.items.get(valid(id));
  check(item && !item.idea && q.row(id).state === "draft", "Choose an unpublished draft. Make revisions under a new ID.");
  const release = lock();
  try {
    return await build(q, item, goal, opts, exec);
  } finally {
    release();
  }
}
async function build(q, job, goal, opts, exec) {
  const { id, dir, slug } = job,
    state = readState(id),
    report = [];
  const s = source(id),
    spec = s.spec,
    post = s.post;
  const inDir = (p) => join(dir, p),
    audio = (p) => inDir("audio/" + p);
  const video = inDir("out/" + slug + ".mp4"),
    yaml = inDir("reel.yaml"),
    vo = audio("vo.wav"),
    words = audio("vo_words.json"),
    timing = inDir("timing.json"),
    caps = audio("captions.json");
  const pub = join(output, "instagram"),
    cover = join(pub, id + ".jpg"),
    manifest = join(pub, id + "-manifest.json");
  const cli = (name, ...flags) => exec(["reel.mjs", name, slug, ...flags]);
  const local = (name, ...flags) => exec(["channels/chetoori/" + name + ".mjs", id, ...flags]);
  const flush = () => atomic(receiptPath(id), JSON.stringify(state, null, 2) + "\n");
  const finished = (stage) => stages.indexOf(goal) <= stages.indexOf(stage);
  const result = () => ({
    id,
    through: goal,
    stages: report,
    workspace: dir,
    state: "draft",
    outputs: {
      video: existsSync(video) ? video : null,
      cover: existsSync(cover) ? cover : null,
      manifest: existsSync(manifest) ? manifest : null,
    },
  });
  let current = "story";
  async function step(name, input, files, work, canResume = true) {
    current = name;
    const key = hash(input),
      before = state.steps[name];
    const signature = () => files.map(stamp);
    const found = signature();
    if (canResume && before?.key === key && found.every(Boolean) && hash(found) === hash(before.outputs)) {
      report.push({ name, action: "reused" });
      return;
    }
    if (name === "render" && existsSync(video) && state.pending?.name === name && state.pending.key === key) {
      cli("check");
      const seconds = JSON.parse(read(timing)).total_s;
      exec(["reel.mjs", "qa", video, "--min-s", String(seconds - 0.12), "--max-s", String(seconds + 0.12)]);
      state.steps[name] = { key, outputs: signature() };
      state.last = name;
      delete state.pending;
      delete state.error;
      flush();
      report.push({ name, action: "verified interrupted render" });
      return;
    }
    if (existsSync(video) && !["cover", "audit", "package"].includes(name))
      throw Error("Preserving the existing video. Use template with a new ID and --from " + id);
    check(q.row(id).state === "draft", "Draft state changed.");
    check(source(id).version === s.version, "Source changed during build. Run again.");
    state.pending = { name, key };
    flush();
    await work();
    const outputs = signature();
    check(outputs.every(Boolean), "Missing output for " + name);
    state.steps[name] = { key, outputs };
    state.last = name;
    delete state.pending;
    delete state.error;
    flush();
    report.push({ name, action: "completed" });
  }
  try {
    const story = assess(s);
    check(story.ok, story.failures.join(" / "));
    report.push({ name: "story", action: "checked", warnings: story.warnings });
    if (finished("story")) return result();
    if (existsSync(video) && !state.steps.render && state.pending?.name !== "render") {
      const existing = describe(q, id);
      check(existing.ready, "Existing render is protected. Run audit, or make a revision under a new ID.");
      return { ...result(), existing: true, paths: existing.paths };
    }
    const lyria = !!(opts.lyria || state.lyria || spec.music?.mode === "generated");
    state.lyria = !!lyria;
    const original = read(s.yaml);
    const previous = state.steps.workspace;
    current = "workspace";
    if (existsSync(yaml) && read(yaml) !== original) {
      check(previous && previous.outputs[0] === fileHash(yaml), "Workspace has independent edits. Reconcile reel.yaml first.");
      check(!existsSync(vo) || takeKey(parse(read(yaml))) === takeKey(spec), "New narration needs a separate revision.");
    }
    await step("workspace", hash(original), [yaml, inDir("three/index.tsx")], () => {
      if (!existsSync(yaml)) local("new");
      else if (read(yaml) !== original) atomic(yaml, original);
      check(read(yaml) === original, "Script copies differ.");
      cli("check", "--stage", "brief");
      cli("check", "--stage", "beats");
    });
    if (finished("workspace")) return result();

    current = "voice";
    if (story.missingTakes.length && (!existsSync(vo) || stages.indexOf(goal) >= stages.indexOf("foley")))
      throw Error("Review local Foley before proceeding: " + story.missingTakes.join(" / "));
    const key = takeKey(spec);
    if (state.voiceKey && state.voiceKey !== key && existsSync(vo)) throw Error("Voice differs. Create a new revision.");
    if (!existsSync(vo) && !spec.reuse_voice_from) {
      check(opts.voice, "Missing narration. Use --voice only for an authorized Gemini recording.");
      check(
        !state.pending || state.pending.name !== "voice" || opts.retry,
        "Previous voice request was interrupted. Check usage before --retry.",
      );
    }
    await step("voice", key, [vo], () => {
      if (!existsSync(vo)) {
        if (spec.reuse_voice_from) {
          const donor = join(root, "reels", "chetoori-" + valid(spec.reuse_voice_from));
          check(takeKey(parse(read(join(donor, "reel.yaml")))) === key, "Voice source no longer matches.");
          check(!lastError(donor), "Source voice timing failed.");
          for (const name of ["vo_words.json", "vo.wav"]) {
            const from = join(donor, "audio", name),
              dest = audio(name);
            if (!existsSync(dest)) copyFileSync(from, dest, constants.COPYFILE_EXCL);
            else check(fileHash(from) === fileHash(dest), "Conflicting " + name);
          }
          appendFileSync(
            inDir("assets.md"),
            "| audio/vo.wav | chetoori-" + spec.reuse_voice_from + " | reused | Same narration |\n",
          );
        } else {
          check(spec.voice.source === "tts" && opts.voice, "Cannot record without a Gemini TTS request.");
          cli("vo", "--provider", "gemini", "--local-timing");
        }
      }
      state.voiceKey = key;
    });
    if (finished("voice")) return result();
    const anchors = join(dirname(s.yaml), "anchors.json");
    await step(
      "timing",
      [key, stamp(vo), fileHash(anchors), existsSync(anchors) ? spec.beats.map((b) => b.caption_ends) : null],
      [words, timing, caps],
      () => {
        if (existsSync(anchors)) exec(["--import", "tsx", "channels/chetoori/align.mjs", id]);
        else cli("timing");
        cli("check", "--stage", "vo");
      },
    );
    if (finished("timing")) return result();
    const time = JSON.parse(read(timing)),
      timeHash = fileHash(timing);
    const channelFiles = (...names) => names.map((n) => fileHash(join(channel, n)));
    let synthesized = false;
    const synth = () => {
      if (!synthesized) local("sound", ...(lyria ? ["--lyria"] : []));
      synthesized = true;
    };
    const synthesisKey = [timeHash, spec.scene, !!spec.foley, lyria, channelFiles("sound.mjs", "foley.mjs")];
    if (lyria) {
      const repeat = state.pending?.name === "music" && state.pending.paid;
      await step("music", [spec.music, timeHash, fileHash(join(channel, "score.ts"))], [audio("lyria-bed.wav")], () => {
        const allowed = opts.lyria && (!repeat || opts.retry);
        state.pending.paid = !!(repeat || allowed);
        flush();
        cli("music", "--model", "lyria-4", ...(allowed ? [] : ["--cached-only"]));
      });
    } else if (spec.music?.mode === "none") report.push({ name: "music", action: "silent" });
    else await step("music", synthesisKey, [audio("score.wav")], synth);
    if (finished("music")) return result();

    const editPath = inDir("edit.json"),
      planPath = inDir("plan.json");
    await step(
      "edit",
      [
        spec.scene,
        spec.beats,
        spec.captions,
        !!spec.foley,
        spec.music,
        lyria,
        timeHash,
        fileHash(caps),
        channelFiles("edit.mjs", "cutaway.mjs", "name-take.mjs"),
      ],
      [editPath, planPath],
      () => local("edit", ...(lyria ? ["--lyria"] : [])),
    );
    if (finished("edit")) return result();
    const edit = JSON.parse(read(editPath)),
      plan = JSON.parse(read(planPath));
    const media = [...new Set((edit.sfx ?? []).map((c) => inDir(c.src)))];
    const fxFiles = spec.foley ? [] : media;
    await step("sound", [synthesisKey, fxFiles], [...fxFiles, inDir("assets.md")], synth);
    if (finished("sound")) return result();
    if (spec.foley) {
      const takes = spec.foley.cues.map((c) =>
        join(root, "out/foley", c.model ?? spec.foley.model ?? "stable", c.sound + "-" + (c.seed ?? spec.foley.seed ?? 38)),
      );
      await step(
        "foley",
        [
          spec.foley,
          timeHash,
          fileHash(caps),
          [...new Set(takes)].map((f) => [stamp(f + ".wav"), stamp(f + ".json")]),
          fileHash(join(root, "scripts/mix_foley.py")),
          fileHash(join(root, "src/cli/commands/foley.ts")),
          readdirSync(join(root, "scripts/foley"))
            .filter((n) => n.endsWith(".json"))
            .sort()
            .map((n) => fileHash(join(root, "scripts/foley", n))),
        ],
        [audio("ambient.wav")],
        () => cli("foley"),
      );
      // The mixer records its source in the shared log after sound synthesis.
      state.steps.sound.outputs[state.steps.sound.outputs.length - 1] = stamp(inDir("assets.md"));
      flush();
    }
    if (finished("foley")) return result();
    const soundtrack = [...media, inDir(edit.vo), ...(edit.music ? [inDir(edit.music)] : [])].map(stamp);
    if (spec.foley)
      await step("listen", [soundtrack, fileHash(editPath), fileHash(caps)], [audio("mix-preview.wav")], () =>
        cli("foley", "--preview"),
      );
    if (finished("listen")) return result();

    const art = hash([code(join(root, "src/three/chetoori")), fileHash(inDir("three/index.tsx")), timeHash, plan.scene]);
    const preview = inDir("renders/review/sheet.png");
    await step("preview", [art, plan], [preview], () => local("preview"));
    if (finished("preview")) return result();
    const frames = [];
    for (const [index, b] of plan.beats.entries()) {
      const shot = "shot_" + String(index + 1).padStart(2, "0"),
        path = inDir("renders/" + shot);
      await step("shots/" + b.id, [art, b, shot], [path], () => cli("three", "--shots", shot));
      frames.push(state.steps["shots/" + b.id]);
    }
    if (finished("shots")) return result();
    await step(
      "render",
      [
        frames,
        soundtrack,
        fileHash(editPath),
        fileHash(caps),
        code(join(root, "src/compositor")),
        fileHash(join(root, "remotion.config.ts")),
      ],
      [video],
      () => {
        cli("check");
        cli("render");
      },
    );
    if (finished("render")) return result();
    await step(
      "cover",
      [art, plan, post.image, post.title, post.coverTitle, post.prompt, channelFiles("covers.tsx", "covers.mjs")],
      [cover],
      () => local("covers"),
    );
    if (finished("cover")) return result();
    q.load();
    const audit = async () => {
      const a = await q.audit(q.items.get(id), true);
      check(a.ok, a.errors.join(" / "));
    };
    await step(
      "audit",
      [stamp(video), stamp(cover), fileHash(vo), fileHash(caps), timeHash],
      [video, cover],
      audit,
      !!q.auditFor(q.items.get(id))?.ok,
    );
    if (finished("audit")) return result();
    const release = join(output, id + " - " + post.title.join(" ").replaceAll("ِ", "") + ".mp4");
    await step(
      "package",
      [stamp(video), stamp(cover), post, s.version],
      [manifest, release, join(pub, id + ".srt"), join(pub, id + "-caption.txt"), join(pub, id + "-script.md")],
      async () => {
        local("deliver");
        q.load();
        await audit();
      },
    );
    delete state.error;
    flush();
    return { ...result(), release, qa: q.auditFor(q.items.get(id))?.ok };
  } catch (e) {
    state.error = { stage: current, reason: e.message };
    flush();
    throw Error(current + " — " + e.message);
  }
}
