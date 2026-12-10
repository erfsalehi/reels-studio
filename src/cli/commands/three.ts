import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import { ToolError, UsageError } from "../../lib/errors";
import { ffmpeg, run as runProgram } from "../../lib/ffmpeg";
import { ROOT } from "../../lib/paths";
import { measureMatteFile, subjectChecks, type MatteStats } from "../../lib/matte";
import { measurePictureFile, pictureNotes, type PictureStats } from "../../lib/picture";
import { checkFrames, formatQa } from "../../lib/qa";
import { loadReelSpec, loadTiming } from "../../lib/spec";
import { existingReel, needPositional, num, parse, show } from "../util";
import { contactSheetArgs } from "./review";
import { compositionId } from "../../three/shots";

export const summary = "render a reel's three.js shots (reels/<slug>/three/) to PNG sequences, or review stills + a contact sheet, the subject-size gate and measured picture numbers";
const usage =
  "reel three <slug> [--shots shot_01,shot_02] [--scale 1] [--gl angle]\n" +
  "       reel three <slug> --review --shots shot_01 [--frames 0,40,75] [--round N]";

/** Entry file of the reel's three.js shots. */
export function threeEntry(dir: string): string {
  for (const name of ["index.tsx", "index.ts"]) {
    const f = join(dir, "three", name);
    if (existsSync(f)) return f;
  }
  throw new UsageError(`${show(join(dir, "three", "index.tsx"))} not found: a three route needs a three/index.tsx that registers ShotCompositions (src/three)`);
}

const npx = (args: string[]) => {
  const win = process.platform === "win32";
  return runProgram("npx", win ? args.map((a) => (/[\s[\]]/.test(a) ? `"${a}"` : a)) : args, { cwd: ROOT, stream: true, shell: win });
};

/** Remotion writes frames 0-based with its own padding; the studio convention is 0001.png from 1. */
export function renumber(folder: string): number {
  const pngs = readdirSync(folder)
    .filter((f) => /^\d+\.png$/i.test(f))
    .sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));
  // two passes so a rename never lands on a name that is still waiting to move
  pngs.forEach((f, i) => renameSync(join(folder, f), join(folder, `__${i}.tmp`)));
  pngs.forEach((_, i) => renameSync(join(folder, `__${i}.tmp`), join(folder, `${String(i + 1).padStart(4, "0")}.png`)));
  return pngs.length;
}

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(
    argv,
    {
      shots: { type: "string" },
      scale: { type: "string" },
      gl: { type: "string" },
      review: { type: "boolean" },
      frames: { type: "string" },
      round: { type: "string" },
    },
    usage,
  );
  needPositional(positionals, 1, usage);
  const dir = existingReel(positionals[0]);
  const entry = relative(ROOT, threeEntry(dir)).replace(/\\/g, "/");
  const spec = loadReelSpec(dir);
  const timing = loadTiming(dir);
  const gl = values.gl ?? "angle";
  const shots = values.shots
    ? values.shots.split(",").filter(Boolean)
    : spec.beats.flatMap((b, i) => (b.route === "three" ? [`shot_${String(i + 1).padStart(2, "0")}`] : []));
  if (!shots.length) throw new UsageError("no shots: give --shots, or set route: three on beats in reel.yaml");
  const beatOf = (shot: string) => {
    const m = /^shot_(\d+)$/.exec(shot);
    const beat = m ? timing.beats[Number(m[1]) - 1] : timing.beats.find((b) => b.id === shot);
    if (!beat) throw new UsageError(`${shot}: no matching beat in timing.json`);
    return beat;
  };

  if (values.review) {
    if (values.frames !== undefined && !/^\d+(,\d+)*$/.test(values.frames)) throw new UsageError("--frames takes a comma list of 0-based shot-local frames");
    const round = num(values.round, "--round") ?? 1;
    let pass = true;
    for (const shot of shots) {
      const n = beatOf(shot).frames;
      const frames = values.frames ? values.frames.split(",").map(Number) : [0, Math.floor(n / 2), n - 1];
      const reviewDir = join(dir, "renders", shot, "review");
      mkdirSync(reviewDir, { recursive: true });
      const files: string[] = [];
      const mattes: { frame: number; stats: MatteStats }[] = [];
      const pictures: { frame: number; stats: PictureStats }[] = [];
      for (const f of frames) {
        if (f >= n) throw new UsageError(`${shot} has ${n} frames (0..${n - 1}); ${f} is out of range`);
        const out = join(reviewDir, `r${round}_${String(f + 1).padStart(4, "0")}.png`);
        const r = await npx(["remotion", "still", entry, compositionId(shot), out, `--frame=${f}`, `--gl=${gl}`, "--scale=0.5", "--log=error"]);
        if (r.code !== 0) throw new ToolError(`remotion still exited with ${r.code}`);
        files.push(out);
        pictures.push({ frame: f, stats: measurePictureFile(out) });
        // the same frame as a subject matte (src/three/matte.tsx), measured and thrown away
        const matte = join(reviewDir, `.matte_${f}.png`);
        const m = await npx(["remotion", "still", entry, compositionId(shot), matte, `--frame=${f}`, `--gl=${gl}`, "--scale=0.25", "--log=error", `--props=${JSON.stringify({ matte: true })}`]);
        if (m.code !== 0) throw new ToolError(`remotion still (matte) exited with ${m.code}`);
        mattes.push({ frame: f, stats: measureMatteFile(matte) });
        rmSync(matte, { force: true });
      }
      const sheet = join(reviewDir, `r${round}_sheet.png`);
      await ffmpeg(contactSheetArgs(files, sheet));
      console.log(show(sheet));
      const result = formatQa(subjectChecks(mattes));
      for (const l of result.lines.slice(0, -1)) console.log(l);
      // measured, never a gate: hand these lines to the critic with the sheet
      for (const l of pictureNotes(pictures)) console.log(l);
      pass &&= result.ok;
    }
    return pass ? 0 : 1;
  }

  let ok = true;
  for (const shot of shots) {
    const beat = beatOf(shot);
    const folder = join(dir, "renders", shot);
    mkdirSync(folder, { recursive: true });
    // stale frames from an earlier, longer render would otherwise survive and break the count
    for (const f of readdirSync(folder)) if (/\.png$/i.test(f)) rmSync(join(folder, f));
    const args = ["remotion", "render", entry, compositionId(shot), folder, "--sequence", "--image-format=png", "--image-sequence-pattern=[frame].[ext]", `--gl=${gl}`];
    if (values.scale) args.push(`--scale=${values.scale}`);
    console.log(`[three] ${shot} (${beat.id}, ${beat.frames} frames) -> ${show(folder)}`);
    const r = await npx(args);
    if (r.code !== 0) throw new ToolError(`remotion render exited with ${r.code} for ${shot}`);
    renumber(folder);
    const result = formatQa(await checkFrames(folder, { expectFrames: beat.frames }));
    for (const l of result.lines) console.log(l);
    ok &&= result.ok || !!values.scale; // a scaled draft fails the size check on purpose
  }
  return ok ? 0 : 1;
}
