/**
 * The set of اون موقع چند بود؟ (channels/on-moghe): everything that must look the same in every episode.
 * Episodes import it, so a fix here reaches all of them; the thing being priced and the camera work stay in
 * reels/<slug>/three/. Reference episode: reels/on-moghe-01. Not in the kit's index: import it by path.
 */
import React from "react";
import * as THREE from "three";
import type { Timing } from "../schema/timing";
import type { HumanoidSpec } from "./Humanoid";
import { clamp01, ease, mixPose, rng, wobble, type Pose, type Vec3 } from "./motion";
import type { PostOptions } from "./post";
import { Tree } from "./props";
import { DuskLights, Sky } from "./Stage";
import { Flat, geo, Toon } from "./toon";

// ---------------------------------------------------------------- look
/** Pass to setToonLook once, at the top of the episode. */
export const LOOK = { shading: "comic", outline: 1, ink: "#14101A" } as const;
/** Street shots: the background goes slightly soft. */
export const POST: PostOptions = { ssaa: 2, ao: false, dof: { aperture: 16, maxBlur: 7, foreground: false }, bloom: false, grade: { vignette: 0.25, saturation: 1.1, contrast: 0.06 } };
/** Stage, bars, field and garage: everything sharp. */
export const POST_FLAT: PostOptions = { ...POST, dof: false };

/** Shot-local frame at which the k-th word (0-based) of a beat starts, so a new voice take moves the action with it. */
export const wordClock = (timing: Timing, words: readonly { start: number }[]) => (beat: string, k: number): number => {
  const b = timing.beats.find((x) => x.id === beat);
  if (!b?.words) throw new Error(`beat ${beat} is missing or has no words`);
  return Math.round(words[b.words[0] + k].start * 30) - b.start_frame;
};

// ---------------------------------------------------------------- places
export type Mood = { top: string; horizon: string; ground: string; sun: string; sunI: number; fill: number; far: string; near: string; snow: string; skyFill: string };
/** Today: late-afternoon gold. 1390: a clear spring morning. */
export const TODAY: Mood = { top: "#E8804F", horizon: "#FFD9A0", ground: "#C9A27A", sun: "#FFE3B8", sunI: 2.5, fill: 1.15, far: "#C9849A", near: "#A8688A", snow: "#FFE9D6", skyFill: "#F3B7A0" };
export const MORNING: Mood = { top: "#2F9BE0", horizon: "#CFF0FF", ground: "#B9C7B0", sun: "#FFF8E6", sunI: 2.6, fill: 1.2, far: "#8FBBDD", near: "#6E9DC8", snow: "#FFFFFF", skyFill: "#BFE0FF" };

