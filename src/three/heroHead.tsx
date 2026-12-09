import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { geo, INK, Toon } from "./toon";
import { rng } from "./motion";
import { foldColor } from "./heroBody";

/**
 * Comic-book head for Humanoid's "hero" proportions: a sculpted skull with a jaw and a square chin,
 * hair and beard as shells that follow the skull to a clean hairline, almond eyes with an inked lid,
 * thick brows, a nose with a bridge, a mouth that shouts with teeth, and ink creases when angry.
 * Units are the head's own (radius R, head centre at y = R, face toward +Z); Humanoid scales the group.
 */

const D = Math.PI / 180;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Piecewise-linear lookup over [angle, value] pairs (angle in degrees, 0 = front, 180 = back). */
const table = (pts: [number, number][], a: number): number => {
  for (let i = 1; i < pts.length; i++)
    if (a <= pts[i][0]) {
      const [a0, v0] = pts[i - 1];
      const [a1, v1] = pts[i];
      return v0 + ((v1 - v0) * (a - a0)) / (a1 - a0);
    }
  return pts[pts.length - 1][1];
};

/** Skull shape, from a point on the unit sphere to head units / R (centre at the origin). */
const skull = (x: number, y: number, z: number): [number, number, number] => {
  let X = x * 0.85;
  let Y = y * 1.12;
  let Z = z * 0.98;
  if (y < 0) {
    const t = -y;
    X *= 1 - 0.24 * t * t; // jaw narrows toward the chin
    if (z > 0) Z += 0.15 * t * t * z; // chin forward
    Y = -1.12 * (t - 0.2 * t * t * t); // flatter, squarer chin
    // jawline: the back of the lower skull tucks up toward the ear, the neck takes over there
    Y *= 1 - 0.5 * Math.max(0, -z) * smooth(0, 0.7, t);
    if (z < 0.2) X *= 1 - 0.12 * smooth(0.2, -0.6, z) * t;
  } else X *= 1 - 0.07 * y * y; // a little narrower at the temples
  X *= 1 + 0.03 * Math.exp(-(((y + 0.05) / 0.16) ** 2)) * Math.max(0, z); // cheekbones
  if (z < 0) Z *= 1 - 0.06 * Math.max(0, -y); // flatter nape
  return [X, Y, Z];
};

/** Hairline height (unit-sphere y) around the head. */
const HAIRLINE: [number, number][] = [[0, 0.5], [30, 0.47], [62, 0.38], [76, 0.12], [86, -0.04], [94, 0.22], [112, 0.12], [150, -0.4], [180, -0.48]];
/** Beard line: the beard grows below it. */
const BEARD: [number, number][] = [[0, -0.62], [22, -0.56], [45, -0.44], [62, -0.3], [76, -0.12], [86, 0.02], [92, 0.1], [102, -0.05], [116, -0.5], [130, -1.2], [180, -1.2]];

type ShellKind = "skin" | "hair" | "beard";
const shells = new Map<string, THREE.BufferGeometry>();
/** The skull ("skin"), or a hair/beard shell: the skull pushed out where it grows and pushed inside elsewhere. */
function shell(R: number, kind: ShellKind): THREE.BufferGeometry {
  const key = `${kind}:${R}`;
  const hit = shells.get(key);
  if (hit) return hit;
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 48, 36);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  g = mergeVertices(g);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.abs(Math.atan2(x, z)) / D;
    let off = 0;
    if (kind === "hair") {
      const line = table(HAIRLINE, a);
      const grow = smooth(line - 0.05, line + 0.03, y);
      off = -0.1 + grow * (0.15 + 0.1 * Math.max(0, y)); // more volume on top
    } else if (kind === "beard") {
      const line = table(BEARD, a);
      const grow = 1 - smooth(line - 0.03, line + 0.05, y);
      off = -0.1 + grow * 0.15;
    }
    const [X, Y, Z] = skull(x, y, z);
    pos.setXYZ(i, (X + x * off) * R, (Y + y * off) * R + R, (Z + z * off) * R);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  shells.set(key, g);
  return g;
}

