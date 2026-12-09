import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { clamp01, ease, rng, type Vec3 } from "./motion";
import { flatMat, geo, INK } from "./toon";

/**
 * Comic motion effects for three.js shots: speed lines on the lens, a smear trail and a stretch for
 * things that move fast, and a starburst for a hit. All are pure functions of the frame they are given.
 * They pair with the helpers in motion.ts (velocityOf, trailOf, squash, landSquash, shake, ease.anticipate).
 *
 * Other effects already in the kit: Dust, Sparkle, RewindStreaks (priceShow.tsx), Puff (riddle.tsx),
 * Spark, Arc, SmokePuffs (crime.tsx), Glow (sedan.tsx), Rain (night.tsx).
 */

const UP = new THREE.Vector3(0, 1, 0);

/** Children turn to face the camera every frame (a card, a burst). */
export const Billboard: React.FC<{ position?: Vec3; children: React.ReactNode }> = ({ position, children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.quaternion.copy(camera.quaternion);
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
};

/**
 * Children drawn on the lens: x and y are in half-frame-heights from the centre of the picture
 * (y from -1 at the bottom to 1 at the top, x from -0.5625 to 0.5625 on a 9:16 frame), +z toward the viewer.
 */
export const ScreenSpace: React.FC<{ children: React.ReactNode; distance?: number }> = ({ children, distance = 0.5 }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    const g = ref.current;
    if (!g) return;
    const cam = camera as THREE.PerspectiveCamera;
    const half = distance * Math.tan((cam.fov * Math.PI) / 360);
    g.quaternion.copy(cam.quaternion);
    g.position.copy(cam.position).add(new THREE.Vector3(0, 0, -distance).applyQuaternion(cam.quaternion));
    g.scale.setScalar(half);
  });
  return <group ref={ref}>{children}</group>;
};

const lensMats = new Map<string, THREE.MeshBasicMaterial>();
/** Unlit, always on top, untouched by fog: for marks drawn on the lens. */
function lensMat(color: string, opacity: number): THREE.MeshBasicMaterial {
  const o = Math.round(opacity * 20) / 20;
  const key = `${color}:${o}`;
  if (!lensMats.has(key)) lensMats.set(key, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  return lensMats.get(key)!;
}

let wedge: THREE.BufferGeometry | undefined;
/** A streak: a point at the origin widening to 1 across at y = 1. */
const wedgeGeo = () => {
  if (!wedge) {
    wedge = new THREE.BufferGeometry();
    wedge.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3));
    wedge.computeVertexNormals();
  }
  return wedge;
};
let sliver: THREE.BufferGeometry | undefined;
/** A dash pointed at both ends: from y = 0 to 1, 1 across in the middle. */
const sliverGeo = () => {
  if (!sliver) {
    sliver = new THREE.BufferGeometry();
    sliver.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0, 1, 0, 0.5, 0.5, 0], 3));
    sliver.computeVertexNormals();
  }
  return sliver;
};

/**
 * Speed lines on the lens. Without `direction` they burst from the edges toward `center` and leave a
 * clear circle of radius `inner` (default 0.5) around it (a hit, a shock, a zoom on a face). With
 * `direction` in degrees (0 = left to right, 90 = upward) they are dashes streaming that way across the
 * frame (a run, a fall); give `inner` to keep them off the subject at `center`. `amount` 0..1 fades and thins them; each drawing is held for `hold` frames, then redrawn.
 * Coordinates are ScreenSpace units (half-frame-heights).
 */
