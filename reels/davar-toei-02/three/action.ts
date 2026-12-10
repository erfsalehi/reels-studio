// The play of episode 2, as pure functions of "action time" a (frames at 30 fps from the strike).
// It is episode 1's play (same shot, same keeper, same substitute sprinting in) up to the moment the
// substitute's boot arrives: this time his toe only brushes the ball, and it still rolls into the net.
import { clamp01, lerp, type Vec3 } from "../../../src/three/motion";
import * as ep1 from "../../davar-toei-01/three/action";

export const GZ = ep1.GZ;
/** His toe touches the ball, a quarter of a metre short of the line. */
export const A_TOUCH = ep1.A_CLEAR;
/** The ball comes to rest in the netting. */
export const A_IN = A_TOUCH + 40;

export function ballAt(a: number): Vec3 {
  if (a <= A_TOUCH) return ep1.ballAt(a);
  // knocked a little sideways with one small hop, slowing as it rolls over the line and into the net
  const t = clamp01((a - A_TOUCH) / (A_IN - A_TOUCH));
  const s = t * (1.6 - 0.6 * t);
  const hop = clamp01((a - A_TOUCH) / 10);
  return [lerp(0.95, 1.55, s), 0.2 + 0.14 * 4 * hop * (1 - hop), lerp(GZ + 0.25, GZ - 1.3, s)];
}
/** Rolling until the touch, then wobbling off its axis. */
export const ballSpin = (a: number): Vec3 => (a < A_TOUCH ? ep1.ballSpin(a) : [-A_TOUCH * 14 - (a - A_TOUCH) * 7, A_TOUCH * 3 + (a - A_TOUCH) * 21, (a - A_TOUCH) * 8]);
export const ballPath = (a: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let k = 0; k <= a; k += 3) pts.push([ballAt(k)[0], ballAt(k)[2]]);
  pts.push([ballAt(a)[0], ballAt(a)[2]]);
  return pts;
};

export const { subAt, subPath, keeperAt, strikerAt, chasers } = ep1;
/** Episode 1's play, for the recap of its last frame. */
export const before = ep1;
