import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { HEIGHT, SAFE, WIDTH } from "../../schema";
import { ToolError, UsageError } from "../../lib/errors";
import { ffmpeg } from "../../lib/ffmpeg";
import { blenderLibDir } from "../../lib/paths";
import { existingReel, needPositional, num, parse, resolveIn, show } from "../util";
import { launchBlender } from "./blender";

export const summary = "render review frames of a Blender scene and build one contact sheet with safe zones";
const usage = "reel review <slug> --blend <file> --scene <name> [--frames 1,45,90] [--round N] [--pct 50]";

const SHEET_HEIGHT = 960;

/** ffmpeg args: each frame scaled to one height with the safe zone drawn on it, side by side. */
export function contactSheetArgs(files: string[], out: string): string[] {
  const box = [
    `x=iw*${SAFE.x0}/${WIDTH}`,
    `y=ih*${SAFE.y0}/${HEIGHT}`,
    `w=iw*${SAFE.x1 - SAFE.x0}/${WIDTH}`,
    `h=ih*${SAFE.y1 - SAFE.y0}/${HEIGHT}`,
    "color=red@0.8",
    "t=3",
  ].join(":");
  const chains = files.map((_, i) => `[${i}:v]scale=-2:${SHEET_HEIGHT},drawbox=${box}[v${i}]`);
  const stack = files.length > 1 ? `;${files.map((_, i) => `[v${i}]`).join("")}hstack=inputs=${files.length}[out]` : "";
  const graph = chains.join(";") + stack;
  const last = files.length > 1 ? "[out]" : "[v0]";
  return [...files.flatMap((f) => ["-i", f]), "-filter_complex", graph, "-map", last, "-frames:v", "1", out];
}

/** The `REVIEW_JSON {...}` line the review script prints. */
export function parseReviewLine(line: string): string[] | undefined {
  const m = /^REVIEW_JSON\s+(\{.*\})\s*$/.exec(line.trim());
  if (!m) return undefined;
  const data = JSON.parse(m[1]) as { files?: unknown };
  if (!Array.isArray(data.files) || !data.files.every((f) => typeof f === "string")) throw new ToolError(`bad REVIEW_JSON line: ${line}`);
  return data.files as string[];
}

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(
    argv,
    { blend: { type: "string" }, scene: { type: "string" }, frames: { type: "string" }, round: { type: "string" }, pct: { type: "string" } },
    usage,
  );
  needPositional(positionals, 1, usage);
  if (!values.blend || !values.scene) throw new UsageError(`--blend and --scene are required\nusage: ${usage}`);
  if (values.frames !== undefined && !/^\d+(,\d+)*$/.test(values.frames)) throw new UsageError("--frames takes a comma list of frame numbers, e.g. 1,45,90");
  const dir = existingReel(positionals[0]);
  const round = num(values.round, "--round") ?? 1;
  const pct = num(values.pct, "--pct") ?? 50;
  const blend = resolveIn(dir, values.blend);

  let files: string[] | undefined;
  let parseError: unknown;
  const code = await launchBlender(
    dir,
    join(blenderLibDir(), "tools", "review_render.py"),
    ["--blend", blend, "--scene", values.scene, "--frames", values.frames ?? "auto", "--round", String(round), "--pct", String(pct)],
    (line) => {
      // Runs inside the child's stdout listener: a throw here would be an uncaught exception.
      try {
        files = parseReviewLine(line) ?? files;
      } catch (e) {
        parseError ??= e instanceof ToolError ? e : new ToolError(`bad REVIEW_JSON line: ${line}`);
      }
    },
  );
  if (parseError) throw parseError;
  if (code !== 0) {
    console.error(`[review] Blender exited with ${code}`);
    return code;
  }
  if (!files?.length) throw new ToolError("the review script printed no REVIEW_JSON line with rendered files");
  const sheet = join(dir, "renders", values.scene, "review", `r${round}_sheet.png`);
  mkdirSync(dirname(sheet), { recursive: true });
  await ffmpeg(contactSheetArgs(files.map((f) => resolveIn(dir, f)), sheet));
  console.log(show(sheet));
  return 0;
}
