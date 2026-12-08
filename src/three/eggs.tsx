import React from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp01, rng, type Vec3 } from "./motion";
import { GiftBow } from "./sedan";
import { Flat, geo, Toon } from "./toon";

/**
 * A tray (شونه) of thirty eggs, five rows of six, blown up to the size of a car so it can stand where the
 * sedan stood: 3.1 m wide (X), 2.6 m deep (Z), 0.74 m to the tops of the eggs, on y = 0. Every egg is its own
 * mesh, so a landing can make them all jump. One egg alone is the same size as in the tray.
 */

export const TRAY = { cols: 6, rows: 5, pitch: 0.5, width: 3.1, depth: 2.6, height: 0.74, /** one tray standing on another */ stack: 0.66 } as const;
export const EGG_H = 0.62;

export type EggKind = "today" | "then";
/** Today: brown eggs in blue plastic. Then: white eggs in grey paper pulp. Two or three shades, so they don't look cloned. */
const KIND: Record<EggKind, { eggs: string[]; tray: string; peg: string }> = {
  today: { eggs: ["#D9925C", "#CF8450", "#E2A06C"], tray: "#3D6FC4", peg: "#5486DA" },
  then: { eggs: ["#FFFBF0", "#F8F0DF"], tray: "#A9A79F", peg: "#C2C0B7" },
};

const cache = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key)!;
};

/** Standing on its round end, the narrow end up; bottom on y = 0. */
const eggGeometry = () =>
  once("egg", () => {
    const pts = Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI;
      const y = -Math.cos(a);
      return new THREE.Vector2(Math.max(0, 0.232 * Math.sin(a) * (1 - 0.17 * y - 0.05 * y * y)), (EGG_H / 2) * (1 + y));
    });
    return new THREE.LatheGeometry(pts, 28);
  });

/** Parts of one colour as one mesh, with normals shared at the corners so the ink hull has no cracks. */
const merged = (parts: THREE.BufferGeometry[]) => {
  const bare = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position") g.deleteAttribute(name);
    return g;
  });
  const g = mergeVertices(mergeGeometries(bare), 1e-4);
  g.computeVertexNormals();
  return g;
};
const cellX = (c: number) => (c - (TRAY.cols - 1) / 2) * TRAY.pitch;
const cellZ = (r: number) => (r - (TRAY.rows - 1) / 2) * TRAY.pitch;
const cups = () =>
  once("cups", () =>
    merged([
      geo.rbox(TRAY.width, 0.18, TRAY.depth, 0.05).clone().translate(0, 0.09, 0),
      ...Array.from({ length: TRAY.cols * TRAY.rows }, (_, i) => geo.cyl(0.244, 0.2, 0.16, 20).clone().translate(cellX(i % TRAY.cols), 0.25, cellZ(Math.floor(i / TRAY.cols)))),
    ]),
  );
/** The points that stand between the eggs. */
const pegs = () =>
  once("pegs", () =>
    merged(
      Array.from({ length: (TRAY.cols + 1) * (TRAY.rows + 1) }, (_, i) => {
        const c = i % (TRAY.cols + 1), r = Math.floor(i / (TRAY.cols + 1));
        return geo.cyl(0.035, 0.1, 0.3, 10).clone().translate((c - TRAY.cols / 2) * TRAY.pitch * 0.985, 0.31, (r - TRAY.rows / 2) * TRAY.pitch * 0.985);
      }),
    ),
  );

export const Egg: React.FC<{ kind?: EggKind; shade?: number; position?: Vec3; /** degrees */ rotation?: Vec3; squash?: number; outline?: number; shine?: boolean }> = ({
  kind = "today",
  shade = 0,
  position,
  rotation = [0, 0, 0],
  squash = 0,
  outline = 1,
  shine = true,
}) => {
  const { eggs } = KIND[kind];
  return (
    <group position={position} rotation={rotation.map((a) => (a * Math.PI) / 180) as Vec3} scale={[1 + squash * 0.5, 1 - squash, 1 + squash * 0.5]}>
      <Toon geometry={eggGeometry()} color={eggs[shade % eggs.length]} outline={0.018 * outline} />
      {shine && kind === "today" ? <Flat geometry={geo.sphere(1, 12)} color="#F6CFA6" position={[-0.07, 0.45, 0.15]} rotation={[-0.45, -0.4, 0.35]} scale={[0.026, 0.052, 0.012]} /> : null}
    </group>
  );
};

