import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { RULES } from "../schema";
import { ToolError } from "./errors";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface RunOptions {
  cwd?: string;
  /** Echo output to this process's stdout/stderr while also capturing it. */
  stream?: boolean;
  /** Called with each complete stdout line (used to pick marker lines out of streamed output). */
  onLine?: (line: string) => void;
  shell?: boolean;
  env?: NodeJS.ProcessEnv;
}

/** Spawn a program and collect its output. Rejects only when the program cannot be started. */
export function run(cmd: string, args: string[], opts: RunOptions = {}): Promise<RunResult> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, shell: opts.shell, env: opts.env, windowsHide: true });
    let stdout = "";
    let stderr = "";
    let pending = "";
    child.stdout.setEncoding("utf-8");
    child.stderr.setEncoding("utf-8");
    child.stdout.on("data", (chunk: string) => {
      stdout += chunk;
      if (opts.stream) process.stdout.write(chunk);
      if (opts.onLine) {
        pending += chunk;
        const lines = pending.split(/\r?\n/);
        pending = lines.pop() ?? "";
        lines.forEach(opts.onLine);
      }
    });
    child.stderr.on("data", (chunk: string) => {
      stderr += chunk;
      if (opts.stream) process.stderr.write(chunk);
    });
    child.on("error", (e: NodeJS.ErrnoException) =>
      reject(new ToolError(e.code === "ENOENT" ? `${cmd} not found on PATH` : `${cmd} could not start: ${e.message}`)),
    );
    child.on("close", (code) => {
      if (opts.onLine && pending) opts.onLine(pending);
      resolvePromise({ code: code ?? 1, stdout, stderr });
    });
  });
}

/** Run and throw a ToolError with the tail of stderr when the exit code is not 0. */
export async function runChecked(cmd: string, args: string[], opts: RunOptions = {}): Promise<RunResult> {
  const r = await run(cmd, args, opts);
  if (r.code !== 0) throw new ToolError(`${cmd} exited with ${r.code}: ${r.stderr.trim().split("\n").slice(-6).join("\n")}`);
  return r;
}

export const ffmpeg = (args: string[], opts?: RunOptions) => runChecked("ffmpeg", ["-hide_banner", "-v", "error", "-y", ...args], opts);

export interface ProbeStream {
  codec_type: string;
  codec_name?: string;
  width?: number;
  height?: number;
  pix_fmt?: string;
  r_frame_rate?: string;
  color_range?: string;
  color_space?: string;
  color_primaries?: string;
  color_transfer?: string;
  sample_rate?: string;
  channels?: number;
}
export interface Probe {
  streams: ProbeStream[];
  format: { duration?: string };
}

export async function probe(file: string): Promise<Probe> {
  const r = await runChecked("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file]);
  return JSON.parse(r.stdout) as Probe;
}

export async function duration(file: string): Promise<number> {
  const p = await probe(file);
  return Number(p.format.duration ?? 0) || 0;
}

/** Container type from the first bytes, or null for headerless PCM. */
export function sniffAudio(b: Uint8Array): ".wav" | ".mp3" | ".flac" | ".ogg" | null {
  const ascii = (n: number) => String.fromCharCode(...b.subarray(0, n));
  if (ascii(4) === "RIFF") return ".wav";
  if (ascii(3) === "ID3" || (b.length > 1 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return ".mp3";
  if (ascii(4) === "fLaC") return ".flac";
  if (ascii(4) === "OggS") return ".ogg";
  return null;
}

export interface PcmFormat {
  rate: number;
  channels: number;
}

/**
 * Write any audio bytes as 48 kHz 16-bit WAV (what the compositor expects). `pcm` describes raw
 * little-endian 16-bit samples, used only when the bytes carry no container header.
 */
export async function toWav48(bytes: Uint8Array, out: string, pcm?: PcmFormat): Promise<void> {
  mkdirSync(dirname(out), { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), "reel-audio-"));
  try {
    const ext = sniffAudio(bytes);
    const src = join(tmp, `in${ext ?? ".pcm"}`);
    writeFileSync(src, bytes);
    const input = ext
      ? ["-i", src]
      : ["-f", "s16le", "-ar", String(pcm?.rate ?? 24000), "-ac", String(pcm?.channels ?? 1), "-i", src];
    await ffmpeg([...input, "-ar", "48000", "-c:a", "pcm_s16le", out]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------- parsers for ffmpeg filter logs ----------

export interface Ebur128Summary {
  integrated: number | null;
  truePeak: number | null;
}

/** Integrated loudness and (with peak=true) true peak from the ebur128 "Summary:" block. */
export function parseEbur128(log: string): Ebur128Summary {
  const at = log.lastIndexOf("Summary:");
  const summary = at >= 0 ? log.slice(at) : "";
  const i = /I:\s+(-?[\d.]+|-inf) LUFS/.exec(summary);
  const tp = /Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(summary);
  const num = (m: RegExpExecArray | null) => (m ? (m[1] === "-inf" ? -Infinity : Number(m[1])) : null);
  return { integrated: num(i), truePeak: num(tp) };
}

export interface Interval {
  start: number;
  end: number | null;
  duration: number | null;
}

export function parseBlackdetect(log: string): Interval[] {
  const out: Interval[] = [];
  for (const m of log.matchAll(/black_start:\s*(-?[\d.]+)\s+black_end:\s*(-?[\d.]+)(?:\s+black_duration:\s*(-?[\d.]+))?/g)) {
    const start = Number(m[1]);
    const end = Number(m[2]);
    out.push({ start, end, duration: m[3] !== undefined ? Number(m[3]) : end - start });
  }
  return out;
}

/**
 * freezedetect logs start / duration / end as separate metadata lines. A freeze that lasts to the
 * end of the file has only a start; its end and duration are null.
 */
export function parseFreezedetect(log: string): Interval[] {
  const out: Interval[] = [];
  for (const m of log.matchAll(/freeze_(start|duration|end):\s*(-?[\d.]+)/g)) {
    const v = Number(m[2]);
    if (m[1] === "start") out.push({ start: v, end: null, duration: null });
    else if (out.length) out[out.length - 1][m[1] === "end" ? "end" : "duration"] = v;
  }
  return out;
}

// ---------- loudness ----------

/** Sample-peak ceiling for the limiter (about -2 dBFS), 4x oversampled so true peak stays under -1 dBTP. */
export const LIMITER = "aresample=192000,alimiter=limit=0.79:attack=1:release=60:level=disabled:latency=1,aresample=48000";

export async function measureLufs(src: string, chain = ""): Promise<number> {
  const r = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", src, "-vn", "-af", chain ? `${chain},ebur128` : "ebur128", "-f", "null", "-"]);
  const { integrated } = parseEbur128(r.stderr);
  if (integrated === null || !Number.isFinite(integrated)) throw new ToolError(`could not measure loudness of ${src}`);
  return integrated;
}

/**
 * Gain + true-peak limiter, re-measured until integrated loudness is within 0.3 LU of the target.
 * ffmpeg's loudnorm can't do this: in linear mode it silently falls back to dynamic mode whenever
 * the gain would exceed the peak ceiling, which is common with speech, and short clips then miss.
 */
export async function loudnessChain(src: string, target: number = RULES.lufs): Promise<string> {
  let gain = target - (await measureLufs(src));
  let chain = "";
  for (let i = 0; i < 4; i++) {
    chain = `volume=${gain.toFixed(2)}dB,${LIMITER}`;
    const error = target - (await measureLufs(src, chain));
    if (Math.abs(error) <= 0.3) break;
    gain += error;
  }
  return chain;
}