// materials are cached by colour, so a blend moves in 24 steps instead of making a new one every frame
const hex = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.round(t * 24) / 24).getHexString()}`;
export const mixMood = (a: Mood, b: Mood, t: number): Mood => ({
  top: hex(a.top, b.top, t),
  horizon: hex(a.horizon, b.horizon, t),
  ground: hex(a.ground, b.ground, t),
  sun: hex(a.sun, b.sun, t),
  sunI: a.sunI + (b.sunI - a.sunI) * t,
  fill: a.fill + (b.fill - a.fill) * t,
  far: hex(a.far, b.far, t),
  near: hex(a.near, b.near, t),
  snow: hex(a.snow, b.snow, t),
  skyFill: hex(a.skyFill, b.skyFill, t),
});

export const Light: React.FC<{ mood: Mood; focus?: Vec3; radius?: number }> = ({ mood, focus = [0, 0, 0], radius = 8 }) => (
  <>
    <Sky top={mood.top} horizon={mood.horizon} ground={mood.ground} sunDir={[0.5, 0.3, -1]} sunColor="#FFF3D0" sunSize={0.02} />
    <DuskLights sunDir={[0.55, 0.95, 0.75]} sunColor={mood.sun} sunIntensity={mood.sunI} sky={mood.skyFill} groundColor="#8A8078" fill={mood.fill} focus={focus} radius={radius} shadowMap={4096} />
  </>
);

const shapes = new Map<string, THREE.ShapeGeometry>();
function ridge(seed: number, width: number, height: number, part: "rock" | "snow"): THREE.ShapeGeometry {
  const key = `${seed}:${width}:${height}:${part}`;
  const hit = shapes.get(key);
  if (hit) return hit;
  const r = rng(seed);
  const n = 13;
  const pts: [number, number][] = Array.from({ length: n }, (_, i) => [-width / 2 + (i * width) / (n - 1), height * (i % 2 ? 0.72 + r() * 0.35 : 0.42 + r() * 0.22)]);
  let g: THREE.ShapeGeometry;
  if (part === "rock") {
    const s = new THREE.Shape();
    s.moveTo(-width / 2, -20);
    pts.forEach(([x, y]) => s.lineTo(x, y));
    s.lineTo(width / 2, -20);
    g = new THREE.ShapeGeometry(s);
  } else {
    // zigzag caps on the peaks only
    g = new THREE.ShapeGeometry(
      pts.flatMap(([x, y], i) => {
        if (i % 2 === 0) return [];
        const k = 0.42;
        const toward = ([qx, qy]: [number, number]): [number, number] => [x + (qx - x) * k, y + (qy - y) * k];
        const L = toward(pts[i - 1]);
        const R = toward(pts[i + 1]);
        const c = new THREE.Shape();
        c.moveTo(x, y);
        c.lineTo(...R);
        c.lineTo(x + (R[0] - x) * 0.5, (R[1] + y) / 2 - height * 0.02);
        c.lineTo(x + (R[0] - x) * 0.12, R[1] - height * 0.03);
        c.lineTo(x + (L[0] - x) * 0.45, (L[1] + y) / 2 - height * 0.02);
        c.lineTo(...L);
        c.closePath();
        return [c];
      }),
    );
  }
  shapes.set(key, g);
  return g;
}

export const Alborz: React.FC<{ mood: Mood; z?: number; y?: number; scale?: number }> = ({ mood, z = -150, y = 0, scale = 1 }) => (
  <group position={[0, y, z]} scale={scale}>
    <Flat geometry={ridge(5, 260, 46, "rock")} color={mood.far} />
    <Flat geometry={ridge(5, 260, 46, "snow")} color={mood.snow} position={[0, 0, 0.5]} />
    <Flat geometry={ridge(11, 260, 27, "rock")} color={mood.near} position={[14, 0, 12]} />
  </group>
);

/** Brick apartment block; its face is at z = 0 of its own space. */
const Block: React.FC<{ x: number; z: number; w: number; floors: number; wall: string; seed: number }> = ({ x, z, w, floors, wall, seed }) => {
  const r = rng(seed);
  const h = floors * 2.9 + 0.8;
  const cols = Math.max(2, Math.round(w / 2.3));
  return (
    <group position={[x, 0, z]}>
      <Toon geometry={geo.rbox(w, h, 6, 0.05)} color={wall} position={[0, h / 2, -3]} outline={0.011} />
      <Toon geometry={geo.rbox(w + 0.3, 0.3, 6.3, 0.04)} color="#EFE3D0" position={[0, h + 0.1, -3]} outline={0.009} />
      {Array.from({ length: floors }, (_, f) =>
        Array.from({ length: cols }, (_, c) => {
          const balcony = f > 0 && (c + f + seed) % 3 === 0;
          const dark = r() > 0.5;
          return (
            <group key={`${f}:${c}`} position={[-w / 2 + ((c + 0.5) * w) / cols, 2.1 + f * 2.9, 0.02]}>
              <Toon geometry={geo.rbox(1.35, 1.5, 0.08, 0.02)} color="#EFE3D0" outline={0.006} />
              <Toon geometry={geo.rbox(1.13, 1.28, 0.1, 0.01)} color={dark ? "#5F86A6" : "#7FA6BF"} outline={0} />
              <Toon geometry={geo.rbox(0.07, 1.28, 0.12, 0.01)} color="#EFE3D0" outline={0} />
              {balcony ? (
                <>
                  <Toon geometry={geo.rbox(1.9, 0.12, 0.8, 0.02)} color="#EFE3D0" position={[0, -0.85, 0.4]} outline={0.006} />
                  <Toon geometry={geo.rbox(1.9, 0.62, 0.05, 0.02)} color="#5C6B66" position={[0, -0.5, 0.78]} outline={0.006} />
                </>
              ) : null}
            </group>
          );
        }),
      )}
      {/* evaporative coolers on the roof: the Tehran skyline */}
      {[-0.25, 0.2].map((k) => (
        <Toon key={k} geometry={geo.rbox(1.1, 1.0, 1.1, 0.05)} color="#B9C4C6" position={[w * k, h + 0.75, -1.4]} outline={0.008} />
      ))}
    </group>
  );
};

export const Street: React.FC<{ mood: Mood }> = ({ mood }) => (
  <>
    <Alborz mood={mood} />
    <Toon geometry={geo.plane(160, 60)} color="#77727F" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 22]} castShadow={false} />
    {Array.from({ length: 12 }, (_, i) => (
      <Toon key={i} geometry={geo.plane(1.8, 0.14)} color="#F3E9D2" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[-20.6 + i * 4, 0.006, 3.4]} castShadow={false} />
    ))}
    {/* kerb, jub (the water channel) and pavement */}
    <Toon geometry={geo.rbox(90, 0.22, 0.25, 0.03)} color="#F3E9D2" position={[0, 0.06, -3.6]} outline={0.006} />
    <Toon geometry={geo.plane(90, 0.6)} color="#4E7F93" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -4.05]} castShadow={false} />
    <Toon geometry={geo.rbox(90, 0.24, 4.4, 0.03)} color="#D8CBB8" position={[0, 0.06, -6.55]} outline={0.006} castShadow={false} />
    <Toon geometry={geo.plane(90, 30)} color="#BFAF98" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -23]} castShadow={false} />
    {/* small street trees and two blocks with a gap between them for the mountains */}
    {[-2.9, 3.3, 6.6, -6.2].map((x, i) => (
      <group key={x} position={[x, 0.18, -6.4]} scale={0.5}>
        <Tree height={6.4 + (i % 2)} green={i % 2 ? "#6DB04A" : "#5C9F45"} seed={i + 4} />
      </group>
    ))}
    <Block x={-6.3} z={-13} w={6.6} floors={3} wall="#C98A5E" seed={2} />
    <Block x={6.6} z={-13} w={6.6} floors={2} wall="#E0B57E" seed={5} />
    <Block x={2.2} z={-34} w={7} floors={2} wall="#CFA58A" seed={9} />
  </>
);

// ---------------------------------------------------------------- motion and effects
export const shake = (f: number, at: number, amp: number): Vec3 =>
  f < at ? [0, 0, 0] : [Math.sin((f - at) * 2.9) * amp * Math.exp(-(f - at) / 4), Math.cos((f - at) * 3.7) * amp * Math.exp(-(f - at) / 4), 0];
export const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** The buyer: the same man in every episode, the viewer's stand-in. */
export const BUYER: HumanoidSpec = {
  skin: "#D39B74",
  hair: "#1E1612",
  hairStyle: "short",
  beard: "#2A1C16",
  shirt: "#F2B632",
  pants: "#33508F",
  shoes: "#F4F4EE",
  trim: "#D8962A",
  proportions: "hero",
  scale: 1.04,
};
/** Both hands on the head: his reaction to a price. */
export const onHead: Partial<Pose> = { armL: { root: [-146, 0, 42], mid: 138 }, armR: { root: [-146, 0, -42], mid: 138 } };
export const toward = (p: Pose, q: Partial<Pose>, t: number): Pose => mixPose(p, { ...p, ...q }, t);

/** A drop from `h` metres that lands at frame `at`: height, squash and spring travel of the thing. */
export function drop(f: number, at: number, h: number, fall = 8) {
  const t = clamp01((f - (at - fall)) / fall);
  const hop = f > at && f < at + 9 ? 0.22 * Math.min(1, h) * Math.sin(((f - at) / 9) * Math.PI) : 0;
  return {
    y: f < at ? h * (1 - t * t) : hop,
    squash: f < at ? -0.06 * t : 0.2 * Math.exp(-(f - at) / 3.2) * Math.cos((f - at) * 0.85),
    bounce: wobble(f, at, -0.07, 8, 0.28),
  };
}

export const Dust: React.FC<{ f: number; at: number; n?: number; r?: number; color?: string; seed?: number }> = ({ f, at, n = 30, r = 2.0, color = "#F1E2C6", seed = 3 }) => {
  const t = (f - at) / 20;
  if (t <= 0 || t >= 1) return null;
  const q = rng(seed);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + q() * 0.4;
        const d = r * (0.75 + 0.55 * ease.out(t)) * (0.85 + q() * 0.3);
        const s = (0.16 + q() * 0.2) * (t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75);
        const k = Math.max(0.001, s);
        return <Flat key={i} geometry={geo.sphere(1, 18)} color={color} position={[Math.cos(a) * d * 0.75, 0.12 + t * 0.6 * q(), Math.sin(a) * d]} scale={[k * 1.3, k, k * 1.3]} />;
      })}
    </>
  );
};

export const Sparkle: React.FC<{ p: Vec3; s: number; rot?: number }> = ({ p, s, rot = 0 }) =>
  s <= 0.01 ? null : (
    <group position={p} scale={s} rotation={[0, 0, rot]}>
      {[0, Math.PI / 2].map((r) => (
        <Flat key={r} geometry={geo.sphere(1, 12)} color="#FFFFFF" scale={[0.05, 0.5, 0.02]} rotation={[0, 0, r]} />
      ))}
    </group>
  );

/** Time streaks circling against the spin of the rewind; t runs 0..1 over it. They stay off the thing itself. */
export const RewindStreaks: React.FC<{ t: number }> = ({ t }) => {
  const arc = Math.sin(Math.PI * t);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const R = 2.35 + (i % 3) * 0.22;
        return (
          <Flat
            key={i}
            geometry={geo.torus(1, 0.022, 0.8)}
            color={i % 2 ? "#FFD23F" : "#FFFFFF"}
            opacity={Math.round(arc * 8) / 10 + 0.01}
            position={[0, i % 2 ? 2.0 + i * 0.07 : 0.06 + i * 0.05, 0]} // above the roof and below the sills, off the body
            rotation={[Math.PI / 2, 0, (i / 6) * Math.PI * 2 + t * 11]}
            scale={[R, R, 2.2]}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- the game-show stage
export const Rays: React.FC<{ f: number; a: string; b: string; y?: number }> = ({ f, a, b, y = 1.2 }) => (
  <group position={[0, y, -14]} rotation={[0, 0, f * 0.006]}>
    <Flat geometry={geo.plane(80, 80)} color={a} position={[0, 0, -0.2]} />
    {Array.from({ length: 12 }, (_, i) => (
      <group key={i} rotation={[0, 0, (i / 12) * Math.PI * 2]}>
        <Flat geometry={geo.cone(5.2, 40, 3)} color={b} position={[0, -20, 0]} scale={[1, 1, 0.001]} />
      </group>
    ))}
  </group>
);
export const Platform: React.FC<{ f: number; glow?: number }> = ({ f, glow = 0 }) => (
  <>
    <Toon geometry={geo.cyl(2.55, 2.55, 0.22, 64)} color="#FFD23F" position={[0, -0.11, 0]} />
    <Toon geometry={geo.cyl(2.75, 2.85, 0.3, 64)} color="#E8452F" position={[0, -0.37, 0]} />
    {Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const on = (i + Math.floor(f / 5)) % 2 === 0 || glow > 0.5;
      return <Toon key={i} geometry={geo.sphere(0.075, 12)} color={on ? "#FFF6C8" : "#B8321F"} outline={0.008} position={[Math.cos(a) * 2.82, -0.36, Math.sin(a) * 2.82]} castShadow={false} />;
    })}
    <Flat geometry={geo.plane(90, 40)} color="#1C5F8C" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.53, 6]} />
  </>
);
export const STAGE = { a: "#2A86B8", b: "#3FA7D6" };
export const StageLight: React.FC = () => <Light mood={{ ...MORNING, horizon: STAGE.b, top: STAGE.a, ground: STAGE.a }} />;
/** Ray colours: the question, then one pair per number of the count, then the answer. */
export const COUNT_RAYS = [STAGE, { a: "#C98A12", b: "#F2B632" }, { a: "#D0661C", b: "#F2842E" }, { a: "#5B2A9A", b: "#7C45C4" }] as const;
export const ANSWER_RAYS = { a: "#1E9E6A", b: "#3FD08C" } as const;

export const CONFETTI = ["#FFD23F", "#FF5A3C", "#3FD6A0", "#FFFFFF", "#8A5CF0"];
export const Confetti: React.FC<{ f: number; n?: number }> = ({ f, n = 110 }) => {
  const r = rng(21);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const v: Vec3 = [-side * (0.03 + r() * 0.2), 0.2 + r() * 0.24, (r() - 0.35) * 0.05];
        const drag = (1 - Math.exp(-f * 0.07)) / 0.07;
        const a = r() * 6;
        const w = 0.2 + r() * 0.3;
        return (
          <Flat
            key={i}
            geometry={geo.rbox(0.1, 0.15, 0.008, 0.003)}
            color={CONFETTI[i % 5]}
            position={[side * 2.15 + v[0] * drag, 0.1 + v[1] * drag - 0.0011 * f * f, 0.8 + v[2] * drag + r()]}
            rotation={[a + f * w, a * 2 + f * w * 0.7, a]}
          />
        );
      })}
    </>
  );
};

// ---------------------------------------------------------------- the bar race
export const BAR_COLORS = ["#2EC4B6", "#57C84D", "#F2C230", "#F79A2B", "#F2642E", "#DB2B39"] as const;
/** The last column is always this tall; the rest follow on one linear scale. */
export const TALLEST_BAR = 20;
export const barX = (i: number) => (i - 2.5) * 2.15;
/** A price column with the thing standing on it (children, feet on y = 0). A line each metre of height. `d` = depth. */
export const Column: React.FC<{ i: number; h: number; d?: number; children?: React.ReactNode }> = ({ i, h, d = 4.1, children }) => (
  <group position={[barX(i), 0.03, 0]}>
    <Toon geometry={geo.rbox(1.9, 1, d, 0.001)} color={BAR_COLORS[i]} position={[0, h / 2, 0]} scale={[1, Math.max(0.01, h), 1]} outline={0.014} />
    <Flat geometry={geo.rbox(1.97, 0.07, d + 0.07, 0.001)} color={LOOK.ink} position={[0, -0.012, 0]} />
    {Array.from({ length: Math.max(0, Math.floor(h - 0.15)) }, (_, k) => (
      <Flat key={k} geometry={geo.plane(1.9, 0.045)} color="#FFFFFF" opacity={0.45} position={[0, k + 1, d / 2 + 0.006]} />
    ))}
    <group position={[0, h, 0]}>{children}</group>
  </group>
);

// ---------------------------------------------------------------- the night garage of the closing question
export const NIGHT: Mood = { top: "#0E1030", horizon: "#1A1D4A", ground: "#0E1030", sun: "#FFE2A8", sunI: 1.95, fill: 0.85, far: "#1A1D4A", near: "#1A1D4A", snow: "#1A1D4A", skyFill: "#8F95E8" };
/** Back wall, roller shutter, floor with a pool of light. */
export const Garage: React.FC = () => (
  <>
    <Toon geometry={geo.plane(60, 24)} color="#3A3F86" outline={0} position={[0, 10, -5]} castShadow={false} />
    {Array.from({ length: 16 }, (_, i) => (
      <Toon key={i} geometry={geo.rbox(7.4, 0.3, 0.1, 0.04)} color={i % 2 ? "#4C52A0" : "#444A94"} position={[0, 0.2 + i * 0.33, -4.9]} outline={0.006} castShadow={false} />
    ))}
    <Toon geometry={geo.plane(60, 40)} color="#2B2E66" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
    <Flat geometry={geo.cyl(3.1, 3.1, 0.01, 64)} color="#FFE2A8" opacity={0.2} position={[0, 0.006, 0]} />
  </>
);