/** z of the skull's front surface at (x, y) in head units (y from the head group's origin). */
const fronts = new Map<number, THREE.Mesh>();
const ray = new THREE.Raycaster();
export const surface = (R: number, x: number, y: number): number => {
  let m = fronts.get(R);
  if (!m) {
    m = new THREE.Mesh(shell(R, "skin"), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    fronts.set(R, m);
  }
  ray.set(new THREE.Vector3(x, y, R * 3), new THREE.Vector3(0, 0, -1));
  const h = ray.intersectObject(m, false)[0];
  return h ? h.point.z : 0;
};

export type HeroFaceProps = {
  R: number;
  skin: string;
  hair: string;
  /** Iris colour. */
  eyes?: string;
  beard?: string;
  /** 0..1 open shout. */
  mouth?: number;
  /** Degrees; positive pulls the brows down and in (anger). */
  brow?: number;
};

export const HeroFace: React.FC<HeroFaceProps> = ({ R, skin, hair, eyes = "#4B2E1E", beard, mouth = 0, brow = 0 }) => {
  const angry = brow > 12 || mouth > 0.3;
  const eyeY = R * 1.06;
  const eyeX = R * 0.35;
  const eyeZ = surface(R, eyeX, eyeY) - 0.011;
  const browDrop = Math.max(0, brow) * 0.00022;
  const mouthY = R * 0.5;
  const mouthZ = surface(R, 0, mouthY) - 0.003;
  const open = Math.max(0, Math.min(1, mouth));
  const sy = 0.35 + 0.85 * open;
  const nose = (y: number, x = 0) => surface(R, x, R * y);
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * eyeX, eyeY, eyeZ]} rotation={[0, sx * 0.22, 0]}>
          {/* almond white, iris, pupil, glint */}
          <Toon geometry={geo.sphere(0.03, 20)} color="#F7F4EE" outline={0.004} scale={[1.3, 0.64 - browDrop * 8, 0.5]} />
          <Toon geometry={geo.sphere(0.0155, 16)} color={eyes} outline={0} position={[0, -0.001, 0.0095]} scale={[1, 1, 0.45]} />
          <Toon geometry={geo.sphere(0.008, 12)} color="#0B0A0D" outline={0} position={[0, -0.001, 0.0135]} scale={[1, 1, 0.4]} />
          <Toon geometry={geo.sphere(0.0038, 8)} color="#FFFFFF" outline={0} position={[sx * 0.004 + 0.002, 0.005, 0.0165]} />
          {/* inked upper lid with a flick at the outer corner */}
          <Toon geometry={geo.capsule(0.0055, 0.06)} color={INK} outline={0} position={[0, 0.0172 - browDrop * 4, 0.006]} rotation={[0, 0, Math.PI / 2 - sx * 0.1 + sx * brow * 0.15 * D]} />
          <Toon geometry={geo.capsule(0.004, 0.015)} color={INK} outline={0} position={[sx * 0.039, 0.011, 0.002]} rotation={[0, 0, Math.PI / 2 - sx * 0.75]} />
          {/* brow: thick inner end, tapering out */}
          <group position={[0, 0.044 - browDrop * 5, 0.012]} rotation={[0, 0, sx * (0.06 + brow * D)]}>
            <Toon geometry={geo.capsule(0.0085, 0.048)} color={hair} outline={0.003} rotation={[0, 0, Math.PI / 2]} />
            <Toon geometry={geo.sphere(0.0115, 12)} color={hair} outline={0.003} position={[-sx * 0.023, 0.001, 0]} scale={[1.2, 0.9, 0.8]} />
          </group>
        </group>
      ))}
      {/* frown crease between the brows */}
      {angry
        ? [-1, 1].map((sx) => (
            <Toon key={`c${sx}`} geometry={geo.capsule(0.0022, 0.01)} color={INK} outline={0} position={[sx * 0.007, eyeY + 0.026, surface(R, sx * 0.007, eyeY + 0.026) + 0.001]} rotation={[0, 0, sx * 0.2]} />
          ))
        : null}
      {/* nose: bridge, tip, wings */}
      <Toon geometry={geo.capsule(0.0085, 0.036)} color={skin} outline={0.003} position={[0, R * 0.92, nose(0.92) + 0.001]} rotation={[-0.42, 0, 0]} />
      <Toon geometry={geo.sphere(0.0155, 16)} color={skin} outline={0.0035} position={[0, R * 0.77, nose(0.77) + 0.006]} scale={[1.1, 0.85, 0.9]} />
      {[-1, 1].map((sx) => (
        <Toon key={`n${sx}`} geometry={geo.sphere(0.0085, 12)} color={skin} outline={0.0025} position={[sx * 0.015, R * 0.745, nose(0.745, sx * 0.015) + 0.001]} />
      ))}
      {/* ink creases from the nose to the mouth corners when angry */}
      {angry && !beard
        ? [-1, 1].map((sx) => (
            <Toon key={`l${sx}`} geometry={geo.capsule(0.0024, 0.026)} color={INK} outline={0} position={[sx * 0.034, R * 0.63, nose(0.63, sx * 0.034) + 0.002]} rotation={[0, 0, sx * 0.4]} />
          ))
        : null}
      {beard ? (
        <>
          <Toon geometry={shell(R, "beard")} color={beard} outline={0.006} />
          {/* moustache */}
          {[-1, 1].map((sx) => (
            <Toon key={`m${sx}`} geometry={geo.capsule(0.01, 0.032)} color={beard} outline={0.0035} position={[sx * 0.018, R * 0.64, nose(0.64, sx * 0.018) + 0.006]} rotation={[0, 0, Math.PI / 2 - sx * 0.32]} />
          ))}
        </>
      ) : null}
      {/* mouth */}
      <group position={[0, mouthY, mouthZ]} rotation={[0.2, 0, 0]}>
        {open > 0.05 ? (
          <>
            <Toon geometry={geo.sphere(0.03, 20)} color="#3E1119" outline={0.004} scale={[1.25, sy, 0.45]} />
            <Toon geometry={geo.rbox(0.048, 0.01, 0.012, 0.004)} color="#FBF8F2" outline={0} position={[0, 0.03 * sy * 0.72, 0.004]} />
            <Toon geometry={geo.sphere(0.019, 12)} color="#C8505C" outline={0} position={[0, -0.03 * sy * 0.55, 0.006]} scale={[1.3, 0.55, 0.6]} />
          </>
        ) : (
          // a closed mouth: an inked line that turns down when angry and up otherwise, weighted at the corners, over a lower-lip shadow
          <>
            <Toon
              geometry={geo.torus(0.05, 0.0046, Math.PI * 0.36)}
              color={INK}
              outline={0}
              position={[0, angry ? -0.046 : 0.038, 0]}
              rotation={[0, 0, (angry ? Math.PI / 2 : (3 * Math.PI) / 2) - Math.PI * 0.18]}
            />
            {[-1, 1].map((sx) => (
              <Toon key={sx} geometry={geo.sphere(0.0062, 10)} color={INK} outline={0} position={[sx * 0.0268, -0.004, -0.001]} scale={[1.2, 0.9, 0.6]} />
            ))}
            {beard ? null : <Toon geometry={geo.capsule(0.003, 0.014)} color={foldColor(skin)} outline={0} position={[0, angry ? -0.02 : -0.027, 0.001]} rotation={[0, 0, Math.PI / 2]} />}
          </>
        )}
      </group>
      {/* ears */}
      {[-1, 1].map((sx) => (
        <group key={`e${sx}`} position={[sx * R * 0.86, R * 0.98, -0.018]}>
          <Toon geometry={geo.sphere(0.03, 12)} color={skin} outline={0.006} scale={[0.5, 1.05, 0.8]} />
          <Toon geometry={geo.sphere(0.012, 8)} color={skin} outline={0.003} position={[sx * 0.008, -0.002, 0.004]} scale={[0.6, 1.2, 0.6]} />
        </group>
      ))}
    </group>
  );
};

