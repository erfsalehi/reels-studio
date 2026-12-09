import React from "react";
import { geo, Toon, Flat } from "./toon";

/**
 * A detailed cartoon hand with five jointed fingers, for first-person shots ("your" hands in the
 * referee's view) and close-ups. Metres; the wrist is the origin, fingers point up (+Y) and the back of
 * the hand faces +Z (the palm faces -Z). Put it in a CameraAttached group for POV.
 */

export type HandPose = {
  /** Curl of index, middle, ring, little finger: 0 straight, 1 a fist. */
  curl: [number, number, number, number];
  /** Thumb fold across the palm, 0..1. */
  thumb: number;
  /** Fingers fanned apart, 0..1. */
  spread: number;
  /** The thumb lies straight across the closed fingers instead of curling in on itself. */
  thumbOver?: boolean;
};

export const HAND_POSES = {
  open: { curl: [0.04, 0.03, 0.05, 0.08], thumb: 0.05, spread: 1 },
  relaxed: { curl: [0.25, 0.32, 0.38, 0.45], thumb: 0.38, spread: 0.35 },
  fist: { curl: [1, 1, 1, 1], thumb: 0.85, spread: 0 },
  /** Closed on a handle, thumb over the fingers. */
  grip: { curl: [0.92, 0.94, 0.96, 1], thumb: 1, spread: 0, thumbOver: true },
  point: { curl: [0, 1, 1, 1], thumb: 0.75, spread: 0.15 },
  hold: { curl: [0.62, 0.68, 0.72, 0.76], thumb: 0.55, spread: 0.1 },
  /** Fingers straight and together: a raised signal hand, a calm-down palm. */
  flat: { curl: [0.02, 0.02, 0.03, 0.05], thumb: 0.12, spread: 0.05 },
  /** Thumb and index pinching something small (a whistle), the rest tucked. */
  pinch: { curl: [0.5, 0.82, 0.9, 0.94], thumb: 0.62, spread: 0 },
  /** Cupped, as behind an ear. */
  cup: { curl: [0.32, 0.36, 0.4, 0.46], thumb: 0.3, spread: 0.05 },
} satisfies Record<string, HandPose>;

export const mixHand = (a: HandPose, b: HandPose, t: number): HandPose => ({
  curl: a.curl.map((c, i) => c + (b.curl[i] - c) * t) as HandPose["curl"],
  thumb: a.thumb + (b.thumb - a.thumb) * t,
  spread: a.spread + (b.spread - a.spread) * t,
  thumbOver: t < 0.5 ? a.thumbOver : b.thumbOver,
});

const D = Math.PI / 180;
// index, middle, ring, little: x across the knuckles (thumb side +), base height, length, radius, fan angle
const FINGERS = [
  { x: 0.031, y: 0.094, len: 0.078, r: 0.0108, fan: 8 },
  { x: 0.0105, y: 0.099, len: 0.087, r: 0.0114, fan: 2 },
  { x: -0.0105, y: 0.096, len: 0.081, r: 0.0106, fan: -4 },
  { x: -0.03, y: 0.088, len: 0.064, r: 0.0094, fan: -11 },
];
const PHALANX = [0.45, 0.31, 0.24];
const JOINT_MAX = [72, 96, 68]; // degrees at full curl

/** One finger: three capsules, each joint bending toward the palm (-Z); a nail on the last one. */
const Finger: React.FC<{ len: number; r: number; curl: number; skin: string; nail: string; line: number }> = ({ len, r, curl, skin, nail, line }) => {
  const segs = PHALANX.map((p) => p * len);
  const radii = [r, r * 0.92, r * 0.85];
  const bend = (i: number) => -(4 + curl * JOINT_MAX[i]) * D; // a little natural bend even when open
  const seg = (i: number): React.ReactNode =>
    i >= 3 ? null : (
      <group rotation={[bend(i), 0, 0]}>
        <Toon geometry={geo.capsule(radii[i], Math.max(0.001, segs[i] - radii[i]))} color={skin} position={[0, segs[i] / 2, 0]} outline={line} />
        {i === 2 ? (
          <Toon geometry={geo.rbox(radii[i] * 1.45, segs[i] * 0.62, radii[i] * 0.5, radii[i] * 0.24)} color={nail} position={[0, segs[i] * 0.62, radii[i] * 0.62]} rotation={[-6 * D, 0, 0]} outline={line * 0.5} />
        ) : null}
        <group position={[0, segs[i], 0]}>{seg(i + 1)}</group>
      </group>
    );
  return <>{seg(0)}</>;
};

