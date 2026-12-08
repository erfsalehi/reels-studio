import React from "react";
import * as THREE from "three";
import { geo, Toon } from "./toon";
import { surface } from "./heroHead";
import { PROPORTIONS } from "./Humanoid";

/**
 * Things a hero-proportioned Humanoid wears on its head. Put them in `slots.head`: they use the head
 * group's own units (radius R, head centre at y = R, face toward +Z).
 */

const R = PROPORTIONS.HEAD_R;
const D = Math.PI / 180;
const made = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key)!;
};

/** A cloth patch that follows the face between two edge curves (y in units of R at x in units of R). */
const facePatch = (key: string, half: number, lo: (x: number) => number, hi: (x: number) => number, off: number) =>
  once(key, () => {
    const NX = 36;
    const NY = 8;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const x = -half + (2 * half * i) / NX;
        const y = lo(x) + ((hi(x) - lo(x)) * j) / NY;
        pos.push(x * R * (1 + off), y * R, surface(R, x * R, y * R) + off * R);
        if (i < NX && j < NY) {
          const a = j * (NX + 1) + i;
          idx.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });

/** A burglar's eye mask: the eyes stay visible on it. */
export const EyeMask: React.FC<{ color?: string }> = ({ color = "#17151F" }) => (
  <group>
    <Toon geometry={facePatch("mask", 0.76, (x) => 0.8 + 0.1 * Math.exp(-((x / 0.14) ** 2)) + 0.06 * x * x, () => 1.27, 0.012)} color={color} side={THREE.DoubleSide} outline={0} />
    {/* strap round the head */}
    <Toon geometry={geo.torus(1, 0.05)} color={color} position={[0, R * 1.06, -0.004]} rotation={[Math.PI / 2, 0, 0]} scale={[R * 0.9, R * 0.97, R * 1.3]} outline={0} />
  </group>
);

/** Knitted beanie with a turned-up cuff. `lift` 0..1 pops it off the head. */
export const Beanie: React.FC<{ color?: string; cuff?: string; lift?: number }> = ({ color = "#23202E", cuff = "#34303F", lift = 0 }) => (
  <group position={[0, R * (1.5 + lift * 0.9), -0.012]} rotation={[-12 * D - lift * 0.25, 0, lift * 0.2]}>
    <Toon geometry={once("beanie", () => new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52))} color={color} scale={[R * 1.0, R * 1.02, R * 1.12]} />
    <Toon geometry={geo.cyl(1, 1.02, 0.34, 40)} color={cuff} scale={[R * 1.05, R, R * 1.16]} position={[0, R * 0.04, 0]} outline={0.01} />
    <Toon geometry={geo.sphere(0.028, 16)} color={cuff} position={[0, R * 1.06, 0]} outline={0.008} />
  </group>
);

/** A big drooping moustache. */
export const Moustache: React.FC<{ color?: string }> = ({ color = "#B9B6BE" }) => (
  <group position={[0, R * 0.64, surface(R, 0, R * 0.64) + 0.008]}>
    {[-1, 1].map((s) => (
      <group key={s}>
        <Toon geometry={geo.capsule(0.0155, 0.034)} color={color} outline={0.005} position={[s * 0.022, 0, 0]} rotation={[0, 0, Math.PI / 2 - s * 0.3]} />
        <Toon geometry={geo.capsule(0.0115, 0.026)} color={color} outline={0.005} position={[s * 0.052, -0.017, -0.009]} rotation={[0, 0, Math.PI / 2 - s * 0.95]} />
      </group>
    ))}
  </group>
);
