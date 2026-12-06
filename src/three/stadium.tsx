import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Flat, geo, INK, toonMat, Toon } from "./toon";
import { rng, type Vec3 } from "./motion";

/**
 * Football stadium set for toon three.js shots: pitch with mowing stripes and markings, goals with
 * nets, tiered stands with an instanced, animated crowd split in two colours, floodlights and blank
 * LED boards (never sponsors or crests). Metres, real pitch dimensions, y up. The pitch runs along Z:
 * goal lines at z = ±PITCH.halfLength, touchlines at x = ±PITCH.halfWidth.
 */
export const PITCH = {
  halfLength: 52.5,
  halfWidth: 34,
  goalWidth: 7.32,
  goalHeight: 2.44,
  boxDepth: 16.5,
  boxWidth: 40.32,
  sixDepth: 5.5,
  sixWidth: 18.32,
  spot: 11,
  circle: 9.15,
  line: 0.12,
} as const;

const D = Math.PI / 180;
const LINE_Y = 0.012;

/** A flat white line on the grass, from a to b (x, z). */
const Line: React.FC<{ a: [number, number]; b: [number, number]; color?: string }> = ({ a, b, color = "#F4F4EE" }) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  return (
    <Flat
      geometry={geo.plane(PITCH.line, len + PITCH.line)}
      color={color}
      position={[(a[0] + b[0]) / 2, LINE_Y, (a[1] + b[1]) / 2]}
      rotation={[-Math.PI / 2, 0, Math.atan2(dx, dz)]}
    />
  );
};

const ringGeo = (r: number, start = 0, len = Math.PI * 2) => new THREE.RingGeometry(r - PITCH.line / 2, r + PITCH.line / 2, 96, 1, start, len);

/** Grass with alternating mowing stripes, all the markings, and a grass apron to the stands. */
export const Pitch: React.FC<{ light?: string; dark?: string; apron?: string }> = ({ light = "#3FA34A", dark = "#348E3F", apron = "#2C7A36" }) => {
  const L = PITCH.halfLength;
  const W = PITCH.halfWidth;
  const stripes = 20;
  const sw = (2 * L) / stripes;
  const rings = useMemo(
    () => ({
      centre: ringGeo(PITCH.circle),
      // penalty arcs: the part of the 9.15 m circle around the spot that lies outside the box
      arc: ringGeo(PITCH.circle, Math.acos((PITCH.boxDepth - PITCH.spot) / PITCH.circle) - Math.PI / 2, Math.PI - 2 * Math.acos((PITCH.boxDepth - PITCH.spot) / PITCH.circle)),
      spot: new THREE.CircleGeometry(0.15, 20),
    }),
    [],
  );
  const end = (s: 1 | -1) => {
    const gz = s * L;
    const box = gz - s * PITCH.boxDepth;
    const six = gz - s * PITCH.sixDepth;
    const bw = PITCH.boxWidth / 2;
    const ww = PITCH.sixWidth / 2;
    return (
      <group key={s}>
        <Line a={[-bw, gz]} b={[-bw, box]} />
        <Line a={[bw, gz]} b={[bw, box]} />
        <Line a={[-bw, box]} b={[bw, box]} />
        <Line a={[-ww, gz]} b={[-ww, six]} />
        <Line a={[ww, gz]} b={[ww, six]} />
        <Line a={[-ww, six]} b={[ww, six]} />
        <mesh geometry={rings.spot} material={flatWhite()} position={[0, LINE_Y, gz - s * PITCH.spot]} rotation={[-Math.PI / 2, 0, 0]} />
        <mesh
          geometry={rings.arc}
          material={flatWhite()}
          position={[0, LINE_Y, gz - s * PITCH.spot]}
          rotation={[-Math.PI / 2, 0, s === 1 ? 0 : Math.PI]}
        />
      </group>
    );
  };
  return (
    <group>
      <Toon geometry={geo.plane(2 * W + 24, 2 * L + 24)} color={apron} outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} castShadow={false} />
      {Array.from({ length: stripes }, (_, i) => (
        <Toon
          key={i}
          geometry={geo.plane(2 * W + 6, sw)}
          color={i % 2 ? dark : light}
          outline={0}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0, -L + (i + 0.5) * sw]}
          castShadow={false}
        />
      ))}
      <Line a={[-W, -L]} b={[W, -L]} />
      <Line a={[-W, L]} b={[W, L]} />
      <Line a={[-W, -L]} b={[-W, L]} />
      <Line a={[W, -L]} b={[W, L]} />
      <Line a={[-W, 0]} b={[W, 0]} />
      <mesh geometry={rings.centre} material={flatWhite()} position={[0, LINE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      {end(-1)}
      {end(1)}
    </group>
  );
};
let WHITE: THREE.MeshBasicMaterial | null = null;
const flatWhite = () => (WHITE ??= new THREE.MeshBasicMaterial({ color: "#F4F4EE", side: THREE.DoubleSide }));

