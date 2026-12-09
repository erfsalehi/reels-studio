import { spawnSync } from "node:child_process";
import { HEIGHT, RULES, SAFE, WIDTH } from "../schema/constants";
import { ToolError } from "./errors";
import type { QaCheck } from "./qa";

/**
 * The subject-size gate of the three route. A shot rendered with the input prop `matte: true` shows its
 * <Subject> meshes in flat colours on black (src/three/matte.tsx); this measures that picture, so "the key
 * subject fills a third of the frame and sits in the safe zone" is checked by a number.
 */

export interface MatteStats {
  /** Height of the tallest subject's bounding box as a fraction of the frame height. 0 = no subject visible. */
  height: number;
  /** Fraction of all subjects' visible area that lies inside the safe zone. */
  inside: number;
  /** Fraction of the frame the subjects cover. */
  area: number;
}

/**
 * Measure a matte given as 8-bit RGB pixels, `w` x `h`, row by row. Each colour channel is one subject
 * (a channel value > 127 is that subject), measured on its own.
 */
export function measureMatte(rgb: Uint8Array, w: number, h: number): MatteStats {
  const x0 = (SAFE.x0 / WIDTH) * w;
  const x1 = (SAFE.x1 / WIDTH) * w;
  const y0 = (SAFE.y0 / HEIGHT) * h;
  const y1 = (SAFE.y1 / HEIGHT) * h;
  const top = [-1, -1, -1];
  const bottom = [-1, -1, -1];
  let count = 0;
  let inside = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      let any = false;
      for (let c = 0; c < 3; c++) {
        if (rgb[i + c] <= 127) continue;
        any = true;
        if (top[c] < 0) top[c] = y;
        bottom[c] = y;
      }
      if (!any) continue;
      count++;
      if (x + 0.5 >= x0 && x + 0.5 <= x1 && y + 0.5 >= y0 && y + 0.5 <= y1) inside++;
    }
  }
  if (!count) return { height: 0, inside: 0, area: 0 };
  const tallest = Math.max(...top.map((t, c) => (t < 0 ? 0 : bottom[c] - t + 1)));
  return { height: tallest / h, inside: inside / count, area: count / (w * h) };
}

const MW = 270;
const MH = 480;

/** Measure a matte image file (any size; it is scaled to 270x480 first). */
export function measureMatteFile(file: string): MatteStats {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-v", "error", "-i", file, "-vf", `scale=${MW}:${MH}:flags=area,format=rgb24`, "-f", "rawvideo", "-"], {
    encoding: "buffer",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (r.status !== 0 || r.stdout.length !== MW * MH * 3) throw new ToolError(`could not read the matte ${file}: ${r.stderr?.toString().trim() || `got ${r.stdout?.length ?? 0} bytes`}`);
  return measureMatte(r.stdout, MW, MH);
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

/**
 * The gate for one shot from the mattes of its review frames. A shot may open or close on a wide, so the
 * size rule is on the majority of the sampled frames; the safe-zone rule is on every frame that shows a
 * subject. A shot with no <Subject> at all is skipped: it has nothing to measure (a graphics background).
 */
export function subjectChecks(frames: { frame: number; stats: MatteStats }[]): QaCheck[] {
  const seen = frames.filter((f) => f.stats.area > 0.0005);
  if (!seen.length) return [{ name: "subject size", passed: null, detail: "no <Subject> visible in the review frames (wrap the shot's key subjects in <Subject>)" }];
  const list = frames.map((f) => `f${f.frame} ${f.stats.area > 0.0005 ? pct(f.stats.height) : "none"}`).join(", ");
  const big = frames.filter((f) => f.stats.height >= RULES.subjectMinHeight).length;
  const need = Math.ceil(frames.length / 2);
  const outside = seen.filter((f) => f.stats.inside < RULES.subjectMinInside);
  return [
    {
      name: `tallest subject >= ${pct(RULES.subjectMinHeight)} of frame`,
      passed: big >= need,
      detail: `${list} (${big} of ${frames.length} frames, need ${need})`,
    },
    {
      name: `subjects >= ${pct(RULES.subjectMinInside)} in safe zone`,
      passed: outside.length === 0,
      detail: seen.map((f) => `f${f.frame} ${pct(f.stats.inside)}`).join(", "),
    },
  ];
}
