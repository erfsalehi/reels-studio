import { existsSync, mkdirSync, mkdtempSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EditProps, ReelSpec, StylePack, Timing } from "../../schema";
import { editGates, formatGate, gatesFailed, loadReelData } from "../../lib/gates";
import { pickSfx, resolveEdit } from "../../lib/edit";
import { ToolError } from "../../lib/errors";
import { ffmpeg, loudnessChain, probe, run as runProgram } from "../../lib/ffmpeg";
import { ROOT } from "../../lib/paths";
import { checkVideo, deliveryReady, formatQa } from "../../lib/qa";
import { loadEditFile, loadReelSpec, loadStylePack, loadTiming, reelYamlPath, stylePackPath } from "../../lib/spec";
import { existingReel, needPositional, parse, show } from "../util";

export const summary = "check the edit gates, render edit.json with Remotion, finish (loudness, colour) and QA";
const usage = "reel render <slug> [--draft] [--skip-gates]";

// Remotion's JPEG frames can come out as full-range yuvj420p, which platforms may show with shifted
// colours, so anything not already limited-range BT.709 yuv420p is re-encoded to it.
// The tags are set on the frames with setparams: current ffmpeg (seen on 9.1) takes them from the
// frames and ignores -color_primaries / -color_trc output options, leaving both "unknown".
export const REENCODE = [
  "-c:v", "libx264", "-preset", "slow", "-crf", "18",
  "-vf", "scale=out_range=tv:out_color_matrix=bt709,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709,format=yuv420p",
];

/**
 * A public folder of this render's own, holding `reel` -> the reel folder (a junction on Windows,
 * which needs no admin rights). Its own, so two renders at once cannot swap each other's link.
 */
function makePublicDir(dir: string): string {
  const pub = mkdtempSync(join(tmpdir(), "reel-public-"));
  symlinkSync(dir, join(pub, "reel"), process.platform === "win32" ? "junction" : "dir");
  return pub;
}

/** Removes the link itself first, and never recursively, so the reel behind it is safe. */
function removePublicDir(pub: string): void {
  const link = join(pub, "reel");
  try {
    unlinkSync(link);
  } catch {
    rmdirSync(link); // Windows junctions
  }
  rmdirSync(pub);
}

const hasAudio = (p: EditProps) => !!(p.vo || p.music || p.sfx?.length);

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(argv, { draft: { type: "boolean" }, "skip-gates": { type: "boolean" } }, usage);
  needPositional(positionals, 1, usage);
  const slug = positionals[0];
  const dir = existingReel(slug);

  const gates = editGates(loadReelData(dir));
  if (gatesFailed(gates)) {
    for (const g of gates.filter((x) => x.status !== "pass")) console.error(formatGate(g));
    if (!values["skip-gates"]) {
      console.error("edit gates failed (use --skip-gates to render anyway)");
      return 1;
    }
    console.error("[render] edit gates failed; rendering anyway (--skip-gates)");
  }

  let spec: ReelSpec | undefined;
  let style: StylePack | undefined;
  let timing: Timing | undefined;
  if (existsSync(reelYamlPath(dir))) {
    spec = loadReelSpec(dir);
    if (existsSync(stylePackPath(spec.style))) style = loadStylePack(spec.style);
  }
  if (existsSync(join(dir, "timing.json"))) timing = loadTiming(dir);
  const editFile = loadEditFile(dir);
  const props = resolveEdit({ edit: editFile, dir, spec, style, timing });
  if (editFile.sfx?.length) {
    const c = pickSfx(editFile.sfx, (p) => existsSync(join(dir, p)));
    console.log(`[render] sound effects: ${c.generated} generated (ElevenLabs), ${c.current} current${c.skipped.length ? `, ${c.skipped.length} optional left out (${[...new Set(c.skipped)].join(", ")})` : ""}`);
  }

  const outDir = join(dir, "out");
  mkdirSync(outDir, { recursive: true });
  const propsFile = join(outDir, ".props.json");
  const raw = join(outDir, `${slug}.raw.mp4`);
  const final = join(outDir, values.draft ? `${slug}.draft.mp4` : `${slug}.mp4`);
  writeFileSync(propsFile, JSON.stringify(props), "utf-8");

  try {
    const pub = makePublicDir(dir);
    try {
      const args = ["remotion", "render", "src/compositor/index.ts", "Reel", raw, `--props=${propsFile}`, `--public-dir=${pub}`];
      if (values.draft) args.push("--scale=0.5");
      console.log(`[render] npx ${args.map(show).join(" ")}`);
      const win = process.platform === "win32";
      const r = await runProgram("npx", win ? args.map((a) => (/\s/.test(a) ? `"${a}"` : a)) : args, { cwd: ROOT, stream: true, shell: win });
      if (r.code !== 0) throw new ToolError(`remotion render exited with ${r.code}`);
    } finally {
      removePublicDir(pub);
    }

    const v = (await probe(raw)).streams.find((s) => s.codec_type === "video");
    let video = ["-c:v", "copy"];
    if (!deliveryReady(v)) {
      console.log(`[render] re-encoding video to H.264 yuv420p limited-range BT.709 (got ${v?.codec_name} ${v?.pix_fmt} ${v?.color_range ?? "?"} ${v?.color_space ?? "?"})`);
      video = REENCODE;
    }
    let audio = ["-an"];
    if (hasAudio(props)) {
      console.log("[render] normalising loudness to -14 LUFS with true-peak limiter");
      audio = ["-af", await loudnessChain(raw), "-ar", "48000", "-c:a", "aac", "-b:a", "192k"];
    }
    await ffmpeg(["-i", raw, ...video, ...audio, "-movflags", "+faststart", final]);
    rmSync(raw, { force: true });
  } finally {
    rmSync(propsFile, { force: true });
  }

  await ffmpeg(["-ss", "0.5", "-i", final, "-frames:v", "1", join(outDir, "cover.jpg")]);
  console.log(`[render] ${show(final)}`);
  if (values.draft) return 0;

  const { lines, ok } = formatQa(
    await checkVideo(final, { silent: !hasAudio(props), minS: spec?.length.min_s, maxS: spec?.length.max_s }),
  );
  for (const l of lines) console.log(l);
  return ok ? 0 : 1;
}
