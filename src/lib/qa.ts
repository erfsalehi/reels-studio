import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { FPS, HEIGHT, RULES, WIDTH } from "../schema";
import { parseBlackdetect, parseEbur128, parseFreezedetect, probe, run, type ProbeStream } from "./ffmpeg";

/** One delivery check. passed: true = PASS, false = FAIL, null = SKIP. */
export interface QaCheck {
  name: string;
  passed: boolean | null;
  detail: string;
}

export interface VideoQaOptions {
  /** A deliberately silent file: audio checks are SKIP, not FAIL. */
  silent?: boolean;
  minS?: number;
  maxS?: number;
}

/** True when the stream already meets delivery colour spec, so it can be copied untouched. */
export function deliveryReady(v: ProbeStream | undefined): boolean {
  return (
    !!v &&
    v.codec_name === "h264" &&
    v.pix_fmt === "yuv420p" &&
    v.color_range === "tv" &&
    v.color_space === "bt709" &&
    v.color_primaries === "bt709" &&
    v.color_transfer === "bt709"
  );
}

/** Delivery audio sample rate (Hz). */
export const AUDIO_RATE = 48000;

/** Longest allowed frozen picture. */
export const MAX_FREEZE_S = 2;

const stderrOf = async (args: string[]) => {
  const quiet = process.env.REEL_LOW_LOAD === "1" ? ["-threads", "1", "-filter_threads", "1"] : [];
  return (await run("ffmpeg", ["-hide_banner", "-nostats", ...quiet, ...args])).stderr;
};

export async function checkVideo(file: string, opts: VideoQaOptions = {}): Promise<QaCheck[]> {
  const minS = opts.minS ?? 15;
  const maxS = opts.maxS ?? 45;
  const p = await probe(file);
  const v = p.streams.find((s) => s.codec_type === "video");
  const au = p.streams.find((s) => s.codec_type === "audio");
  const dur = Number(p.format.duration ?? 0);
  if (!v) return [{ name: "video stream", passed: false, detail: "missing" }];

  const [num, den] = (v.r_frame_rate ?? "0/1").split("/").map(Number);
  const fps = den ? num / den : 0;
  const res: QaCheck[] = [
    { name: `resolution ${WIDTH}x${HEIGHT}`, passed: v.width === WIDTH && v.height === HEIGHT, detail: `${v.width}x${v.height}` },
    { name: `${FPS} fps`, passed: Math.abs(fps - FPS) < 0.01, detail: fps.toFixed(3) },
    { name: "H.264 yuv420p", passed: v.codec_name === "h264" && v.pix_fmt === "yuv420p", detail: `${v.codec_name} ${v.pix_fmt}` },
    {
      name: "BT.709 limited range",
      passed: deliveryReady(v),
      detail: `${v.color_range ?? "?"} ${v.color_space ?? "?"}/${v.color_primaries ?? "?"}/${v.color_transfer ?? "?"}`,
    },
    { name: `length ${minS}-${maxS}s`, passed: dur >= minS && dur <= maxS, detail: `${dur.toFixed(2)}s` },
  ];
  if (opts.silent && !au) res.push({ name: "audio (silent preview)", passed: null, detail: "no audio track - not deliverable to platforms as-is" });
  else res.push({ name: "audio AAC", passed: !!au && au.codec_name === "aac", detail: au?.codec_name ?? "none" });
  if (au) res.push({ name: `audio ${AUDIO_RATE / 1000} kHz`, passed: Number(au.sample_rate) === AUDIO_RATE, detail: `${au.sample_rate ?? "?"} Hz` });

  if (au) {
    const { integrated, truePeak } = parseEbur128(await stderrOf(["-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]));
    if (integrated !== null) {
      res.push({
        name: `loudness ${RULES.lufs} LUFS +/-${RULES.lufsTolerance}`,
        passed: Math.abs(integrated - RULES.lufs) <= RULES.lufsTolerance,
        detail: `${integrated.toFixed(1)} LUFS`,
      });
    }
    if (truePeak !== null) {
      res.push({ name: `true peak <= ${RULES.truePeakMax} dBTP`, passed: truePeak <= RULES.truePeakMax, detail: `${truePeak.toFixed(1)} dBTP` });
    }
  }

  // Hook: the first second must not be a fade from black.
  const black = parseBlackdetect(await stderrOf(["-t", "1", "-i", file, "-vf", "blackdetect=d=0.3:pix_th=0.08", "-an", "-f", "null", "-"]));
  res.push({
    name: "no black opening (hook in 1s)",
    passed: black.length === 0,
    detail: black.length ? `black ${black[0].start}-${black[0].end}s` : "ok",
  });

  const freezes = parseFreezedetect(await stderrOf(["-i", file, "-vf", `freezedetect=n=0.003:d=${MAX_FREEZE_S}`, "-an", "-f", "null", "-"]))
    .map((f) => ({ ...f, duration: f.duration ?? dur - f.start }))
    .filter((f) => f.duration > MAX_FREEZE_S);
  res.push({
    name: `no frozen picture > ${MAX_FREEZE_S}s`,
    passed: freezes.length === 0,
    detail: freezes.length ? freezes.map((f) => `${f.start.toFixed(2)}s for ${f.duration.toFixed(2)}s`).join(", ") : "ok",
  });
  return res;
}

export interface FramesQaOptions {
  expectSeconds?: number;
  expectFrames?: number;
}

export async function checkFrames(folder: string, opts: FramesQaOptions = {}): Promise<QaCheck[]> {
  const frames = existsSync(folder) ? readdirSync(folder).filter((f) => f.toLowerCase().endsWith(".png")).sort() : [];
  const res: QaCheck[] = [{ name: "frames present", passed: frames.length > 0, detail: `${frames.length} png` }];
  if (!frames.length) return res;
  const want = opts.expectFrames ?? (opts.expectSeconds ? Math.round(opts.expectSeconds * FPS) : undefined);
  if (want !== undefined) res.push({ name: `frame count = ${want}`, passed: frames.length === want, detail: String(frames.length) });

  const numbered = frames.every((f, i) => f === `${String(i + 1).padStart(4, "0")}.png`);
  if (!numbered) {
    res.push({ name: "frame naming ####.png from 0001", passed: false, detail: "rename frames to 0001.png, 0002.png, ... with no gaps" });
    return res;
  }
  const out = await stderrOf(["-framerate", String(FPS), "-start_number", "1", "-i", join(folder, "%04d.png"), "-vf", "blackdetect=d=0:pix_th=0.05", "-f", "null", "-"]);
  const black = parseBlackdetect(out);
  res.push({ name: "no black frames", passed: black.length === 0, detail: black.length ? "black frames found" : "ok" });
  const p = await probe(join(folder, frames[0]));
  const v = p.streams.find((s) => s.codec_type === "video");
  res.push({ name: `frame size ${WIDTH}x${HEIGHT}`, passed: v?.width === WIDTH && v?.height === HEIGHT, detail: `${v?.width},${v?.height}` });
  return res;
}

export function formatQa(results: QaCheck[]): { lines: string[]; ok: boolean } {
  const ok = results.every((r) => r.passed !== false);
  const skipped = results.filter((r) => r.passed === null).length;
  const lines = results.map((r) => `  ${r.passed === null ? "SKIP" : r.passed ? "PASS" : "FAIL"}  ${r.name.padEnd(34)} ${r.detail}`);
  lines.push((ok ? "QA PASSED" : "QA FAILED") + (skipped ? ` (${skipped} check(s) skipped)` : ""));
  return { lines, ok };
}
