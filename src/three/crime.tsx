import React from "react";
import * as THREE from "three";
import { getFont } from "../compositor/fonts";
import { Flat, flatMat, geo, INK, Toon } from "./toon";
import { PROPORTIONS } from "./Humanoid";
import { REST, rng, type LimbPose, type Pose, type Rot, type Vec3 } from "./motion";

/** Crime-scene kit: numbered evidence markers, police tape, a chalk outline, electric arcs and the cartoon X-ray. */

const D = Math.PI / 180;
const rot = (r: Rot): Vec3 => [r[0] * D, r[1] * D, r[2] * D];
const made = new Map<string, unknown>();
function once<T>(key: string, make: () => T): T {
  if (!made.has(key)) made.set(key, make());
  return made.get(key) as T;
}

// ---------------------------------------------------------------- evidence
/** The digit is drawn in Vazirmatn: wrap the shot in useFontsReady(["Vazirmatn"]) so it is loaded first. */
const digitTexture = (digit: string) =>
  once(`digit:${digit}`, () => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#FFD23F";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = INK;
    const f = getFont("Vazirmatn");
    ctx.font = `${f.weight} 210px ${f.family}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const m = ctx.measureText(digit);
    ctx.fillText(digit, 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });

/** Folded yellow evidence marker with a Persian digit on its front (+Z). `size` is its height in metres. */
export const EvidenceMarker: React.FC<{ digit: string; position?: Vec3; yaw?: number; size?: number; pop?: number }> = ({ digit, position = [0, 0, 0], yaw = 0, size = 0.34, pop = 1 }) =>
  pop <= 0.01 ? null : (
    <group position={position} rotation={[0, yaw * D, 0]} scale={size * pop}>
      <group position={[0, 0.47, 0.17]} rotation={[-20 * D, 0, 0]}>
        <Toon geometry={geo.rbox(0.94, 1, 0.04, 0.015)} color="#FFD23F" outline={0.014} />
        <mesh geometry={geo.plane(0.82, 0.86)} material={once(`digitmat:${digit}`, () => new THREE.MeshBasicMaterial({ map: digitTexture(digit) }))} position={[0, 0, 0.024]} />
      </group>
      <Toon geometry={geo.rbox(0.94, 1, 0.04, 0.015)} color="#E0AE1E" position={[0, 0.47, -0.17]} rotation={[20 * D, 0, 0]} outline={0.014} />
    </group>
  );

/** Yellow-and-black barrier tape between two points, sagging, with a flutter. */
export const PoliceTape: React.FC<{ from: Vec3; to: Vec3; sag?: number; height?: number; frame?: number }> = ({ from, to, sag = 0.15, height = 0.14, frame = 0 }) => {
  const tex = once("tape", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#FFD23F";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = INK;
    for (const o of [-64, 0, 64]) {
      ctx.beginPath();
      ctx.moveTo(o, 64);
      ctx.lineTo(o + 32, 64);
      ctx.lineTo(o + 96, 0);
      ctx.lineTo(o + 64, 0);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
  const N = 24;
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = Math.sin(Math.PI * t);
    const y = from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t);
    const tw = 0.02 * env * Math.sin(t * 14 + frame * 0.16);
    const x = from[0] + (to[0] - from[0]) * t;
    const z = from[2] + (to[2] - from[2]) * t;
    pos.push(x, y + height / 2, z + tw, x, y - height / 2, z - tw);
    uv.push((t * len) / (height * 2), 1, (t * len) / (height * 2), 0);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return <mesh geometry={g} material={once("tapemat", () => new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }))} />;
};

/** Chalk outline of someone who landed badly, flat on the ground, about 1.7 m long, head toward -X. */
export const ChalkOutline: React.FC<{ position?: Vec3; yaw?: number; color?: string }> = ({ position = [0, 0, 0], yaw = 0, color = "#F6F3EA" }) => {
  const g = once("chalk", () => {
    const pts: [number, number][] = [
      [-0.86, 0.0], [-0.8, 0.12], [-0.66, 0.13], [-0.57, 0.07], [-0.5, 0.2], [-0.62, 0.42], [-0.82, 0.55], [-0.78, 0.66], [-0.6, 0.6], [-0.4, 0.4], [-0.3, 0.24],
      [0.05, 0.17], [0.4, 0.3], [0.74, 0.28], [0.78, 0.42], [0.88, 0.4], [0.88, 0.16], [0.45, 0.12], [0.2, 0.0], [0.42, -0.16], [0.5, -0.44], [0.4, -0.62], [0.48, -0.7], [0.66, -0.54], [0.62, -0.12],
      [0.3, -0.16], [-0.05, -0.19], [-0.3, -0.22], [-0.24, -0.5], [-0.02, -0.62], [-0.08, -0.74], [-0.36, -0.6], [-0.48, -0.2], [-0.57, -0.08], [-0.68, -0.13], [-0.81, -0.11],
    ];
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "catmullrom", 0.5);
    const t = new THREE.TubeGeometry(curve, 220, 0.021, 6, true);
    t.scale(1, 0.15, 1);
    return t;
  });
  return <mesh geometry={g} material={flatMat(color)} position={[position[0], position[1] + 0.012, position[2]]} rotation={[0, yaw * D, 0]} />;
};

/** The folded-paper lightning sign of comics: a filled zigzag with an ink edge, unit height, centred, facing +Z. */
export const BoltIcon: React.FC<{ position?: Vec3; rotation?: Vec3; scale?: number; color?: string; ink?: string }> = ({ position, rotation, scale = 1, color = "#FFE23F", ink = INK }) => {
  const shape = (grow: number) =>
    once(`bolt:${grow}`, () => {
      const p: [number, number][] = [[0.08, 0.5], [-0.24, -0.06], [-0.03, -0.04], [-0.12, -0.5], [0.24, 0.1], [0.03, 0.08], [0.26, 0.5]];
      const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ShapeGeometry(s);
      if (!grow) return g as THREE.BufferGeometry;
      const e = new THREE.ExtrudeGeometry(s, { depth: 0.001, bevelEnabled: true, bevelSize: grow, bevelThickness: 0.001, bevelSegments: 1 });
      return e as THREE.BufferGeometry;
    });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={shape(0.045)} material={flatMat(ink)} position={[0, 0, -0.01]} />
      <mesh geometry={shape(0)} material={flatMat(color)} position={[0, 0, 0.01]} />
    </group>
  );
};

/** A jagged electric arc from `from` to `to`; change `seed` every couple of frames to make it crackle. Faces +Z. */
export const Arc: React.FC<{ from: Vec3; to: Vec3; seed: number; width?: number; jag?: number; color?: string; glow?: string }> = ({ from, to, seed, width = 0.035, jag = 0.18, color = "#FFFFFF", glow = "#58E1FF" }) => {
  const r = rng(seed * 7919 + 13);
  const N = 8;
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const n = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
  const pts = Array.from({ length: N + 1 }, (_, i) => a.clone().addScaledVector(dir, i / N).addScaledVector(n, i === 0 || i === N ? 0 : (r() * 2 - 1) * jag));
  const ribbon = (w: number) => {
    const pos: number[] = [];
    const idx: number[] = [];
    pts.forEach((p, i) => {
      const t = pts[Math.min(N, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
      const k = w * (1 - 0.75 * (i / N));
      pos.push(p.x - t.y * k, p.y + t.x * k, p.z, p.x + t.y * k, p.y - t.x * k, p.z);
      if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    return g;
  };
  const mat = (c: string) => once(`arc:${c}`, () => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false }));
  return (
    <>
      <mesh geometry={ribbon(width * 2.1)} material={mat(glow)} position={[0, 0, -0.004]} />
      <mesh geometry={ribbon(width)} material={mat(color)} position={[0, 0, 0.004]} />
    </>
  );
};

/** Four-pointed comic spark facing +Z. */
export const Spark: React.FC<{ position: Vec3; size: number; spin?: number; color?: string }> = ({ position, size, spin = 0, color = "#FFF6B8" }) =>
  size <= 0.005 ? null : (
    <group position={position} rotation={[0, 0, spin]} scale={size}>
      {[0, Math.PI / 2].map((a) => (
        <Flat key={a} geometry={geo.sphere(1, 12)} color={color} scale={[0.13, 1, 0.03]} rotation={[0, 0, a]} />
      ))}
      {[Math.PI / 4, -Math.PI / 4].map((a) => (
        <Flat key={a} geometry={geo.sphere(1, 12)} color="#58E1FF" scale={[0.08, 0.6, 0.02]} rotation={[0, 0, a]} />
      ))}
    </group>
  );

// ---------------------------------------------------------------- the cartoon X-ray
const { LEG, THIGH, SHIN, UPPER, FORE, SHOULDER_Y, NECK_Y, HEAD_R } = PROPORTIONS;
const BONE = "#FFFFFF";
const bone = (c: string, order: number) => once(`bone:${c}:${order}`, () => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }));
const B: React.FC<{ g: THREE.BufferGeometry; p?: Vec3; r?: Vec3; s?: Vec3 | number; c?: string; o?: number }> = ({ g, p, r, s, c = BONE, o = 5 }) => (
  <mesh geometry={g} material={bone(c, o)} renderOrder={o} position={p} rotation={r} scale={s} />
);
/** A long bone along -Y from the joint, with knuckle ends. */
const Long: React.FC<{ len: number; r?: number }> = ({ len, r = 0.017 }) => (
  <>
    <B g={geo.capsule(r, len - 0.07)} p={[0, -len / 2, 0]} />
    {[-0.035, -len + 0.035].flatMap((y) => [-1, 1].map((s) => <B key={`${y}${s}`} g={geo.sphere(r * 1.45, 12)} p={[s * r * 0.95, y, 0]} />))}
  </>
);

/**
 * What a shock shows: the body as a dark glowing silhouette with its skeleton inside, in the same pose as a
 * hero Humanoid (same spec scale). Swap it with the Humanoid for a few frames at a time.
 */
export const XRay: React.FC<{ pose?: Pose; position?: Vec3; yaw?: number; scale?: number; body?: string; glow?: string }> = ({ pose = REST, position = [0, 0, 0], yaw = 0, scale = 1, body = "#151A52", glow = "#E9FDFF" }) => {
  const skin = { color: body, ink: glow, outline: 0.026, castShadow: false, receiveShadow: false };
  const limb = (p: LimbPose, at: Vec3, upper: number, lower: number, r: number, kind: "arm" | "leg") => (
    <group position={at} rotation={rot(p.root)}>
      <Toon geometry={geo.capsule(r, upper - r)} position={[0, -upper / 2, 0]} {...skin} />
      <Long len={upper} r={kind === "leg" ? 0.02 : 0.016} />
      <group position={[0, -upper, 0]} rotation={[(kind === "leg" ? p.mid : -p.mid) * D, 0, 0]}>
        <Toon geometry={geo.capsule(r * 0.88, lower - r)} position={[0, -lower / 2, 0]} {...skin} />
        <Long len={lower} r={0.015} />
        {kind === "arm" ? (
          <group position={[0, -lower - 0.06, 0]}>
            <Toon geometry={geo.sphere(0.07, 16)} scale={[0.95, 1.2, 0.6]} {...skin} />
            {[-1.5, -0.5, 0.5, 1.5].map((k) => (
              <B key={k} g={geo.capsule(0.0075, 0.075)} p={[k * 0.021, -0.025, 0]} r={[0, 0, k * 0.14]} />
            ))}
          </group>
        ) : (
          <group position={[0, -lower - 0.035, 0.045]}>
            <Toon geometry={geo.rbox(0.1, 0.075, 0.23, 0.035)} {...skin} />
            {[-1, 0, 1].map((k) => (
              <B key={k} g={geo.capsule(0.009, 0.13)} p={[k * 0.026, 0, 0.01]} r={[Math.PI / 2, 0, 0]} />
            ))}
          </group>
        )}
      </group>
    </group>
  );
  return (
    <group position={position} rotation={[0, yaw * D, 0]} scale={scale}>
      <group position={[0, LEG + pose.hipsY, 0]} rotation={rot(pose.hips)}>
        <Toon geometry={geo.capsule(0.13, 0.05)} position={[0, 0.02, 0]} scale={[1.05, 0.9, 0.8]} {...skin} />
        <B g={geo.torus(0.062, 0.021)} p={[0.056, 0.03, 0]} s={[1, 0.8, 0.5]} />
        <B g={geo.torus(0.062, 0.021)} p={[-0.056, 0.03, 0]} s={[1, 0.8, 0.5]} />
        {limb(pose.legL, [0.085, 0, 0], THIGH, SHIN, 0.074, "leg")}
        {limb(pose.legR, [-0.085, 0, 0], THIGH, SHIN, 0.074, "leg")}
        <group position={[0, 0.06, 0]} rotation={rot(pose.spine)}>
          <Toon geometry={geo.sphere(0.2, 32)} position={[0, 0.27, 0]} scale={[0.98, 1.4, 0.6]} {...skin} />
          {Array.from({ length: 9 }, (_, i) => (
            <B key={i} g={geo.rbox(0.036, 0.034, 0.03, 0.01)} p={[0, 0.02 + i * 0.055, 0]} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <B key={i} g={geo.torus(1, 0.075)} p={[0, 0.2 + i * 0.056, 0]} r={[Math.PI / 2 - 0.25, 0, 0]} s={[[0.11, 0.135, 0.145, 0.135, 0.105][i], 0.075, 0.13]} />
          ))}
          <B g={geo.capsule(0.013, 0.17)} p={[0, 0.34, 0.07]} />
          {[-1, 1].map((s) => (
            <B key={s} g={geo.capsule(0.012, 0.15)} p={[s * 0.1, SHOULDER_Y, 0.03]} r={[0, 0, Math.PI / 2 - s * 0.08]} />
          ))}
          {limb(pose.armL, [0.2, SHOULDER_Y, 0], UPPER, FORE, 0.062, "arm")}
          {limb(pose.armR, [-0.2, SHOULDER_Y, 0], UPPER, FORE, 0.062, "arm")}
          <group position={[0, NECK_Y + 0.048, 0]} rotation={rot(pose.head)} scale={0.74}>
            <Toon geometry={geo.sphere(HEAD_R)} position={[0, HEAD_R, 0]} scale={[1.05, 1.3, 1.1]} {...skin} />
            <B g={geo.sphere(0.135, 24)} p={[0, HEAD_R * 1.2, 0]} s={[0.95, 0.95, 0.9]} />
            <B g={geo.rbox(0.15, 0.1, 0.1, 0.03)} p={[0, HEAD_R * 0.5, 0.02]} />
            {[-1, 1].map((s) => (
              <B key={s} g={geo.sphere(0.04, 16)} p={[s * 0.052, HEAD_R * 1.12, 0.11]} s={[1, 1.15, 0.3]} c={body} o={6} />
            ))}
            <B g={geo.cone(0.018, 0.035, 3)} p={[0, HEAD_R * 0.82, 0.12]} c={body} o={6} />
            <B g={geo.rbox(0.13, 0.009, 0.01, 0.002)} p={[0, HEAD_R * 0.47, 0.1]} c={body} o={6} />
            {[-2, -1, 0, 1, 2].map((k) => (
              <B key={k} g={geo.rbox(0.007, 0.06, 0.01, 0.002)} p={[k * 0.026, HEAD_R * 0.47, 0.1]} c={body} o={6} />
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

/** Puffs of smoke drifting up from `at`, looping; `amount` 0..1. */
export const SmokePuffs: React.FC<{ at: Vec3; frame: number; amount?: number; n?: number; color?: string; size?: number; spread?: number }> = ({ at, frame, amount = 1, n = 7, color = "#C9CBE0", size = 0.1, spread = 0.18 }) => {
  if (amount <= 0.01) return null;
  const r = rng(77);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const x = (r() - 0.5) * spread;
        const z = (r() - 0.5) * spread;
        const t = ((frame / 34 + i / n) % 1 + 1) % 1;
        const s = size * amount * (0.5 + t) * Math.sin(Math.PI * Math.min(1, t * 1.02));
        return s < 0.004 ? null : <Toon key={i} geometry={geo.sphere(1, 16)} color={color} castShadow={false} outline={0.01} position={[at[0] + x + 0.08 * Math.sin(t * 5 + i), at[1] + t * 0.85, at[2] + z]} scale={s} />;
      })}
    </>
  );
};
