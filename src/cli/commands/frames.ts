import { existsSync } from "node:fs";
import { extname, join, relative } from "node:path";
import type { ReelSpec, StylePack } from "../../schema";
import { modelDefaults } from "../../lib/env";
import { SpecError } from "../../lib/errors";
import { OpenRouter } from "../../lib/openrouter";
import { ImageJobs, buildImagePrompt, type ImageJob } from "../../lib/prompts";
import { formatIssues, loadReelSpec, loadStylePack, readJson, reelYamlPath } from "../../lib/spec";
import { existingReel, logAsset, needPositional, num, parse, resolveIn, show, today } from "../util";

export const summary = "generate a reel's image jobs (frames/jobs.json) in parallel";
const usage = "reel frames <slug> [--jobs frames/jobs.json] [--force] [--workers 4]";

const IMAGE_EXTS = [".png", ".jpg", ".jpeg", ".webp"];

/** Job paths are reel-relative; legacy job files wrote them from the repo root (reels/<slug>/...). */
export function jobPath(dir: string, slug: string, p: string): string {
  const legacy = `reels/${slug}/`;
  const rel = p.split("\\").join("/");
  return rel.startsWith(legacy) ? join(dir, rel.slice(legacy.length)) : resolveIn(dir, p);
}

/** The output, or a sibling with another image extension (the model picks the format). */
export function outputExists(out: string): boolean {
  const stem = out.slice(0, out.length - extname(out).length);
  return [out, ...IMAGE_EXTS.map((e) => stem + e)].some((p) => existsSync(p));
}

/** Run tasks with at most `workers` in flight; a failing task never stops the others. Returns the failure count. */
export async function pool<T>(items: T[], workers: number, task: (item: T) => Promise<void>): Promise<number> {
  let next = 0;
  let failed = 0;
  const lane = async () => {
    while (next < items.length) {
      const item = items[next++];
      try {
        await task(item);
      } catch {
        failed++;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(workers, items.length)) }, lane));
  return failed;
}

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(argv, { jobs: { type: "string" }, force: { type: "boolean" }, workers: { type: "string" } }, usage);
  needPositional(positionals, 1, usage);
  const slug = positionals[0];
  const dir = existingReel(slug);
  const jobsFile = resolveIn(dir, values.jobs ?? "frames/jobs.json");
  const parsed = ImageJobs.safeParse(readJson(jobsFile));
  if (!parsed.success) throw new SpecError(`${show(jobsFile)} is invalid: ${formatIssues(parsed.error)}`);

  let spec: ReelSpec | undefined;
  let style: StylePack | undefined;
  if (existsSync(reelYamlPath(dir))) {
    spec = loadReelSpec(dir);
    style = loadStylePack(spec.style);
  }

  const d = modelDefaults();
  const jobs = parsed.data.map((job: ImageJob) => {
    const built = buildImagePrompt(job, spec, style);
    return {
      job,
      out: jobPath(dir, slug, job.out),
      prompt: built.prompt,
      refs: built.refs.map((r) => jobPath(dir, slug, r)),
      model: job.model ?? d.imageModel,
    };
  });
  const todo = jobs.filter((j) => values.force || !outputExists(j.out));
  const skipped = jobs.length - todo.length;
  const workers = Math.max(1, num(values.workers, "--workers") ?? 4);
  console.log(`[frames] ${todo.length} image(s), ${workers} at a time${skipped ? `, ${skipped} already exist (--force to redo)` : ""}`);

  const api = client ?? new OpenRouter();
  const failed = await pool(todo, workers, async (j) => {
    try {
      const missing = j.refs.filter((r) => !existsSync(r));
      if (missing.length) throw new SpecError(`reference image(s) not found: ${missing.map(show).join(", ")}`);
      const res = await api.image({
        prompt: j.prompt,
        out: j.out,
        model: j.model,
        aspect: j.job.aspect ?? d.imageAspect,
        resolution: j.job.resolution ?? d.imageResolution,
        refs: j.refs,
      });
      for (const f of res.files) {
        logAsset(dir, [relative(dir, f).split("\\").join("/"), `OpenRouter ${j.model} (generated)`, "generated for this reel", today()]);
      }
      console.log(`[frames] ${res.files.map(show).join(", ")}${res.cost !== null ? `  ($${res.cost.toFixed(4)})` : ""}`);
    } catch (e) {
      console.error(`[frames] FAILED ${show(j.out)}: ${(e as Error).message}`);
      throw e;
    }
  });
  console.log(`[frames] done: ${todo.length - failed} ok, ${failed} failed${skipped ? `, ${skipped} skipped` : ""}`);
  return failed ? 1 : 0;
}