/** Square net texture with a transparent background. */
function netTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.strokeStyle = "#FFFFFF";
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const NetPanel: React.FC<{ w: number; h: number; position: Vec3; rotation: Vec3; cell?: number }> = ({ w, h, position, rotation, cell = 0.22 }) => {
  const mat = useMemo(() => {
    const t = netTexture();
    t.repeat.set(w / cell, h / cell);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 });
  }, [w, h, cell]);
  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <planeGeometry args={[w, h]} />
    </mesh>
  );
};

/**
 * Goal on the line at `z`, mouth facing into the pitch (`facing` +1 = toward +Z). Posts and bar are
 * toon white with outlines; the net is a see-through grid sloping back to the ground.
 */
export const Goal: React.FC<{ z: number; facing?: 1 | -1 }> = ({ z, facing = 1 }) => {
  const w = PITCH.goalWidth;
  const h = PITCH.goalHeight;
  const depth = 2.0;
  const r = 0.065;
  return (
    <group position={[0, 0, z]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]}>
      {[-1, 1].map((s) => (
        <Toon key={s} geometry={geo.cyl(r, r, h + r, 16)} color="#FBFBF7" position={[(s * (w + 2 * r)) / 2, (h + r) / 2, 0]} outline={0.02} />
      ))}
      <Toon geometry={geo.cyl(r, r, w + 4 * r, 16)} color="#FBFBF7" position={[0, h + r / 2, 0]} rotation={[0, 0, Math.PI / 2]} outline={0.02} />
      {/* back frame */}
      {[-1, 1].map((s) => (
        <Toon key={`b${s}`} geometry={geo.cyl(0.025, 0.025, Math.hypot(depth, h), 8)} color="#BFC3C8" outline={0} position={[(s * w) / 2, h / 2, -depth / 2]} rotation={[Math.atan2(depth, h), 0, 0]} />
      ))}
      {/* net: top, back slope, sides */}
      <NetPanel w={w} h={0.6} position={[0, h, -0.3]} rotation={[-Math.PI / 2, 0, 0]} />
      <NetPanel w={w} h={Math.hypot(depth - 0.6, h)} position={[0, h / 2, -0.6 - (depth - 0.6) / 2]} rotation={[-Math.atan2(depth - 0.6, h), 0, 0]} />
      {[-1, 1].map((s) => (
        <NetSide key={`s${s}`} x={(s * w) / 2} h={h} depth={depth} />
      ))}
    </group>
  );
};

/** Side net: a trapezoid from the post back to the ground. */
const NetSide: React.FC<{ x: number; h: number; depth: number }> = ({ x, h, depth }) => {
  const mat = useMemo(() => {
    const t = netTexture();
    t.repeat.set(1 / 0.22, 1 / 0.22);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 });
  }, []);
  const g = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0, h);
    s.lineTo(-0.6, h);
    s.lineTo(-depth, 0);
    s.closePath();
    const geom = new THREE.ShapeGeometry(s);
    // UVs in metres so the grid cells stay square
    const pos = geom.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i);
      uv[i * 2 + 1] = pos.getY(i);
    }
    geom.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return geom;
  }, [h, depth]);
  return <mesh geometry={g} material={mat} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} />;
};

// ------------------------------------------------------------------ stands and crowd

export type CrowdColors = { home: string[]; away: string[] };
const DEFAULT_CROWD: CrowdColors = {
  home: ["#D62828", "#E63A3A", "#B81E28", "#F4F1EA", "#D62828", "#2A1E22"],
  away: ["#1E5BD8", "#2F6FE8", "#174AB5", "#F4F1EA", "#1E5BD8", "#1B2033"],
};

type Seat = { p: THREE.Vector3; yaw: number; color: THREE.Color; phase: number; amp: number };