export const SpeedLines: React.FC<{
  frame: number;
  amount?: number;
  center?: [number, number];
  inner?: number;
  direction?: number;
  count?: number;
  color?: string;
  opacity?: number;
  hold?: number;
  seed?: number;
}> = ({ frame, amount = 1, center = [0, 0], inner: innerIn, direction, count = 44, color = "#FFFFFF", opacity = 0.9, hold = 2, seed = 1 }) => {
  const radial = direction === undefined;
  const inner = innerIn ?? (radial ? 0.5 : 0);
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(radial ? wedgeGeo() : sliverGeo(), lensMat(color, 1), count);
    im.frustumCulled = false;
    im.renderOrder = 50;
    return im;
  }, [radial, count, color]);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const a = clamp01(amount);
  useLayoutEffect(() => {
    mesh.material = lensMat(color, opacity * a);
    const r = rng(seed * 7919 + Math.floor(frame / Math.max(1, hold)) * 104729);
    const shown = Math.round(count * (0.35 + 0.65 * a));
    for (let i = 0; i < count; i++) {
      if (radial) {
        const th = ((i + r() * 0.9) / count) * Math.PI * 2;
        const r0 = inner * (1 + r() * 0.55) + (1 - a) * 0.5;
        const len = 2.6 - r0;
        tmp.position.set(center[0] + Math.cos(th) * r0, center[1] + Math.sin(th) * r0, 0);
        tmp.rotation.set(0, 0, th - Math.PI / 2);
        tmp.scale.set(0.012 + r() * r() * 0.085, len, 1);
      } else {
        const d = (direction! * Math.PI) / 180;
        const along = (r() * 2 - 1) * 1.6 + ((frame % Math.max(1, hold)) / Math.max(1, hold)) * 0.3;
        const across = (r() * 2 - 1) * 1.15;
        const len = 0.35 + r() * 1.1;
        tmp.position.set(Math.cos(d) * along - Math.sin(d) * across, Math.sin(d) * along + Math.cos(d) * across, 0);
        tmp.rotation.set(0, 0, d - Math.PI / 2);
        tmp.scale.set(0.006 + r() * 0.018, len, 1);
        // keep the subject clear: drop a dash whose middle falls inside the circle around `center`
        const mx = tmp.position.x + Math.cos(d) * len * 0.5 - center[0];
        const my = tmp.position.y + Math.sin(d) * len * 0.5 - center[1];
        if (inner > 0 && Math.hypot(mx, my) < inner + len * 0.5) tmp.scale.setScalar(0);
      }
      if (i >= shown) tmp.scale.setScalar(0);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  if (a <= 0.01) return null;
  return (
    <ScreenSpace>
      <primitive object={mesh} />
    </ScreenSpace>
  );
};

/**
 * A smear behind something fast: `points` are where it was, newest first (see trailOf in motion.ts).
 * Drawn as blobs that stretch from one point to the next, thinning and fading toward the oldest.
 */
export const MotionTrail: React.FC<{ points: Vec3[]; radius: number; color?: string; opacity?: number }> = ({ points, radius, color = "#FFFFFF", opacity = 0.75 }) => {
  const n = points.length - 1;
  if (n < 1) return null;
  return (
    <>
      {points.slice(0, n).map((p, i) => {
        const a = new THREE.Vector3(...p);
        const b = new THREE.Vector3(...points[i + 1]);
        const d = b.clone().sub(a);
        const len = d.length();
        if (len < 1e-4) return null;
        const k = 1 - i / n;
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
        const r = radius * (0.35 + 0.6 * k);
        return (
          <mesh
            key={i}
            geometry={geo.sphere(1, 16)}
            material={flatMat(color, Math.max(0.05, Math.round(opacity * k * 10) / 10))}
            position={a.add(b).multiplyScalar(0.5).toArray()}
            rotation={[e.x, e.y, e.z]}
            scale={[r, len / 2 + r, r]}
          />
        );
      })}
    </>
  );
};

/**
 * Stretches its children along `velocity` (metres per frame; see velocityOf in motion.ts) and thins them
 * across it so they keep their volume: a ball in flight, a fist mid-swing. `gain` is stretch per metre
 * per frame, `max` the most it stretches.
 */
export const Stretch: React.FC<{ velocity: Vec3; gain?: number; max?: number; children: React.ReactNode }> = ({ velocity, gain = 1.2, max = 1.9, children }) => {
  const v = new THREE.Vector3(...velocity);
  const speed = v.length();
  const k = Math.min(max, 1 + speed * gain);
  if (speed < 1e-4 || k < 1.01) return <>{children}</>;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, v.normalize());
  const s = 1 / Math.sqrt(k);
  return (
    <group quaternion={q} scale={[s, k, s]}>
      <group quaternion={q.clone().invert()}>{children}</group>
    </group>
  );
};

const stars = new Map<string, THREE.BufferGeometry>();
/** A jagged comic starburst of `points` spikes, radius about 1, in the XY plane. */
function starGeo(points: number, seed: number, innerR: number): THREE.BufferGeometry {
  const key = `${points}:${seed}:${innerR}`;
  const hit = stars.get(key);
  if (hit) return hit;
  const r = rng(seed);
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2;
    const rad = i % 2 ? innerR * (0.85 + r() * 0.3) : 0.72 + r() * 0.42;
    if (i === 0) s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  stars.set(key, g);
  return g;
}

/**
 * A starburst where something hits, facing the camera: pops out over three frames from `at`, holds, and
 * snaps shut by `at + frames`. An ink star behind a coloured one with a white core; `size` is its
 * radius in metres.
 */
export const ImpactBurst: React.FC<{ frame: number; at: number; position: Vec3; size?: number; color?: string; core?: string; ink?: string; points?: number; frames?: number; seed?: number }> = ({
  frame,
  at,
  position,
  size = 0.6,
  color = "#FFD23F",
  core = "#FFFFFF",
  ink = INK,
  points = 11,
  frames = 9,
  seed = 3,
}) => {
  const t = frame - at;
  if (t < 0 || t >= frames) return null;
  const grow = ease.back(clamp01((t + 1) / 3), 2.2);
  const shut = t > frames - 3 ? clamp01((frames - t) / 3) : 1;
  const s = size * grow * shut;
  // redrawn every two frames a little turned, so it crackles instead of sitting still
  const turn = Math.floor(t / 2) * 0.35;
  return (
    <Billboard position={position}>
      <group rotation={[0, 0, turn]} scale={s}>
        <mesh geometry={starGeo(points, seed, 0.42)} material={flatMat(ink)} scale={1.16} position={[0, 0, -0.02]} />
        <mesh geometry={starGeo(points, seed, 0.42)} material={flatMat(color)} />
        <mesh geometry={starGeo(points, seed + 1, 0.38)} material={flatMat(core)} scale={0.52} position={[0, 0, 0.02]} rotation={[0, 0, 0.3]} />
      </group>
    </Billboard>
  );
};
