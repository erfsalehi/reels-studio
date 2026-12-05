import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { UsageError } from "../../lib/errors";
import { blenderLibDir } from "../../lib/paths";
import { checkFrames, formatQa } from "../../lib/qa";
import { loadTiming } from "../../lib/spec";
import type { Timing } from "../../schema";
import { existingReel, needPositional, parse, resolveIn, show } from "../util";
import { launchBlender } from "./blender";

export const summary = "render Blender scenes to PNG sequences in renders/<scene>/ and QA each one";
const usage = "reel shots <slug> --blend <file> [--scenes a,b] [--quality final|review]";

/** Scene folders under renders/ that got new PNGs since `since` (ms). */
function freshSceneFolders(dir: string, since: number): string[] {
  const renders = join(dir, "renders");
  if (!existsSync(renders)) return [];
  return readdirSync(renders).filter((name) => {
    const folder = join(renders, name);
    if (!statSync(folder).isDirectory()) return false;
    return readdirSync(folder).some((f) => f.toLowerCase().endsWith(".png") && statSync(join(folder, f)).mtimeMs >= since);
  });
}

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(argv, { blend: { type: "string" }, scenes: { type: "string" }, quality: { type: "string" } }, usage);
  needPositional(positionals, 1, usage);
  if (!values.blend) throw new UsageError(`--blend is required\nusage: ${usage}`);
  const quality = values.quality ?? "final";
  if (quality !== "final" && quality !== "review") throw new UsageError("--quality is final or review");
  const dir = existingReel(positionals[0]);
  const blend = resolveIn(dir, values.blend);
  const args = ["--blend", blend, "--quality", quality];
  if (values.scenes) args.push("--scenes", values.scenes);

  const started = Date.now() - 1000;
  const code = await launchBlender(dir, join(blenderLibDir(), "tools", "render_shots.py"), args);
  if (code !== 0) {
    console.error(`[shots] Blender exited with ${code}`);
    return code;
  }

  const scenes = values.scenes ? values.scenes.split(",").filter(Boolean) : freshSceneFolders(dir, started);
  let timing: Timing | undefined;
  if (existsSync(join(dir, "timing.json"))) timing = loadTiming(dir);
  let ok = true;
  for (const scene of scenes) {
    const folder = join(dir, "renders", scene);
    // A scene must render exactly its beat's frames: matched by beat id, or shot_NN = the Nth beat
    // (the reelkit convention, see blender/reelkit/timing.py).
    const nth = /^shot_(\d+)$/.exec(scene);
    const beat = timing?.beats.find((b) => b.id === scene) ?? (nth ? timing?.beats[Number(nth[1]) - 1] : undefined);
    console.log(`[shots] QA ${show(folder)}`);
    const result = formatQa(await checkFrames(folder, { expectFrames: beat?.frames }));
    for (const l of result.lines) console.log(l);
    ok &&= result.ok;
  }
  if (!scenes.length) console.log("[shots] no rendered scene folders found to check");
  return ok ? 0 : 1;
}
