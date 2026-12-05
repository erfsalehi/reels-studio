import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { parseArgs, type ParseArgsConfig } from "node:util";
import { SLUG, type Timing } from "../schema";
import { UsageError } from "../lib/errors";
import { ROOT, reelDir } from "../lib/paths";

export type Options = NonNullable<ParseArgsConfig["options"]>;

/** node:util parseArgs that reports problems as UsageError (exit 2). */
export function parse<O extends Options>(argv: string[], options: O, usage: string) {
  try {
    return parseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (e) {
    throw new UsageError(`${(e as Error).message}\nusage: ${usage}`);
  }
}

export function needPositional(positionals: string[], count: number, usage: string): void {
  if (positionals.length < count) throw new UsageError(`usage: ${usage}`);
  if (positionals.length > count) throw new UsageError(`unexpected argument "${positionals[count]}"\nusage: ${usage}`);
}

export function num(value: string | undefined, flag: string): number | undefined {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isFinite(n)) throw new UsageError(`${flag} needs a number, got "${value}"`);
  return n;
}

export function validSlug(slug: string): string {
  if (!SLUG.test(slug)) throw new UsageError(`invalid slug "${slug}": use 2-61 lowercase letters, digits and dashes`);
  return slug;
}

/** The folder of an existing reel. */
export function existingReel(slug: string): string {
  validSlug(slug);
  const dir = reelDir(slug);
  if (!existsSync(dir)) throw new UsageError(`no reel "${slug}" (${dir} does not exist)`);
  return dir;
}

/**
 * A path given on the command line or in a job file: absolute, an existing reel-relative or
 * repo-relative file, else reel-relative (outputs that do not exist yet).
 */
export function resolveIn(dir: string, p: string): string {
  if (isAbsolute(p)) return p;
  const inReel = join(dir, p);
  if (existsSync(inReel)) return inReel;
  const inRoot = join(ROOT, p);
  return existsSync(inRoot) ? inRoot : inReel;
}

/** Paths in output: relative to the repo when inside it. */
export const show = (p: string): string => {
  const r = relative(ROOT, p);
  return r && !r.startsWith("..") && !isAbsolute(r) ? r.split("\\").join("/") : p;
};

export const today = () => new Date().toISOString().slice(0, 10);

/** Append a row to the reel's assets.md (creating the table if needed). */
export function logAsset(dir: string, cells: [asset: string, source: string, licence: string, notes: string]): void {
  const file = join(dir, "assets.md");
  const header = "| Asset | Source | Licence | Notes |\n|---|---|---|---|\n";
  const existing = existsSync(file) ? readFileSync(file, "utf-8") : "";
  const row = `| ${cells.map((c) => c.replace(/\|/g, "/")).join(" | ")} |\n`;
  const prefix = existing ? (existing.endsWith("\n") ? "" : "\n") : header;
  appendFileSync(file, prefix + row, "utf-8");
}

export function beatTable(timing: Timing): string[] {
  const lines = [`${"beat".padEnd(12)} ${"start".padStart(7)} ${"end".padStart(7)} ${"secs".padStart(6)} ${"frames".padStart(6)}`];
  for (const b of timing.beats) {
    lines.push(
      `${b.id.padEnd(12)} ${b.start_s.toFixed(2).padStart(7)} ${b.end_s.toFixed(2).padStart(7)} ${(b.frames / timing.fps).toFixed(2).padStart(6)} ${String(b.frames).padStart(6)}`,
    );
  }
  lines.push(`${"total".padEnd(12)} ${"".padStart(7)} ${timing.total_s.toFixed(2).padStart(7)} ${timing.total_s.toFixed(2).padStart(6)} ${String(timing.total_frames).padStart(6)}`);
  return lines;
}