/**
 * One stand: `rows` tiers rising away from the pitch, `length` metres long, centred at `position`,
 * facing the pitch along its local +Z. The crowd's colour comes from `side(x)`: which club's fans sit
 * at that world x (home on x < 0 by default). `excite(frame)` 0..1 scales the bounce.
 */
export const Stand: React.FC<{
  position: Vec3;
  yaw?: number;
  length: number;
  rows?: number;
  rise?: number;
  tread?: number;
  frame: number;
  excite?: number;
  colors?: CrowdColors;
  seed?: number;
  concrete?: string;
}> = ({ position, yaw = 0, length, rows = 14, rise = 0.45, tread = 0.8, frame, excite = 0.5, colors = DEFAULT_CROWD, seed = 1, concrete = "#4A4E63" }) => {
  const spacing = 0.62;
  const perRow = Math.floor(length / spacing);
  const posKey = position.join(",");
  const seats = useMemo(() => {
    const r = rng(seed);
    const out: Seat[] = [];
    const m = new THREE.Matrix4().makeRotationY(yaw * D);
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < perRow; i++) {
        if (r() < 0.04) continue; // a few empty seats
        const local = new THREE.Vector3(-length / 2 + (i + 0.5 + (r() - 0.5) * 0.3) * spacing, 0.9 + row * rise, -(row + 0.5) * tread);
        const world = local.clone().applyMatrix4(m).add(new THREE.Vector3(...position));
        const pal = world.x < 0 ? colors.home : colors.away;
        out.push({ p: local, yaw: (r() - 0.5) * 30, color: new THREE.Color(pal[Math.floor(r() * pal.length)]), phase: r() * Math.PI * 2, amp: 0.4 + r() * 0.8 });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, rows, rise, tread, perRow, yaw, seed, colors, posKey]);

  const body = useMemo(() => {
    const g = new THREE.CapsuleGeometry(0.2, 0.42, 3, 8);
    g.translate(0, 0.42, 0);
    const head = new THREE.SphereGeometry(0.15, 8, 6);
    head.translate(0, 0.98, 0);
    return mergeGeos([g, head]);
  }, []);
  const mesh = useMemo(() => {
    const im = new THREE.InstancedMesh(body, toonMat("#FFFFFF"), seats.length);
    seats.forEach((s, i) => im.setColorAt(i, s.color));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    return im;
  }, [body, seats]);

  const tmp = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    seats.forEach((s, i) => {
      const t = frame * 0.32 + s.phase;
      const jump = Math.max(0, Math.sin(t)) * 0.28 * excite * s.amp;
      tmp.position.set(s.p.x, s.p.y + jump, s.p.z);
      tmp.rotation.set(0, (s.yaw + Math.sin(t * 0.37) * 8) * D, 0);
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  const depth = rows * tread;
  return (
    <group position={position} rotation={[0, yaw * D, 0]}>
      {Array.from({ length: rows }, (_, row) => (
        <Toon
          key={row}
          geometry={geo.rbox(length, 0.9 + row * rise, tread, 0.02)}
          color={row % 2 ? concrete : "#555A70"}
          outline={0}
          position={[0, (0.9 + row * rise) / 2, -(row + 0.5) * tread]}
          castShadow={false}
        />
      ))}
      <Toon geometry={geo.rbox(length, 1.0, 0.2, 0.02)} color="#2B2F44" outline={0} position={[0, 0.5, 0.1]} castShadow={false} />
      {/* back wall and a roof lip, both dark so the crowd reads */}
      <Toon geometry={geo.rbox(length, 5, 0.4, 0.05)} color="#23263A" outline={0} position={[0, 0.9 + rows * rise + 2, -depth - 0.2]} castShadow={false} />
      <Toon geometry={geo.rbox(length, 0.5, depth * 0.55, 0.05)} color="#1B1E2E" outline={0} position={[0, 0.9 + rows * rise + 4.2, -depth * 0.72]} castShadow={false} />
      <primitive object={mesh} />
    </group>
  );
};

function mergeGeos(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...(g.attributes.position.array as Float32Array));
    nor.push(...(g.attributes.normal.array as Float32Array));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

/** Blank LED advertising boards along a line (no sponsors): plain glowing colour panels. */
export const Boards: React.FC<{ position: Vec3; yaw?: number; length: number; colors?: string[]; frame?: number }> = ({
  position,
  yaw = 0,
  length,
  colors = ["#FFD23F", "#2EC4B6", "#F4F1EA"],
  frame = 0,
}) => {
  const n = Math.max(1, Math.floor(length / 6));
  const shift = Math.floor(frame / 45);
  return (
    <group position={position} rotation={[0, yaw * D, 0]}>
      <Toon geometry={geo.rbox(length, 0.95, 0.25, 0.03)} color="#16182A" outline={0.015} position={[0, 0.475, 0]} />
      {Array.from({ length: n }, (_, i) => (
        <Flat key={i} geometry={geo.plane(length / n - 0.25, 0.7)} color={colors[(i + shift) % colors.length]} position={[-length / 2 + (i + 0.5) * (length / n), 0.5, 0.13]} />
      ))}
    </group>
  );
};

/** Floodlight mast with a lit panel of lamps, aimed at the pitch centre. */
export const Floodlight: React.FC<{ position: Vec3; height?: number }> = ({ position, height = 34 }) => {
  const yaw = Math.atan2(-position[0], -position[2]);
  return (
    <group position={position}>
      <Toon geometry={geo.cyl(0.35, 0.6, height, 10)} color="#2E3146" outline={0.03} position={[0, height / 2, 0]} castShadow={false} />
      <group position={[0, height, 0]} rotation={[0, yaw, 0]}>
        <Toon geometry={geo.rbox(7, 4, 0.5, 0.1)} color="#2E3146" outline={0.03} rotation={[-0.35, 0, 0]} castShadow={false} />
        {Array.from({ length: 12 }, (_, i) => (
          <Flat key={i} geometry={geo.sphere(0.42, 12)} color="#FFFBE8" position={[-2.6 + (i % 4) * 1.75, -1.1 + Math.floor(i / 4) * 1.1, 0.35]} />
        ))}
        <Flat geometry={geo.sphere(4.5, 16)} color="#FFF6D0" opacity={0.12} position={[0, 0, 1]} />
      </group>
    </group>
  );
};

/** The whole bowl: pitch, both goals, four stands, boards and four floodlights. */
export const Stadium: React.FC<{ frame: number; excite?: number; colors?: CrowdColors; rows?: number }> = ({ frame, excite = 0.5, colors, rows = 14 }) => {
  const L = PITCH.halfLength;
  const W = PITCH.halfWidth;
  const gap = 7.5; // grass between the touchline and the first row
  return (
    <group>
      <Pitch />
      <Goal z={-L} facing={1} />
      <Goal z={L} facing={-1} />
      <Stand position={[0, 0, -L - gap]} length={2 * W + 16} frame={frame} excite={excite} colors={colors} rows={rows} seed={1} />
      <Stand position={[0, 0, L + gap]} yaw={180} length={2 * W + 16} frame={frame} excite={excite} colors={colors} rows={rows} seed={2} />
      <Stand position={[-W - gap, 0, 0]} yaw={90} length={2 * L + 16} frame={frame} excite={excite} colors={colors} rows={rows} seed={3} />
      <Stand position={[W + gap, 0, 0]} yaw={-90} length={2 * L + 16} frame={frame} excite={excite} colors={colors} rows={rows} seed={4} />
      <Boards position={[0, 0, -L - 3.2]} length={2 * W} frame={frame} />
      <Boards position={[0, 0, L + 3.2]} yaw={180} length={2 * W} frame={frame} />
      <Boards position={[-W - 3.2, 0, 0]} yaw={90} length={2 * L} frame={frame} />
      <Boards position={[W + 3.2, 0, 0]} yaw={-90} length={2 * L} frame={frame} />
      {[
        [-W - 22, 0, -L - 18],
        [W + 22, 0, -L - 18],
        [-W - 22, 0, L + 18],
        [W + 22, 0, L + 18],
      ].map((p, i) => (
        <Floodlight key={i} position={p as Vec3} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ ball, graphics on the grass

function ballTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FBFBF7";
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = INK;
  const r = rng(9);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6; i++) {
      const x = (i + (row % 2) * 0.5) * (256 / 6) + (r() - 0.5) * 6;
      const y = 22 + row * 42;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 13);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let BALL_TEX: THREE.Texture | null = null;

/** Match ball (cartoon-sized: `radius` 0.2 m reads at phone size; a real one is 0.11 m). `spin` in degrees. */
export const Ball: React.FC<{ position: Vec3; spin?: Vec3; radius?: number }> = ({ position, spin = [0, 0, 0], radius = 0.2 }) => {
  BALL_TEX ??= ballTexture();
  return (
    <group position={position} rotation={[spin[0] * D, spin[1] * D, spin[2] * D]}>
      <Toon geometry={geo.sphere(radius, 24)} color="#FFFFFF" map={BALL_TEX} outline={0.014} />
    </group>
  );
};

/** Contact shadow under something airborne: a soft dark disc on the grass that shrinks with height. */
export const BlobShadow: React.FC<{ x: number; z: number; height?: number; size?: number }> = ({ x, z, height = 0, size = 0.25 }) => (
  <Flat geometry={geo.sphere(1, 16)} color="#0F2A12" opacity={Math.max(0.1, 0.45 - height * 0.08)} position={[x, 0.02, z]} scale={[size * (1 + height * 0.15), 0.001, size * (1 + height * 0.15)]} />
);

/**
 * A dashed path on the grass (replays): `points` in (x, z), drawn up to `progress` 0..1 of its length.
 * Dashes are flat capsules; `width` and `dash`/`gap` in metres. `y` lifts it (e.g. a ball's arc).
 */
export const DashedPath: React.FC<{ points: [number, number][]; progress?: number; color?: string; width?: number; dash?: number; gap?: number; y?: number }> = ({
  points,
  progress = 1,
  color = "#FFD23F",
  width = 0.35,
  dash = 0.9,
  gap = 0.55,
  y = 0.03,
}) => {
  const segs: { x: number; z: number; len: number; ang: number }[] = [];
  let total = 0;
  const lens = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const full = lens.reduce((a, b) => a + b, 0);
  const until = full * Math.max(0, Math.min(1, progress));
  const period = dash + gap;
  for (let i = 0; i < lens.length; i++) {
    const [ax, az] = points[i];
    const [bx, bz] = points[i + 1];
    if (lens[i] <= 0) continue;
    const ang = Math.atan2(bx - ax, bz - az);
    // dashes are laid on the whole path's length, so short segments don't merge into a solid line
    let s = Math.ceil(total / period) * period - total - period;
    for (; s < lens[i]; s += period) {
      const s0 = Math.max(0, s);
      const s1 = Math.min(lens[i], s + dash, until - total);
      if (s1 <= s0) continue;
      const mid = (s0 + s1) / 2 / lens[i];
      segs.push({ x: ax + (bx - ax) * mid, z: az + (bz - az) * mid, len: s1 - s0, ang });
    }
    total += lens[i];
    if (total >= until) break;
  }
  return (
    <group>
      {segs.map((s, i) => (
        <Flat key={i} geometry={geo.plane(width, 1)} color={color} position={[s.x, y, s.z]} rotation={[-Math.PI / 2, 0, s.ang]} scale={[1, s.len, 1]} />
      ))}
    </group>
  );
};

/** A marker ring on the grass around a player (the replay's "red circle"). `pulse` 0..1 scales it. */
export const RingMarker: React.FC<{ x: number; z: number; radius?: number; color?: string; pulse?: number; width?: number }> = ({
  x,
  z,
  radius = 0.9,
  color = "#FF2E2E",
  pulse = 1,
  width = 0.14,
}) => (
  <group position={[x, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]} scale={pulse}>
    <mesh>
      <ringGeometry args={[radius - width, radius, 64]} />
      <meshBasicMaterial color={color} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

/**
 * Children placed in camera space (x right, y up, -z forward) for a camera at `position` looking at
 * `target`: first-person hands, an earpiece in frame.
 */
export const CameraAttached: React.FC<{ position: Vec3; target: Vec3; roll?: number; children: React.ReactNode }> = ({ position, target, roll = 0, children }) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...position), new THREE.Vector3(...target), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll * D));
  const e = new THREE.Euler().setFromQuaternion(q);
  return (
    <group position={position} rotation={[e.x, e.y, e.z]}>
      {children}
    </group>
  );
};

/**
 * Referee's whistle: a chrome barrel along X with its mouthpiece toward +X, a ring and a short black
 * lanyard. About 15 cm long. `size` scales it (1.4-1.8 reads on a full-body referee at phone size).
 */
export const Whistle: React.FC<{ position?: Vec3; rotation?: Vec3; size?: number; lanyard?: boolean }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], size = 1, lanyard = true }) => (
  <group position={position} rotation={[rotation[0] * D, rotation[1] * D, rotation[2] * D]} scale={size}>
    <Toon geometry={geo.cyl(0.03, 0.03, 0.09, 16)} color="#D9DDE4" rotation={[0, 0, Math.PI / 2]} outline={0.005} />
    <Toon geometry={geo.rbox(0.06, 0.028, 0.03, 0.008)} color="#D9DDE4" position={[0.06, 0.012, 0]} outline={0.005} />
    <Toon geometry={geo.torus(0.012, 0.004)} color="#9EA4AE" position={[-0.05, 0.02, 0]} outline={0} />
    {lanyard ? <Toon geometry={geo.cyl(0.006, 0.006, 0.4, 6)} color="#111111" position={[-0.07, -0.18, 0.05]} rotation={[0.3, 0, 0.15]} outline={0} /> : null}
  </group>
);