/** One egg's place in a jump: height above its cup (m), lean (degrees) and squash. */
export type EggMove = { y: number; lean: Vec3; squash: number };
const REST: EggMove = { y: 0, lean: [0, 0, 0], squash: 0 };
/**
 * All the eggs of a tray jump when something hits it at frame `at`, each to its own height (up to `h` metres)
 * and in its own time, and drop back into their cups. Pass the result to EggTray; add several with the last one winning.
 */
export const eggHop = (f: number, at: number, h: number, seed = 7) => (i: number): EggMove => {
  if (f < at) return REST;
  const r = rng(seed * 100 + i);
  const top = h * (0.45 + 0.55 * r());
  const wait = r() * 2.5;
  const dur = 8 + 10 * Math.sqrt(top);
  const t = (f - at - wait) / dur;
  const a = (r() - 0.5) * 50 * Math.min(1, h * 1.6), b = (r() - 0.5) * 50 * Math.min(1, h * 1.6);
  if (t <= 0) return REST;
  if (t < 1) return { y: top * 4 * t * (1 - t), lean: [a * Math.sin(Math.PI * t), 0, b * Math.sin(Math.PI * t)], squash: -0.08 };
  const g = f - at - wait - dur; // landed: a small wobble in the cup
  const k = Math.exp(-g / 4);
  return { y: 0, lean: [a * 0.25 * k * Math.sin(g * 1.1), 0, b * 0.25 * k * Math.sin(g * 1.1)], squash: 0.14 * k * Math.cos(g * 0.9) };
};

export const EggTray: React.FC<{
  kind?: EggKind;
  position?: Vec3;
  yaw?: number;
  pitch?: number;
  roll?: number;
  squash?: number;
  scale?: number;
  outline?: number;
  move?: (i: number) => EggMove;
  /** red ribbon around the tray with a bow in front; the number is the size of the bow, 0..1 */
  ribbon?: number;
  children?: React.ReactNode;
}> = ({ kind = "then", position = [0, 0, 0], yaw = 0, pitch = 0, roll = 0, squash = 0, scale = 1, outline = 1, move = () => REST, ribbon, children }) => {
  const D = Math.PI / 180;
  const k = KIND[kind];
  return (
    <group position={position} rotation={[pitch * D, yaw * D, roll * D]} scale={[scale * (1 + squash * 0.5), scale * (1 - squash), scale * (1 + squash * 0.5)]}>
      <Toon geometry={cups()} color={k.tray} outline={0.018 * outline} />
      <Toon geometry={pegs()} color={k.peg} outline={0.009 * outline} />
      {Array.from({ length: TRAY.cols * TRAY.rows }, (_, i) => {
        const m = move(i);
        return (
          <Egg
            key={i}
            kind={kind}
            shade={(i * 7 + Math.floor(i / 4)) % 3}
            position={[cellX(i % TRAY.cols), 0.12 + m.y, cellZ(Math.floor(i / TRAY.cols))]}
            rotation={m.lean}
            squash={m.squash}
            outline={0.75 * outline}
            shine={outline > 0.6}
          />
        );
      })}
      {ribbon === undefined ? null : (
        <>
          <Toon geometry={geo.rbox(TRAY.width + 0.06, 0.13, TRAY.depth + 0.06, 0.04)} color="#E02B3C" position={[0, 0.095, 0]} outline={0.009 * outline} />
          <GiftBow position={[0, 0.13, TRAY.depth / 2 + 0.06]} rotation={[0.25, 0, 0]} scale={1.25 * clamp01(ribbon) + Math.max(0, ribbon - 1)} />
        </>
      )}
      {children}
    </group>
  );
};
