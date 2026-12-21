import { parseArgs } from "node:util";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { parse } from "yaml";
import { execFileSync } from "node:child_process";
import { account, root, channel } from "./catalog.mjs";
import { template, assess, saveDraft, scenes, check, valid, read, hash, source, atomic } from "./author.mjs";
import { ReelSpec } from "../../../src/schema/reel.ts";
import { RULES } from "../../../src/schema/constants.ts";
import { cutawayEdit } from "../cutaway.mjs";
import { scriptWords, computeTiming } from "../../../src/lib/timing.ts";
import { readWav } from "../../../src/lib/splice.ts";
import { describe, prepare, stages, execute } from "./production.mjs";

const tools = {
  tools: "Discover stages, assets, defaults and operating boundaries.",
  list: "List ideas, scripts, drafts, publication state and recorded metrics.",
  "brief [id]": "Read a selected story or brief.",
  "template ID [--from SOURCE]":
    "Return JSON for a fresh script or revision. Use the same ID to export an unfinished script with its version.",
  "check FILE": "Check script budget, timing anchors, camera, props and cover. Accepts JSON/YAML or - for stdin.",
  "board FILE": "Render captioned Three.js storyboard stills from estimated timings before recording or saving.",
  "save FILE": "Validate and store the script and Instagram copy. Existing unfinished drafts require the exported version.",
  "inspect ID": "Read next step, stops, audio, stage checkpoints, audit and file paths.",
  "anchors ID [--apply FILE]": "Export editable local caption-group times in seconds. Apply after listening, then resume at timing.",
  "prepare ID [--through STAGE] [--voice] [--lyria] [--retry]":
    "Build or resume locally, up to package by default. Temporary failures keep previous stage receipts.",
  "review ID [--beat NAME]": "Make a contact sheet from the actual MP4 and return timecodes, captioned video and voice checks.",
  "audit ID": "Recheck delivery picture, audio, caption timing and cover.",
  "handoff ID --account halachi.farsi --confirm [--when ISO]":
    "After explicit user authorization, approve this exact version in the local queue. A scheduled job still needs a publisher.",
  "claim [ID]": "Claim only a due approved item. Receive a verified local copy with lease.",
  "verify ID LEASE": "Recheck files immediately before an authorized upload.",
  "posted ID LEASE URL": "Record the verified link after confirming publication on the profile.",
  "issue ID LEASE REASON": "Stop an uncertain upload pending reconciliation.",
  "stats ID FILE": "Record verified metrics for a published reel, from JSON or YAML.",
};
export const commands = new Set([
  "board",
  "tools",
  "list",
  "template",
  "check",
  "save",
  "inspect",
  "anchors",
  "prepare",
  "review",
  "handoff",
  "stats",
]);
const input = (file) => parse(file === "-" ? readFileSync(0, "utf8") : read(file));
const optionsFor = {
  template: { from: { type: "string" } },
  prepare: { voice: { type: "boolean" }, lyria: { type: "boolean" }, through: { type: "string" }, retry: { type: "boolean" } },
  review: { beat: { type: "string" } },
  anchors: { apply: { type: "string" } },
  handoff: { account: { type: "string" }, confirm: { type: "boolean" }, when: { type: "string" } },
};
export function roughBoard(draft) {
  const report = assess(draft);
  check(report.ok, report.failures.join(" / "));
  const spec = ReelSpec.parse(draft.spec);
  const rate = RULES.wordsPerSecond;
  const { timing, captions } = computeTiming(
    spec,
    scriptWords(spec).map(({ text }, i) => ({ text, start: i / rate, end: (i + 0.91) / rate })),
  );
  const beats = draft.spec.beats.map(({ id, view, blocking, items }, i) => {
    const beat = timing.beats[i];
    return {
      id,
      view,
      blocking,
      items,
      words: captions.slice(...beat.words).map((w) => Math.round(w.start * timing.fps) - beat.start_frame),
    };
  });
  const overlays = [];
  cutawayEdit(spec.scene, beats, overlays, timing, captions, draft.spec);
  return { timing, plan: { scene: spec.scene, beats }, overlays };
}
function sheet(job, beat) {
  check(job?.paths?.video && job.time, "Render the episode before reviewing the final cut.");
  const timing = JSON.parse(read(job.time));
  const rows = timing.beats.filter((b) => !beat || b.id === beat);
  check(rows.length, "No such beat");
  const taken = rows.flatMap((b) =>
    (beat ? [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] : [0, 0.5, 1]).map((u) => {
      const frame = b.start_frame + Math.round(u * (b.frames - 1));
      return { id: b.id, frame, seconds: +(frame / timing.fps).toFixed(3) };
    }),
  );
  const picks = [...new Map(taken.map((x) => [x.frame, x])).values()];
  const columns = beat ? 3 : 6,
    width = beat ? 326 : 196;
  const dir = join(job.dir, "renders", "review");
  mkdirSync(dir, { recursive: true });
  check(!beat || /^[a-z0-9][a-z0-9_-]*$/.test(beat), "Invalid beat ID.");
  const path = join(dir, beat ? "review-" + beat + ".jpg" : "final.jpg");
  const select = picks.map(({ frame }) => "eq(n," + frame + ")").join("+");
  execFileSync("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    "-y",
    "-threads",
    "1",
    "-filter_threads",
    "1",
    "-i",
    job.paths.video,
    "-an",
    "-vf",
    "select='" +
      select +
      "',scale=" +
      width +
      ":-2,tile=" +
      columns +
      "x" +
      Math.ceil(picks.length / columns) +
      ":padding=2:color=#13232d",
    "-frames:v",
    "1",
    "-threads",
    "1",
    "-q:v",
    "2",
    path,
  ]);
  check(existsSync(path), "Contact sheet failed.");
  return { path, columns, picks };
}
export async function tool(q, command, args) {
  const { values, positionals } = parseArgs({ args, options: optionsFor[command] ?? {}, allowPositionals: true, strict: true });
  const [id, file] = positionals;
  check(
    positionals.length === (["tools", "list"].includes(command) ? 0 : command === "stats" ? 2 : 1),
    "Check the arguments in halachi tools.",
  );
  if (command === "tools")
    return {
      account,
      cli: "node reel.mjs halachi",
      tools,
      stages,
      graphics: scenes(),
      guides: [join(channel, "channel.md"), join(root, "docs/HALACHI.md")],
      defaults: {
        renderWorkers: 1,
        tts: "Gemini with local timing, --voice only when needed",
        music: "local or cached. --lyria enables billing",
        effects: "reel foley --list",
        publish: "Only on user request. The CLI does not post remotely.",
      },
      related: [
        "reel foley --list",
        "reel foley --generate NAME",
        "reel foley SLUG --audition",
        "reel foley SLUG --preview",
        "reel foley SLUG --remix",
        "reel vo SLUG --dry-run",
        "reel music SLUG --model lyria-4 --dry-run",
      ],
    };
  if (command === "list") {
    const rows = q
      .list()
      .map(({ id, title, state, group, seconds, qa, stats, link, chosen }) => ({
        id,
        title,
        state,
        group,
        seconds,
        qa: qa?.ok,
        stats,
        link,
        chosen,
      }));
    const used = new Set(rows.map((r) => r.id));
    let n = Math.max(0, ...rows.map((r) => Number(r.id) || 0)) + 1;
    while (n <= 999 && (used.has(String(n)) || existsSync(join(root, "reels", "chetoori-" + n)))) n++;
    return { account, nextId: n <= 999 ? String(n).padStart(2, "0") : null, rows };
  }
  if (command === "template") return template(id, values.from);
  if (command === "check") return assess(input(id));
  if (command === "board") {
    const draft = input(id),
      proof = roughBoard(draft);
    const dir = join(root, "out/chetoori/.halachi/boards", draft.id);
    mkdirSync(dir, { recursive: true });
    atomic(join(dir, "input.json"), JSON.stringify(proof));
    execute(["channels/chetoori/preview.mjs", draft.id, "--rough"]);
    return {
      estimated: true,
      seconds: proof.timing.total_s,
      path: join(dir, "sheet.png"),
      beats: proof.timing.beats.map((b) => b.id),
    };
  }
  if (command === "save") return saveDraft(input(id), q);
  if (command === "inspect") return describe(q, id);
  if (command === "prepare") return prepare(q, id, values);
  const job = q.items.get(valid(id));
  check(job, "Unknown episode");
  if (command === "anchors") {
    const { spec, yaml } = source(id),
      take = join(job.dir, "audio/vo.wav"),
      path = join(dirname(yaml), "anchors.json");
    const sha256 = hash(readFileSync(take));
    const raw = JSON.parse(read(join(job.dir, "audio/vo_words.json")));
    const phrases = {},
      text = {};
    let cursor = 0;
    for (const b of spec.beats) {
      const tokens = scriptWords({ beats: [b] }).map((w) => w.text);
      check(b.caption_ends?.at(-1) === tokens.length, "Supply caption_ends for " + b.id);
      let start = 0;
      text[b.id] = [];
      phrases[b.id] = [];
      for (const stop of b.caption_ends) {
        text[b.id].push(tokens.slice(start, stop).join(" "));
        phrases[b.id].push(raw[cursor + start].start);
        start = stop;
      }
      cursor += tokens.length;
      phrases[b.id].push(raw[cursor - 1].end);
    }
    check(cursor === raw.length, "Check the script against the recording.");
    if (!values.apply) return { sha256, phrases, text, take };
    check(
      q.row(id).state === "draft" && !job.hasVideo && dirname(yaml) !== job.dir,
      "Only an unfinished archived take can be retimed.",
    );
    const data = input(values.apply);
    check(data.sha256 === sha256, "Wrong voice take.");
    let end = 0;
    for (const [key, expected] of Object.entries(phrases)) {
      const times = data.phrases[key];
      check(
        Array.isArray(times) &&
          times.length === expected.length &&
          times[0] >= end &&
          times.every((n, i) => Number.isFinite(n) && (!i || n > times[i - 1])),
        "Check times at " + key,
      );
      end = times.at(-1);
    }
    const { samples, rate } = readWav(take);
    check(end <= samples.length / rate + 0.01, "Caption times exceed the recording.");
    atomic(path, JSON.stringify({ sha256, phrases: data.phrases }, null, 2) + "\n");
    return { id, path, next: "prepare " + id + " --through timing" };
  }
  if (command === "review") {
    const qa = job.ready ? await q.audit(job) : null;
    return {
      id,
      video: job.paths.video,
      cover: job.paths.cover,
      voice: job.audio,
      script: job.script,
      caption: q.row(id).caption,
      qa,
      ...sheet(job, values.beat),
    };
  }
  if (command === "stats") {
    const stats = input(file);
    check(
      Object.keys(stats).every((k) => ["views", "likes", "comments", "saves", "shares", "follows"].includes(k)),
      "Unknown metric.",
    );
    q.change(id, "stats", { ...stats, revision: q.row(id).revision });
    return { id, metrics: JSON.parse(q.row(id).stats) };
  }
  if (command === "handoff") {
    check(values.account === account && values.confirm, "Pass the exact authorized account and --confirm.");
    const row = q.row(id);
    check(row.state === "draft" && job.ready, "Select a ready draft.");
    const qa = await q.audit(job);
    check(qa.ok && (!job.signature || job.signature === qa.videoHash), "Resolve failed checks before handoff.");
    const when = values.when ? Date.parse(values.when) : "now";
    if (values.when) check(Number.isFinite(when) && /(Z|[+-]\d\d:\d\d)$/.test(values.when), "Use ISO time with a zone.");
    q.change(id, "approve", { revision: row.revision, confirm: true, account, rev: qa.rev, caption: row.caption, when });
    return {
      id,
      account,
      state: q.row(id).state,
      when,
      caption: row.caption,
      paths: job.paths,
      next: "claim " + id,
      remotePosted: false,
    };
  }
  throw Error("Unknown tool");
}
