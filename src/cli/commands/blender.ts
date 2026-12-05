import { existsSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { blenderArgs, findBlender } from "../../lib/blender";
import { UsageError } from "../../lib/errors";
import { run as runProgram } from "../../lib/ffmpeg";
import { ROOT } from "../../lib/paths";
import { loadReelSpec, reelYamlPath, resolvedStyle } from "../../lib/spec";
import { existingReel, show } from "../util";

export const summary = "run a Python script in background Blender with the reel's style and the shared library";
const usage = "reel blender <slug> <script.py> [-- script args]";

/** A script path relative to the reel folder or the repo root. */
export function findScript(dir: string, script: string): string {
  if (isAbsolute(script)) {
    if (existsSync(script)) return script;
  } else {
    for (const base of [dir, ROOT]) if (existsSync(join(base, script))) return join(base, script);
  }
  throw new UsageError(`script ${script} not found in the reel folder or the repo root`);
}

/** Blender has no YAML parser, so the reel's resolved style pack is handed over as reels/<slug>/style.json. */
export function writeStyleJson(dir: string): string | undefined {
  if (!existsSync(reelYamlPath(dir))) return undefined;
  const file = join(dir, "style.json");
  writeFileSync(file, `${JSON.stringify(resolvedStyle(loadReelSpec(dir)), null, 2)}\n`, "utf-8");
  return file;
}

/** Run a script in background Blender, streaming its output. Returns Blender's exit code. */
export async function launchBlender(dir: string, script: string, args: string[], onLine?: (line: string) => void): Promise<number> {
  const exe = findBlender();
  const styleFile = writeStyleJson(dir);
  if (!styleFile) console.log("[blender] legacy reel (no reel.yaml): no style.json written");
  const r = await runProgram(exe, blenderArgs({ script, reelDir: dir, args }), { cwd: dir, stream: true, onLine });
  return r.code;
}

export async function run(argv: string[]): Promise<number> {
  const sep = argv.indexOf("--");
  const own = sep >= 0 ? argv.slice(0, sep) : argv;
  const extra = sep >= 0 ? argv.slice(sep + 1) : [];
  if (own.length !== 2 || own.some((a) => a.startsWith("-"))) throw new UsageError(`usage: ${usage}`);
  const dir = existingReel(own[0]);
  const script = findScript(dir, own[1]);
  console.log(`[blender] ${show(script)}`);
  const code = await launchBlender(dir, script, extra);
  if (code !== 0) console.error(`[blender] exited with ${code}`);
  return code;
}
