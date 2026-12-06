// The play, as pure functions of "action time" a (frames at 30 fps from the strike). shot_01 plays it
// live, shot_02 slows and freezes it, shot_04 replays it from above: all three read these tracks.
// World: north goal line at z = -52.5, mouth facing +Z; looking at that goal, +X is screen right.
import { clamp01, ease, lerp, track, type Vec3 } from "../../../src/three/motion";
import { PITCH } from "../../../src/three/stadium";

export const GZ = -PITCH.halfLength;
/** The substitute's boot meets the ball on the line. */
export const A_CLEAR = 120;

const yawTo = (dx: number, dz: number) => (Math.atan2(dx, dz) * 180) / Math.PI;
const parab = (t: number, h: number) => 4 * h * t * (1 - t);

// ------------------------------------------------------------------ ball
export const BALL_START: Vec3 = [-4.2, 0.2, -36.2];
export function ballAt(a: number): Vec3 {
  if (a <= 0) return BALL_START;
  if (a <= 55) {
    // the lob over the keeper
    const t = a / 55;
    return [lerp(-4.2, 0.3, t), 0.2 + parab(t, 3.0), lerp(-36.2, -49.0, t)];
  }
  if (a <= 80) {
    const t = (a - 55) / 25;
    return [lerp(0.3, 0.7, t), 0.2 + parab(t, 0.55), lerp(-49.0, -51.0, t)];
  }
  if (a <= A_CLEAR) {
    // rolling, slowing a little, onto the line (not over it)
    const t = (a - 80) / (A_CLEAR - 80);
    const s = t * (1.25 - 0.25 * t);
    return [lerp(0.7, 0.95, s), 0.2, lerp(-51.0, GZ + 0.25, s)];
  }
  // hooked off the line, up and out toward the right
  const t = Math.min(1, (a - A_CLEAR) / 34);
  const t2 = clamp01((a - A_CLEAR - 34) / 26);
  if (t < 1) return [lerp(0.95, 7.5, t), 0.2 + parab(t, 2.4), lerp(GZ + 0.25, -47.5, t)];
  return [lerp(7.5, 11, t2), 0.2 + parab(t2, 0.6), lerp(-47.5, -45.5, t2)];
}
/** Ball spin (degrees) so it visibly rolls and tumbles. */
export const ballSpin = (a: number): Vec3 => (a < A_CLEAR ? [-a * 14, a * 3, 0] : [-A_CLEAR * 14 + (a - A_CLEAR) * 30, A_CLEAR * 3, (a - A_CLEAR) * 9]);

// ------------------------------------------------------------------ substitute (red training bib)
export const SUB_START: [number, number] = [8.6, -55.0];
/** He is warming up (jogging on the spot) until this frame, then sprints in. */
const A_GO = 26;
const SUB_SLIDE_FROM: [number, number] = [3.0, -52.75];
const SUB_SLIDE_TO: [number, number] = [1.7, -52.4];
export const A_SLIDE = 104;
export type SubState = { p: Vec3; yaw: number; run: number; slide: number };
export function subAt(a: number): SubState {
  if (a < A_SLIDE) {
    const t = clamp01((a - A_GO) / (A_SLIDE - A_GO));
    const x = lerp(SUB_START[0], SUB_SLIDE_FROM[0], t);
    const z = lerp(SUB_START[1], SUB_SLIDE_FROM[1], t);
    return { p: [x, 0, z], yaw: yawTo(SUB_SLIDE_FROM[0] - SUB_START[0], SUB_SLIDE_FROM[1] - SUB_START[1]), run: a, slide: 0 };
  }
  const t = ease.out(clamp01((a - A_SLIDE) / 18));
  const x = lerp(SUB_SLIDE_FROM[0], SUB_SLIDE_TO[0], t);
  const z = lerp(SUB_SLIDE_FROM[1], SUB_SLIDE_TO[1], t);
  return { p: [x, 0, z], yaw: yawTo(SUB_SLIDE_TO[0] - SUB_SLIDE_FROM[0], SUB_SLIDE_TO[1] - SUB_SLIDE_FROM[1]), run: A_SLIDE, slide: clamp01((a - A_SLIDE) / 8) };
}
/** Path of the sub on the grass up to `a` (for the replay's dashed line). */
export const subPath = (a: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= a; k += 4) pts.push([subAt(k).p[0], subAt(k).p[2]]);
  pts.push([subAt(a).p[0], subAt(a).p[2]]);
  return pts;
};
export const ballPath = (a: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= a; k += 3) pts.push([ballAt(k)[0], ballAt(k)[2]]);
  pts.push([ballAt(a)[0], ballAt(a)[2]]);
  return pts;
};

// ------------------------------------------------------------------ keeper (red club, lime top)
export type KeeperState = { p: Vec3; yaw: number; jump: number; fall: number };
export function keeperAt(a: number): KeeperState {
  const z = track(a, [[0, -45.6], [18, -46.2], [34, -46.9], [52, -47.6]]);
  const x = track(a, [[0, -1.8], [34, -1.6], [52, -1.3]]);
  const y = track(a, [[16, 0], [26, 0.55, ease.inout], [36, 0.35], [46, 0]]);
  return { p: [x, y, z], yaw: -16, jump: clamp01(track(a, [[10, 0], [24, 1], [40, 1]])), fall: track(a, [[32, 0], [50, 1, ease.in]]) };
}

// ------------------------------------------------------------------ striker (blue No. 9) and the chasers
export type RunnerState = { p: Vec3; yaw: number; run: number };
const runner = (from: [number, number], to: [number, number], a0: number, a1: number) => (a: number): RunnerState => {
  const t = clamp01((a - a0) / (a1 - a0));
  const s = t * (1.15 - 0.15 * t);
  return { p: [lerp(from[0], to[0], s), 0, lerp(from[1], to[1], s)], yaw: yawTo(to[0] - from[0], to[1] - from[1]), run: Math.max(0, a - a0) };
};
export const strikerAt = runner([-4.6, -35.7], [-2.6, -42.6], 10, 118);
export const chasers = [
  { kit: "red" as const, at: runner([-7.8, -37.0], [-4.4, -46.8], 2, 120), seed: 3 },
  { kit: "red" as const, at: runner([5.5, -36.5], [4.0, -43.5], 0, 120), seed: 5 },
  { kit: "blue" as const, at: runner([-9.5, -30.5], [-6.6, -40.2], 0, 120), seed: 7 },
];