/**
 * The referee's first-person forearm and hand holding a whistle on a lanyard, built along -Z (the
 * hand at the origin, the sleeve running back toward +Z and down). Place it inside CameraAttached.
 */
export const RefereeArm: React.FC<{ position?: Vec3; rotation?: Vec3; skin?: string; sleeve?: string; whistle?: boolean }> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  skin = "#C98E68",
  sleeve = "#15151C",
  whistle = true,
}) => (
  <group position={position} rotation={[rotation[0] * D, rotation[1] * D, rotation[2] * D]}>
    {/* forearm: sleeve to the wrist, skin from there */}
    <Toon geometry={geo.capsule(0.055, 0.26)} color={skin} position={[0, -0.05, 0.2]} rotation={[Math.PI / 2 - 0.35, 0, 0]} outline={0.008} />
    <Toon geometry={geo.capsule(0.075, 0.3)} color={sleeve} position={[0, -0.16, 0.5]} rotation={[Math.PI / 2 - 0.35, 0, 0]} outline={0.008} />
    <Toon geometry={geo.rbox(0.13, 0.03, 0.06, 0.012)} color="#FFD23F" position={[0, -0.11, 0.37]} rotation={[-0.35, 0, 0]} outline={0.004} />
    {/* fist */}
    <Toon geometry={geo.sphere(0.07, 18)} color={skin} position={[0, 0, 0]} scale={[1, 0.9, 1.15]} outline={0.008} />
    {[0, 1, 2, 3].map((i) => (
      <Toon key={i} geometry={geo.capsule(0.018, 0.04)} color={skin} position={[-0.04 + i * 0.027, 0.01, -0.06]} rotation={[0, 0, Math.PI / 2]} outline={0.004} />
    ))}
    <Toon geometry={geo.capsule(0.022, 0.05)} color={skin} position={[-0.06, 0.04, -0.03]} rotation={[0.6, 0, 0.8]} outline={0.004} />
    {whistle ? <Whistle position={[0, 0.07, -0.05]} /> : null}
  </group>
);

