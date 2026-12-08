import React from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { geo, Toon } from "./toon";

/**
 * Comic-book body parts for Humanoid's "hero" proportions: a sculpted V-shaped shirt torso (broad chest,
 * narrow waist, chest planes) with a collar, a hem that overhangs the shorts and inked cloth folds;
 * cuffs for sleeves and shorts legs. Metres, in the spine group's frame (waist at y 0, facing +Z).
 */

const D = Math.PI / 180;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerpTable = (pts: [number, number][], x: number): number => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++)
    if (x <= pts[i][0]) {
      const [x0, v0] = pts[i - 1];
      const [x1, v1] = pts[i];
      const t = (x - x0) / (x1 - x0);
      return v0 + (v1 - v0) * (t * t * (3 - 2 * t));
    }
  return pts[pts.length - 1][1];
};

/** Torso height span in the spine frame. */
const BOTTOM = -0.04;
const TOP = 0.52;
// half-width and half-depth along the height (h = 0 bottom .. 1 top), before the rounded caps
const WIDTH: [number, number][] = [[0, 0.142], [0.18, 0.13], [0.42, 0.155], [0.66, 0.19], [0.8, 0.205], [1, 0.2]];
const DEPTH: [number, number][] = [[0, 0.112], [0.2, 0.1], [0.5, 0.112], [0.7, 0.122], [0.85, 0.11], [1, 0.09]];

/** A point on the torso surface: h 0..1 up the body, th radians around (0 = front, + toward its left, +X). */
export function torsoPoint(b: number, h: number, th: number): THREE.Vector3 {
  const cap = h > 0.74 ? Math.sqrt(Math.max(0, 1 - ((h - 0.74) / 0.26) ** 2)) : 1; // traps slope from the neck to the shoulders
  const nx = Math.sin(th);
  const nz = Math.cos(th);
  let w = lerpTable(WIDTH, h) * b * (0.42 + 0.58 * cap);
  let d = lerpTable(DEPTH, h) * (0.6 + 0.4 * cap);
  // chest planes: two pecs over the front, a little flatter back
  if (nz > 0) {
    const pec = Math.exp(-(((Math.abs(nx) * w - 0.075 * b) / 0.06) ** 2)) * Math.exp(-(((h - 0.68) / 0.12) ** 2));
    d += 0.018 * pec * nz;
  } else d *= 0.95;
  // lats: the back flares under the arms
  w *= 1 + 0.04 * Math.exp(-(((h - 0.6) / 0.15) ** 2)) * Math.abs(nx);
  const y = BOTTOM + (TOP - BOTTOM) * (h > 0.74 ? 0.74 + 0.26 * (1 - Math.cos(((h - 0.74) / 0.26) * Math.PI * 0.5)) : h);
  return new THREE.Vector3(nx * w, y, nz * d);
}

const torsos = new Map<number, THREE.BufferGeometry>();
function torsoGeo(b: number): THREE.BufferGeometry {
  const hit = torsos.get(b);
  if (hit) return hit;
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 48, 40);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const h = (Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5) ** 1; // 0 bottom pole .. 1 top pole
    const p = torsoPoint(b, h, Math.atan2(x, z));
    // let the bottom pole close (it hides inside the shorts)
    const r = Math.sqrt(x * x + z * z);
    const close = h < 0.08 ? smooth(0, 0.08, h) : 1;
    pos.setXYZ(i, p.x * (r < 1e-6 ? 0 : close), p.y, p.z * (r < 1e-6 ? 0 : close));
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  torsos.set(b, g);
  return g;
}

/** Fold line colour: darker for light cloth, a cool highlight for very dark cloth (where ink would vanish). */
export function foldColor(cloth: string): string {
  const c = new THREE.Color(cloth);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.l < 0.16) return `#${new THREE.Color().setHSL(0.66, 0.12, 0.32).getHexString()}`;
  return `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.05), hsl.l * 0.45).getHexString()}`;
}

const UP = new THREE.Vector3(0, 1, 0);
/** A crease stroke along the torso surface from (h0, th0) to (h1, th1), degrees for th. */
const Crease: React.FC<{ b: number; from: [number, number]; to: [number, number]; color: string; w?: number }> = ({ b, from, to, color, w = 0.0032 }) => {
  const a = torsoPoint(b, from[0], from[1] * D);
  const c = torsoPoint(b, to[0], to[1] * D);
  const mid = torsoPoint(b, (from[0] + to[0]) / 2, ((from[1] + to[1]) / 2) * D);
  const out = new THREE.Vector3(mid.x, 0, mid.z).normalize().multiplyScalar(0.004);
  const dir = c.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return <Toon geometry={geo.capsule(w, Math.max(0.002, len - 2 * w))} color={color} outline={0} position={mid.add(out).toArray()} rotation={[e.x, e.y, e.z]} />;
};

