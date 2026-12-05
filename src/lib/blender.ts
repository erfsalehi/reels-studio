import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ToolError } from "./errors";
import { blenderLibDir } from "./paths";

export interface FindBlenderDeps {
  env?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  exists?: (p: string) => boolean;
  listDir?: (p: string) => string[];
}

export const MAC_BLENDER = "/Applications/Blender.app/Contents/MacOS/Blender";
export const WIN_BLENDER_ROOT = "C:/Program Files/Blender Foundation";

/** Compare "Blender 4.5" vs "Blender 5.3" by their numeric parts. */
const versionKey = (name: string) => (name.match(/\d+/g) ?? []).map(Number);
const newerFirst = (a: string, b: string) => {
  const ka = versionKey(a);
  const kb = versionKey(b);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (kb[i] ?? 0) - (ka[i] ?? 0);
    if (d) return d;
  }
  return 0;
};

/** BLENDER_EXE, then `blender` on PATH, then the usual install location for the OS. */
export function findBlender(deps: FindBlenderDeps = {}): string {
  const env = deps.env ?? process.env;
  const platform = deps.platform ?? process.platform;
  const exists = deps.exists ?? existsSync;
  const listDir = deps.listDir ?? ((p: string) => (existsSync(p) ? readdirSync(p) : []));

  if (env.BLENDER_EXE) {
    if (exists(env.BLENDER_EXE)) return env.BLENDER_EXE;
    throw new ToolError(`BLENDER_EXE is set to ${env.BLENDER_EXE}, which does not exist`);
  }
  const exe = platform === "win32" ? "blender.exe" : "blender";
  for (const dir of (env.PATH ?? env.Path ?? "").split(platform === "win32" ? ";" : ":")) {
    if (dir && exists(join(dir, exe))) return join(dir, exe);
  }
  if (platform === "darwin" && exists(MAC_BLENDER)) return MAC_BLENDER;
  if (platform === "win32") {
    const versions = listDir(WIN_BLENDER_ROOT)
      .filter((d) => /^Blender/i.test(d))
      .sort(newerFirst);
    for (const v of versions) {
      const candidate = `${WIN_BLENDER_ROOT}/${v}/blender.exe`;
      if (exists(candidate)) return candidate;
    }
  }
  throw new ToolError("Blender not found. Install it, put `blender` on PATH, or set BLENDER_EXE to the executable.");
}

export interface BlenderArgs {
  /** Python script to run, absolute. */
  script: string;
  reelDir: string;
  /** Extra arguments for the script, after `--reel <dir>`. */
  args?: string[];
  /** Folder put first on Blender Python's sys.path (the shared reelkit library). */
  libDir?: string;
}

/** Background Blender that fails (exit 1) on a Python error and can import the shared library. */
export function blenderArgs({ script, reelDir, args = [], libDir = blenderLibDir() }: BlenderArgs): string[] {
  // JSON string syntax is also a valid Python string literal, so any path survives quoting.
  return [
    "-b",
    "--factory-startup",
    "--python-exit-code",
    "1",
    "--python-expr",
    `import sys; sys.path.insert(0, ${JSON.stringify(libDir)})`,
    "--python",
    script,
    "--",
    "--reel",
    reelDir,
    ...args,
  ];
}
