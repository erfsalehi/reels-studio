// Camera and blocking tracks for each shot, as pure functions of the shot-local frame. Kept free of
// React/DOM so scripts can project points (e.g. where the mailbox lands on screen for the tag overlay).
// Portrait frames have a narrow horizontal view (vertical fov 46 ≈ 26° across), so blocking is tight.
import { track, track3, type Vec3 } from "../../../src/three/motion";

export type Cam = { position: Vec3; target: Vec3; fov: number };

// ---- Set B (Maya's front lawn) layout, metres. The house faces +Z; the sidewalk runs along X at z = 7.
export const MAILBOX: Vec3 = [0.95, 0, 5.3];
export const MAILBOX_TOP: Vec3 = [0.95, 1.42, 5.3];
export const COLLECTOR: Vec3 = [2.05, 0, 4.35];
/** shot_04 only: he stands further right so his case is cropped by the frame edge, clear of the mailbox */
export const COLLECTOR_4: Vec3 = [2.2, 0, 4.5];
export const MAYA_B: Vec3 = [0.5, 0, 7.55];

// ---- shot_01: Maya walks toward camera along the sidewalk (+Z); the camera backs away ahead of her.
export const WALK = { z0: -7.6, z1: -4.0, stepFrames: 14 };
export const mayaZ = (f: number, n: number) => WALK.z0 + (WALK.z1 - WALK.z0) * (f / (n - 1));
export const cam1 = (f: number, n: number): Cam => {
  const z = mayaZ(f, n);
  const d = track(f, [[0, 6.3], [n - 1, 5.6]]); // she gains on the camera a little
  // low camera aimed below her waist: she sits in the upper safe zone, captions stay clear of her
  return { position: [0.35, 0.8, z + d], target: [0.08, 0.6, z], fov: 34 };
};

// ---- shot_02: over Maya's right shoulder toward the Collector and the mailbox; slow push-in.
export const cam2 = (f: number, n: number): Cam => ({
  position: track3(f, [[0, [0.95, 1.66, 9.75]], [n - 1, [1.0, 1.64, 9.3]]]),
  target: [1.45, 1.18, 4.8],
  fov: 52,
});

// ---- shot_03: medium on the Collector presenting the cash; opens tight and keeps pushing.
export const cam3 = (f: number, n: number): Cam => ({
  position: track3(f, [[0, [1.4, 1.38, 7.75]], [n - 1, [1.45, 1.38, 7.6]]]),
  target: [2.05, 1.2, 4.35],
  fov: 46,
});

// ---- shot_04: low close-up on the mailbox, the Collector and his case at frame right; push-in.
export const cam4 = (f: number, n: number): Cam => ({
  position: track3(f, [[0, [0.15, 1.02, 7.35]], [n - 1, [0.3, 1.06, 6.95]]]),
  target: [1.2, 1.2, 5.1],
  fov: 46,
});