let lock: THREE.BufferGeometry | undefined;
/** One tuft of hair: a blunt root swelling a third of the way up and drawn out to a point, along +Y, centred. */
function lockGeo(): THREE.BufferGeometry {
  if (!lock) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new THREE.Vector2(Math.max(1e-4, 0.031 * Math.sin(Math.PI * t ** 0.62) ** 0.9), (t - 0.5) * 0.1));
    }
    lock = new THREE.LatheGeometry(pts, 12);
  }
  return lock;
}

const UP = new THREE.Vector3(0, 1, 0);
const orient = (dir: THREE.Vector3): [number, number, number] => {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
  return [e.x, e.y, e.z];
};

/** Hair: a shell to a clean hairline, plus a few chunky locks ("short" sweeps a fringe up, "slick" none, "curly" puffs). */
export const HeroHair: React.FC<{ R: number; color: string; style: "short" | "slick" | "curly"; seed?: number }> = ({ R, color, style, seed = 5 }) => {
  const locks = useMemo(() => {
    const r = rng(seed);
    const out: { p: [number, number, number]; rot: [number, number, number]; s: number }[] = [];
    if (style === "slick") return out;
    const n = style === "curly" ? 40 : 15;
    for (let i = 0; i < n; i++) {
      const front = style === "short" && i < 7;
      const th = front ? (i - 3) * 15 * D + (r() - 0.5) * 6 * D : (r() * 2 - 1) * (style === "curly" ? 175 : 100) * D;
      const y = front ? table(HAIRLINE, Math.abs(th) / D) + 0.08 : style === "curly" ? 0.35 + r() * 0.6 : 0.6 + r() * 0.35;
      const c = Math.sqrt(Math.max(0, 1 - y * y));
      const n3 = new THREE.Vector3(c * Math.sin(th), y, c * Math.cos(th));
      const [X, Y, Z] = skull(n3.x, n3.y, n3.z);
      const off = (front ? 0.1 : 0.06) + 0.1 * Math.max(0, y);
      const p: [number, number, number] = [(X + n3.x * off) * R, (Y + n3.y * off) * R + R, (Z + n3.z * off) * R];
      const dir = front ? n3.clone().multiplyScalar(0.4).add(new THREE.Vector3(0.35, 1, 0.45)) : n3.clone().multiplyScalar(0.5).add(new THREE.Vector3(0.2, 0.35, -0.9));
      out.push({ p, rot: orient(dir), s: (front ? 1 : 0.8) * (0.85 + r() * 0.3) });
    }
    return out;
  }, [R, style, seed]);
  return (
    <group>
      <Toon geometry={shell(R, "hair")} color={color} outline={0.008} />
      {locks.map((t, i) =>
        style === "curly" ? (
          <Toon key={i} geometry={geo.sphere(0.028, 12)} color={color} position={t.p} scale={t.s} outline={0.005} />
        ) : (
          <Toon key={i} geometry={lockGeo()} color={color} position={t.p} rotation={t.rot} scale={[t.s * 1.15, t.s, t.s * 0.7]} outline={0.005} />
        ),
      )}
    </group>
  );
};

/** The whole hero head: skull, face, hair. */
export const HeroHead: React.FC<HeroFaceProps & { hairStyle: "short" | "slick" | "curly"; seed?: number }> = ({ hairStyle, seed, ...face }) => (
  <group>
    <Toon geometry={shell(face.R, "skin")} color={face.skin} />
    <HeroFace {...face} />
    <HeroHair R={face.R} color={face.hair} style={hairStyle} seed={seed} />
  </group>
);