export const Hand: React.FC<{
  /** Which hand: decides the thumb's side. */
  side: "left" | "right";
  pose?: HandPose;
  skin: string;
  /** Nail colour; default a light shade of skin. */
  nail?: string;
  /** Sleeve colour (a cuff from the wrist back toward the elbow), and an optional stripe on it. */
  sleeve?: string;
  sleeveStripe?: string;
  /** A sports watch on this wrist: strap colour; the face glows `watchGlow`. */
  watch?: string;
  watchGlow?: string;
  /** Outline size passed to every part (Toon outline units). */
  line?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}> = ({ side, pose = HAND_POSES.relaxed, skin, nail = "#F3C9B5", sleeve, sleeveStripe, watch, watchGlow = "#38E0A8", line = 0.012, position, rotation, scale = 1 }) => {
  // the thumb sits on +X for a left hand seen from its back, -X for a right hand
  const s = side === "left" ? 1 : -1;
  // degrees: the root's fold, its swing away from the palm, then the two joints
  const th = (pose as HandPose).thumbOver ? [-34, 20, -4, -8] : [-18 - 30 * pose.thumb, 40 - 22 * pose.thumb, -(10 + 40 * pose.thumb), -(12 + 45 * pose.thumb)];
  return (
    <group position={position} rotation={rotation ? (rotation.map((a) => a * D) as [number, number, number]) : undefined} scale={scale}>
      {/* palm: wider at the knuckles, a knuckle ridge on the back */}
      <Toon geometry={geo.rbox(0.088, 0.1, 0.034, 0.015)} color={skin} position={[0, 0.048, 0]} scale={[1, 1, 1]} outline={line} />
      <Toon geometry={geo.capsule(0.013, 0.062)} color={skin} position={[0, 0.09, 0.004]} rotation={[0, 0, Math.PI / 2]} outline={0} />
      {/* wrist */}
      <Toon geometry={geo.cyl(0.031, 0.035, 0.07, 20)} color={skin} position={[0, -0.02, -0.002]} scale={[1.25, 1, 0.75]} outline={line} />
      {FINGERS.map((f, i) => (
        <group key={i} position={[s * f.x, f.y, 0]} rotation={[0, 0, -s * f.fan * (0.25 + 0.75 * pose.spread) * D]}>
          <Finger len={f.len} r={f.r} curl={pose.curl[i]} skin={skin} nail={nail} line={line} />
        </group>
      ))}
      {/* thumb: out from the base of the palm, folding across it */}
      <group position={[s * 0.036, 0.018, -0.008]} rotation={[th[0] * D, 0, -s * th[1] * D]}>
        <Toon geometry={geo.capsule(0.017, 0.026)} color={skin} position={[0, 0.02, 0]} outline={line} />
        <group position={[0, 0.04, 0]} rotation={[th[2] * D, 0, s * 8 * D]}>
          <Toon geometry={geo.capsule(0.0128, 0.019)} color={skin} position={[0, 0.0155, 0]} outline={line} />
          <group position={[0, 0.031, 0]} rotation={[th[3] * D, 0, 0]}>
            <Toon geometry={geo.capsule(0.0118, 0.015)} color={skin} position={[0, 0.0135, 0]} outline={line} />
            <Toon geometry={geo.rbox(0.017, 0.016, 0.006, 0.003)} color={nail} position={[0, 0.018, 0.008]} outline={line * 0.5} />
          </group>
        </group>
      </group>
      {sleeve ? (
        <group position={[0, -0.075, -0.004]}>
          <Toon geometry={geo.cyl(0.046, 0.052, 0.22, 24)} color={sleeve} position={[0, -0.11, 0]} scale={[1.15, 1, 0.9]} outline={line} />
          {sleeveStripe ? <Toon geometry={geo.cyl(0.0475, 0.048, 0.018, 24)} color={sleeveStripe} position={[0, -0.03, 0]} scale={[1.16, 1, 0.91]} outline={0} /> : null}
        </group>
      ) : null}
      {watch ? (
        <group position={[0, -0.045, 0]}>
          <Toon geometry={geo.cyl(0.035, 0.037, 0.024, 24)} color={watch} scale={[1.27, 1, 0.8]} outline={line * 0.7} />
          <Toon geometry={geo.rbox(0.044, 0.036, 0.014, 0.008)} color="#15151B" position={[0, 0, 0.029]} outline={line * 0.7} />
          <Flat geometry={geo.rbox(0.034, 0.026, 0.002, 0.005)} color={watchGlow} position={[0, 0, 0.037]} />
        </group>
      ) : null}
    </group>
  );
};
