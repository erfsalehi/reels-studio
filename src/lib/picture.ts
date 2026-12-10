import { spawnSync } from "node:child_process";
import { ToolError } from "./errors";

/**
 * Measured picture numbers for a review frame: how many colours it really uses, how much of it is one flat
 * colour, how much line and shape it holds, and how wide its tonal range is. They turn "this frame looks
 * empty" from an opinion into something the critic has to answer.
 *
 * The four metrics and their sampling follow computePixelMetrics in threejs-game-skills
 * (scripts/inspect-threejs-canvas.mjs, https://github.com/majidmanzarpour/threejs-game-skills,
 * Copyright (c) 2026 Majid Manzarpour, MIT; notice in src/three/LICENSE-threejs-game-skills.txt).
 * Changed: a portrait grid, ffmpeg instead of a PNG decoder, and limits set from this studio's own
 * toon frames (see PICTURE_LIMITS) instead of the game pack's.
 */

/** The sampling grid: a 9:16 frame point-sampled to this size, like the original's 160x90 for 16:9. */
export const PW = 90;
export const PH = 160;

export interface PictureStats {
  /** Shannon entropy of the colours in 4-bit-per-channel buckets, in bits. Low = few flat colours. */
  entropy: number;
  /** Share of the samples in the single most common colour bucket. High = one colour owns the frame. */
  dominant: number;
  /** Share of neighbouring samples whose luminance differs by more than 12/255. Low = empty or soft. */
  edges: number;
  /** Luminance at the 95th percentile minus the 5th, 0..255. Low = fog, darkness or a washed-out frame. */
  contrast: number;
}

/** Measure a picture given as 8-bit RGB, `w` x `h`, row by row. */
export function measurePicture(rgb: Uint8Array, w: number, h: number): PictureStats {
  const n = w * h;
  const lum = new Float64Array(n);
  const buckets = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const r = rgb[i * 3];
    const g = rgb[i * 3 + 1];
    const b = rgb[i * 3 + 2];
    lum[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  let entropy = 0;
  let top = 0;
  for (const c of buckets.values()) {
    const p = c / n;
    entropy -= p * Math.log2(p);
    if (c > top) top = c;
  }
  let edges = 0;
  let checked = 0;
  for (let y = 0; y < h - 1; y++) {
    for (let x = 0; x < w - 1; x++) {
      const i = y * w + x;
      if (Math.max(Math.abs(lum[i] - lum[i + 1]), Math.abs(lum[i] - lum[i + w])) > 12) edges++;
      checked++;
    }
  }
  const sorted = Array.from(lum).sort((a, b) => a - b);
  return {
    entropy,
    dominant: n ? top / n : 0,
    edges: checked ? edges / checked : 0,
    contrast: n ? sorted[Math.floor(n * 0.95)] - sorted[Math.floor(n * 0.05)] : 0,
  };
}

export function measurePictureFile(file: string): PictureStats {
  // nearest-neighbour: the metrics are defined on point samples, and area averaging would blur the edges away
  const r = spawnSync("ffmpeg", ["-hide_banner", "-v", "error", "-i", file, "-vf", `scale=${PW}:${PH}:flags=neighbor,format=rgb24`, "-f", "rawvideo", "-"], {
    encoding: "buffer",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.status !== 0 || r.stdout.length !== PW * PH * 3) throw new ToolError(`could not read the picture ${file}: ${r.stderr?.toString().trim() || `got ${r.stdout?.length ?? 0} bytes`}`);
  return measurePicture(r.stdout, PW, PH);
}

/**
 * Where a frame starts to look empty. The same limits the game pack uses; on this studio's 108 review
 * frames (2026-12) the median shot sits far from every one of them (entropy 6.0, one colour 12%, edges
 * 0.32, contrast 166), and the frames they catch are the ones that are meant to be bare: a backdrop
 * for compositor graphics, a dark close-up, a prop on a flat backdrop.
 */
export const PICTURE_LIMITS = { entropy: 3.0, dominant: 0.6, edges: 0.04, contrast: 60 } as const;

const WHY = {
  entropy: "few flat colours: is the frame meant to be this bare?",
  dominant: "one colour owns the frame: empty background or an unlit wall?",
  edges: "almost no line or shape: an empty or soft frame",
  contrast: "narrow tonal range: fog, darkness or a washed-out frame",
} as const;

/**
 * The review lines for one shot: one line of numbers per frame, and a WARN line for each number past its
 * limit. They never fail a gate. A frame can be bare on purpose (a backdrop for graphics); the critic
 * is given these lines and has to say whether it is.
 */
export function pictureNotes(frames: { frame: number; stats: PictureStats }[]): string[] {
  const lines: string[] = [];
  for (const { frame, stats: s } of frames) {
    lines.push(`  NOTE  picture, frame ${frame}`.padEnd(42) + ` colours ${s.entropy.toFixed(1)} bits, one colour ${Math.round(s.dominant * 100)}%, edges ${s.edges.toFixed(2)}, contrast ${Math.round(s.contrast)}`);
    if (s.entropy < PICTURE_LIMITS.entropy) lines.push(`  WARN  colours ${s.entropy.toFixed(1)} bits (< ${PICTURE_LIMITS.entropy})`.padEnd(42) + ` ${WHY.entropy}`);
    if (s.dominant > PICTURE_LIMITS.dominant) lines.push(`  WARN  one colour ${Math.round(s.dominant * 100)}% (> ${PICTURE_LIMITS.dominant * 100}%)`.padEnd(42) + ` ${WHY.dominant}`);
    if (s.edges < PICTURE_LIMITS.edges) lines.push(`  WARN  edges ${s.edges.toFixed(2)} (< ${PICTURE_LIMITS.edges})`.padEnd(42) + ` ${WHY.edges}`);
    if (s.contrast < PICTURE_LIMITS.contrast) lines.push(`  WARN  contrast ${Math.round(s.contrast)} (< ${PICTURE_LIMITS.contrast})`.padEnd(42) + ` ${WHY.contrast}`);
  }
  return lines;
}
