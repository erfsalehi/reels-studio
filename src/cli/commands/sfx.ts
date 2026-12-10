import { existsSync } from "node:fs";
import { relative, resolve } from "node:path";
import { generatedSfx } from "../../lib/edit";
import { SFX_MODEL, SoundJobs, elevenKey, soundEffect, type FetchFn, type SoundJob } from "../../lib/elevenlabs";
import { SpecError, UsageError } from "../../lib/errors";
import { duration, toWav48 } from "../../lib/ffmpeg";
import { formatIssues, readJson } from "../../lib/spec";
import { existingReel, logAsset, num, parse, resolveIn, show, today } from "../util";

export const summary = "generate sound effects with ElevenLabs when ELEVENLABS_API_KEY is set (a reel's audio/sfx/jobs.json, or --text); without the key a reel keeps its current sounds";
const usage = 'reel sfx <slug> [--jobs audio/sfx/jobs.json] [--force]   |   reel sfx --text "..." -o <path.wav> [--seconds N] [--influence 0..1] [--loop]';

export async function run(argv: string[], fetchFn?: FetchFn, key?: string): Promise<number> {
  const { values, positionals } = parse(
    argv,
    {
      jobs: { type: "string" },
      force: { type: "boolean" },
      text: { type: "string" },
      out: { type: "string", short: "o" },
      seconds: { type: "string" },
      influence: { type: "string" },
      loop: { type: "boolean" },
      model: { type: "string" },
    },
    usage,
  );
  const model = values.model ?? SFX_MODEL;
  let dir: string | undefined;
  let jobs: { job: SoundJob; out: string }[];
  if (values.text !== undefined) {
    if (positionals.length || !values.out) throw new UsageError(`usage: ${usage}`);
    const parsed = SoundJobs.safeParse([{ out: values.out, text: values.text, seconds: num(values.seconds, "--seconds"), influence: num(values.influence, "--influence"), loop: values.loop }]);
    if (!parsed.success) throw new UsageError(formatIssues(parsed.error));
    jobs = [{ job: parsed.data[0], out: resolve(values.out) }];
  } else {
    if (positionals.length !== 1) throw new UsageError(`usage: ${usage}`);
    dir = existingReel(positionals[0]);
    const file = resolveIn(dir, values.jobs ?? "audio/sfx/jobs.json");
    if (!existsSync(file)) throw new SpecError(`${show(file)} does not exist: write the sounds as [{ "out": "audio/sfx/hit.wav", "text": "…", "seconds": 1 }]`);
    const parsed = SoundJobs.safeParse(readJson(file));
    if (!parsed.success) throw new SpecError(`${show(file)} is invalid: ${formatIssues(parsed.error)}`);
    // The generated version goes beside the sound the edit names, in eleven/, and the render prefers it.
    // Without a key nothing is made and the reel plays the files it already has.
    if (!(key ?? elevenKey())) {
      console.log(`[sfx] ELEVENLABS_API_KEY is not set: keeping the current sounds (${parsed.data.length} listed in ${show(file)})`);
      return 0;
    }
    const reel = dir;
    jobs = parsed.data.map((job) => ({ job, out: resolveIn(reel, generatedSfx(job.out)) }));
  }
  const todo = jobs.filter((j) => values.force || !existsSync(j.out));
  const skipped = jobs.length - todo.length;
  console.log(`[sfx] ${todo.length} sound(s) with ${model}${skipped ? `, ${skipped} already exist (--force to redo)` : ""}`);

  let failed = 0;
  for (const j of todo) {
    try {
      const { out: _out, ...req } = j.job;
      await toWav48(await soundEffect({ ...req, model }, key, fetchFn), j.out);
      if (dir) logAsset(dir, [relative(dir, j.out).split("\\").join("/"), `ElevenLabs sound effects ${model}`, "generated", `"${j.job.text}", ${today()}`]);
      console.log(`[sfx] ${show(j.out)}  (${(await duration(j.out)).toFixed(2)}s)`);
    } catch (e) {
      failed++;
      console.error(`[sfx] FAILED ${show(j.out)}: ${(e as Error).message}`);
    }
  }
  return failed ? 1 : 0;
}
