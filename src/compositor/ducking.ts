/**
 * Music ducking envelope. Pure (no React/Remotion) so it can be unit-tested.
 * Speech intervals come from the caption words; the envelope ramps down before speech and back up after it.
 */
import type { Word } from "../schema";

export type Interval = { start: number; end: number };

/** Sorted speaking intervals in seconds; words separated by less than `mergeGapS` become one interval. */
export function speakingIntervals(words: readonly Word[], mergeGapS = 0.35): Interval[] {
  const sorted = [...words].sort((a, b) => a.start - b.start);
  const out: Interval[] = [];
  for (const w of sorted) {
    const last = out[out.length - 1];
    if (last && w.start - last.end < mergeGapS) last.end = Math.max(last.end, w.end);
    else out.push({ start: w.start, end: Math.max(w.start, w.end) });
  }
  return out;
}

export type DuckOptions = {
  fps: number;
  /** Frames to ramp down before speech starts (fully ducked at the first word). */
  attackFrames?: number;
  /** Frames to ramp back up after the last word of an interval. */
  releaseFrames?: number;
};

/**
 * Returns duck(frame) in [0, 1]: 0 = full music, 1 = fully ducked. Each call is O(log n) via binary search.
 */
export function duckEnvelope(intervals: readonly Interval[], opts: DuckOptions): (frame: number) => number {
  const attack = Math.max(1, opts.attackFrames ?? 4);
  const release = Math.max(1, opts.releaseFrames ?? 10);
  const spans = intervals.map((iv) => ({ s: iv.start * opts.fps, e: iv.end * opts.fps }));
  const amountFor = (f: number, i: number): number => {
    const sp = spans[i];
    if (!sp) return 0;
    if (f >= sp.s && f <= sp.e) return 1;
    if (f < sp.s) return f <= sp.s - attack ? 0 : 1 - (sp.s - f) / attack;
    return f >= sp.e + release ? 0 : 1 - (f - sp.e) / release;
  };
  return (frame: number) => {
    if (!spans.length) return 0;
    // Last span whose attack has begun.
    let lo = 0;
    let hi = spans.length - 1;
    let idx = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (spans[mid].s - attack <= frame) {
        idx = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    // Neighbouring ramps can overlap; the louder duck wins.
    return Math.max(amountFor(frame, idx - 1), amountFor(frame, idx), amountFor(frame, idx + 1));
  };
}

/** Music volume at a frame: base when clear, base * duckTo while speaking, linear ramp between. */
export function musicVolumeAt(duck: number, base: number, duckTo: number): number {
  return base * (1 - duck * (1 - duckTo));
}

/**
 * Gain 1 -> 0 over the last `frames` frames of a `total`-frame reel, so a music bed longer than the
 * edit fades out instead of stopping dead on the last frame. Smoothstep, never negative.
 */
export function tailFade(frame: number, total: number, frames = 24): number {
  if (frames <= 0 || total <= 0) return 1;
  const t = Math.min(1, Math.max(0, (total - 1 - frame) / frames));
  return t * t * (3 - 2 * t);
}