/**
 * Rain: streaks falling through a box around `center` (w x h x d metres), frame-pure, slanted by `wind`.
 * Thin additive lines catch the floodlight; keep `count` in the low thousands. Streaks closer to the camera
 * than `clear` metres shrink away, so none crosses the lens as a giant bar.
 */
export const Rain: React.FC<{ frame: number; center: Vec3; size?: Vec3; count?: number; speed?: number; wind?: number; opacity?: number; clear?: number }> = ({
  frame,
  center,
  size = [14, 9, 14],
  count = 1800,
  speed = 0.55,
  wind = 0.12,
  opacity = 0.32,
  clear = 4,
}) => {
  const mesh = useMemo(() => {
    const g = new THREE.BoxGeometry(0.008, 0.34, 0.008);
    const m = new THREE.MeshBasicMaterial({ color: "#DCE6FF", transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 rainW = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed *= smoothstep(${(clear * 0.6).toFixed(3)}, ${clear.toFixed(3)}, distance(rainW.xyz, cameraPosition));`,
      );
    };
    m.customProgramCacheKey = () => `rain:${clear}`;
    const im = new THREE.InstancedMesh(g, m, count);
    im.frustumCulled = false;
    return im;
  }, [count, opacity, clear]);
  const seeds = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, () => [r(), r(), r(), r()]);
  }, [count]);
  const o = new THREE.Object3D();
  seeds.forEach(([a, b, c, d], i) => {
    const fall = (frame * speed * (0.85 + d * 0.3) + c * size[1]) % size[1];
    o.position.set(center[0] + (a - 0.5) * size[0] - fall * wind, center[1] + size[1] / 2 - fall, center[2] + (b - 0.5) * size[2]);
    o.rotation.set(0, 0, wind);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