// creases: [from h, th] -> [to h, th]; mirrored ones get both sides
const FOLDS_MIRROR: [[number, number], [number, number], number?][] = [
  [[0.7, 62], [0.5, 34]], // armpit pull toward the chest
  [[0.62, 70], [0.44, 50], 0.0028],
  [[0.2, 30], [0.15, 12]], // bunching above the tuck
  [[0.26, 48], [0.2, 28], 0.0028],
  [[0.32, 85], [0.18, 78], 0.0028], // side seam fold
];
const FOLDS_ONE: [[number, number], [number, number], number?][] = [
  [[0.13, -6], [0.16, 8], 0.0026],
  [[0.36, -14], [0.3, 4], 0.0024],
];

export const HeroTorso: React.FC<{ b: number; shirt: string; trim?: string; neckR: number; neckY: number; folds?: boolean }> = ({ b, shirt, trim, neckR, neckY, folds = true }) => {
  const fold = foldColor(shirt);
  const collar = trim ?? shirt;
  return (
    <group>
      <Toon geometry={torsoGeo(b)} color={shirt} />
      {/* hem: the shirt's lower edge flares a little over the shorts */}
      <Toon geometry={geo.cyl(0.143 * b, 0.152 * b, 0.05, 40)} color={shirt} position={[0, 0.0, 0]} scale={[1, 1, 0.8]} outline={0.008} />
      {/* collar: a ribbed band round the neck with a short V at the front */}
      <Toon geometry={geo.torus(neckR + 0.008, 0.012)} color={collar} position={[0, neckY - 0.022, 0.0]} rotation={[Math.PI / 2 + 0.32, 0, 0]} scale={[1.06, 1, 1]} outline={0.006} />
      {[-1, 1].map((sx) => (
        <Crease key={sx} b={b} from={[0.955, sx * 22]} to={[0.875, 0]} color={collar} w={0.009} />
      ))}
      {(folds ? FOLDS_MIRROR : []).flatMap(([a, c, w], i) =>
        [-1, 1].map((sx) => <Crease key={`f${i}${sx}`} b={b} from={[a[0], a[1] * sx]} to={[c[0], c[1] * sx]} color={fold} w={w} />),
      )}
      {(folds ? FOLDS_ONE : []).map(([a, c, w], i) => (
        <Crease key={`o${i}`} b={b} from={a} to={c} color={fold} w={w} />
      ))}
    </group>
  );
};

const bands = new Map<string, THREE.BufferGeometry>();
/** A ring of cloth on the torso surface between heights h0 and h1 (0..1). */
function bandGeo(b: number, h0: number, h1: number): THREE.BufferGeometry {
  const key = `${b}:${h0}:${h1}`;
  const hit = bands.get(key);
  if (hit) return hit;
  const N = 64;
  const M = 4;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      const p = torsoPoint(b, h0 + ((h1 - h0) * j) / M, th);
      const out = new THREE.Vector3(Math.sin(th), 0, Math.cos(th)).multiplyScalar(0.003);
      pos.push(p.x + out.x, p.y, p.z + out.z);
      if (j < M && i < N) {
        const a = j * (N + 1) + i;
        idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  bands.set(key, g);
  return g;
}
/** Horizontal stripes on the hero torso (a burglar's jumper, a sailor shirt). */
export const HeroStripes: React.FC<{ b: number; color: string }> = ({ b, color }) => (
  <>
    {[0.16, 0.32, 0.48, 0.64].map((h) => (
      <Toon key={h} geometry={bandGeo(b, h, h + 0.075)} color={color} outline={0} />
    ))}
  </>
);

/**
 * A cloth cuff over the top of a limb segment (a short sleeve, a shorts leg): flares out to its hem, with an
 * optional trim ring and a fold. In the limb's frame: the joint at the origin, the segment along -Y.
 */
export const Cuff: React.FC<{ r: number; length: number; color: string; trim?: string; flare?: number; fold?: boolean }> = ({ r, length, color, trim, flare = 1.32, fold = true }) => (
  <group>
    <Toon geometry={geo.cyl(r * 1.12, r * flare, length, 28)} color={color} position={[0, -length / 2, 0]} outline={0.008} />
    {trim ? <Toon geometry={geo.cyl(r * flare + 0.002, r * flare + 0.004, 0.014, 28)} color={trim} position={[0, -length + 0.008, 0]} outline={0.004} /> : null}
    {fold
      ? [0.5, -0.9].map((a, i) => (
          <Toon
            key={i}
            geometry={geo.capsule(0.0026, length * 0.42)}
            color={foldColor(color)}
            outline={0}
            position={[Math.sin(a) * r * 1.27, -length * 0.62, Math.cos(a) * r * 1.27]}
            rotation={[0.25 * Math.cos(a), 0, -0.25 * Math.sin(a) + (i ? 0.3 : -0.3)]}
          />
        ))
      : null}
  </group>
);

/** Football shorts: a waistband and seat over the pelvis; the legs are Cuffs on the thighs. */
export const HeroShorts: React.FC<{ b: number; color: string }> = ({ b, color }) => (
  <group>
    <Toon geometry={geo.capsule(0.135 * b, 0.07)} color={color} position={[0, -0.025, 0]} scale={[1.02, 0.74, 0.72]} />
  </group>
);
