import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Flat, geo, INK, lampMat, toonMat, Toon } from "./toon";
import { rng, type Vec3 } from "./motion";
import { Glow } from "./sedan";

/**
 * Football stadium set for toon three.js shots: pitch with mowing stripes and markings, goals with
 * nets, tiered stands with an instanced, animated crowd split in two colours (heads, raised arms and
 * scarves), floodlights that glow, and patterned LED boards (never sponsors or crests). It is a night
 * ground: light it with NightMatchLook (night.tsx). Metres, real pitch dimensions, y up. The pitch runs along Z:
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
export const Pitch: React.FC<{ light?: string; dark?: string; apron?: string }> = ({ light = "#2F9548", dark = "#27833F", apron = "#1F6E36" }) => {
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

type Seat = { p: THREE.Vector3; yaw: number; color: THREE.Color; skin: THREE.Color; h: number; phase: number; amp: number; /** 0 = sits, 1 = throws both arms up, 2 = holds a scarf overhead */ act: 0 | 1 | 2 };
const SKINS = ["#E2B08C", "#D39B74", "#C98E68", "#B47A55", "#8E5B3C", "#F0C7A4"];

/**
 * One stand: `rows` tiers rising away from the pitch, `length` metres long, centred at `position`,
 * facing the pitch along its local +Z. The crowd's colour comes from `side(x)`: which club's fans sit
 * at that world x (home on x < 0 by default). `excite(frame)` 0..1 scales the bounce and how many arms
 * are in the air. Each fan is a body in club colours with a head in a skin tone; about a third raise
 * their arms and a few hold a scarf up.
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
        const k = r();
        out.push({
          p: local,
          yaw: (r() - 0.5) * 30,
          color: new THREE.Color(pal[Math.floor(r() * pal.length)]),
          skin: new THREE.Color(SKINS[Math.floor(r() * SKINS.length)]),
          h: 0.86 + r() * 0.3,
          phase: r() * Math.PI * 2,
          amp: 0.4 + r() * 0.8,
          act: k < 0.06 ? 2 : k < 0.38 ? 1 : 0,
        });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, rows, rise, tread, perRow, yaw, seed, colors, posKey]);

  const crowd = useMemo(() => {
    const body = new THREE.CapsuleGeometry(0.2, 0.42, 3, 8);
    body.translate(0, 0.42, 0);
    const head = new THREE.SphereGeometry(0.15, 10, 8);
    head.translate(0, 0.98, 0);
    // both arms up in a V from the shoulders; scaled from the shoulder line as they go up
    const arm = (sx: number) => {
      const g = new THREE.CapsuleGeometry(0.055, 0.42, 2, 6);
      g.translate(0, 0.26, 0);
      g.rotateZ(-sx * 0.38);
      g.translate(sx * 0.2, 0, 0);
      return g;
    };
    const arms = mergeGeos([arm(-1), arm(1)]);
    const scarf = new THREE.BoxGeometry(0.86, 0.13, 0.03);
    const make = (g: THREE.BufferGeometry, list: Seat[], color: (s: Seat) => THREE.Color) => {
      const im = new THREE.InstancedMesh(g, toonMat("#FFFFFF"), Math.max(1, list.length));
      im.count = list.length;
      list.forEach((s, i) => im.setColorAt(i, color(s)));
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      return im;
    };
    const wavers = seats.filter((s) => s.act === 1);
    const scarves = seats.filter((s) => s.act === 2);
    const white = new THREE.Color("#F4F1EA");
    return {
      wavers,
      scarves,
      bodies: make(body, seats, (s) => s.color),
      heads: make(head, seats, (s) => s.skin),
      arms: make(arms, [...wavers, ...scarves], (s) => s.color),
      cloth: make(scarf, scarves, (s) => (s.phase > Math.PI ? white : s.color)),
    };
  }, [seats]);

  const tmp = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const place = (mesh: THREE.InstancedMesh, i: number, s: Seat, y: number, sy: number, yawDeg: number, sx = s.h) => {
      tmp.position.set(s.p.x, y, s.p.z);
      tmp.rotation.set(0, yawDeg * D, 0);
      tmp.scale.set(sx, sy, sx);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
    };
    const move = (s: Seat) => {
      const t = frame * 0.32 + s.phase;
      return { y: s.p.y + Math.max(0, Math.sin(t)) * 0.28 * excite * s.amp, yaw: s.yaw + Math.sin(t * 0.37) * 8, t };
    };
    seats.forEach((s, i) => {
      const m = move(s);
      place(crowd.bodies, i, s, m.y, s.h, m.yaw);
      place(crowd.heads, i, s, m.y, s.h, m.yaw);
    });
    // arms go up and down with the noise (a scarf stays up); the shoulder line is 0.72 m up the body
    [...crowd.wavers, ...crowd.scarves].forEach((s, i) => {
      const m = move(s);
      const up = s.act === 2 ? 0.75 + 0.25 * excite : Math.max(0, Math.sin(m.t * 0.5 + s.amp * 5)) * (0.25 + 0.75 * excite);
      place(crowd.arms, i, s, m.y + 0.72 * s.h, Math.max(0.001, up) * s.h, m.yaw);
    });
    crowd.scarves.forEach((s, i) => {
      const m = move(s);
      place(crowd.cloth, i, s, m.y + (0.72 + 0.56 * (0.75 + 0.25 * excite)) * s.h, 1, m.yaw + Math.sin(m.t * 0.8) * 10, 1);
    });
    for (const mesh of [crowd.bodies, crowd.heads, crowd.arms, crowd.cloth]) mesh.instanceMatrix.needsUpdate = true;
  });

  const depth = rows * tread;
  const top = 0.9 + rows * rise;
  const banners = Math.max(1, Math.floor(length / 14));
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
      {/* the front wall carries the ink line that the tiers leave out */}
      <Toon geometry={geo.rbox(length, 1.0, 0.2, 0.02)} color="#2B2F44" outline={0.012} position={[0, 0.5, 0.1]} castShadow={false} />
      {/* back wall and a roof lip, both dark so the crowd reads; the wall stops inside the roof, so no edge of it shows along the lip */}
      <Toon geometry={geo.rbox(length, 4.1, 0.4, 0.05)} color="#23263A" outline={0} position={[0, top + 2.05, -depth - 0.2]} castShadow={false} />
      <Toon geometry={geo.rbox(length + 0.6, 0.5, depth * 0.55, 0.05)} color="#1B1E2E" outline={0.014} position={[0, top + 4.2, -depth * 0.72]} castShadow={false} />
      {/* club banners hung along the back wall */}
      {Array.from({ length: banners }, (_, i) => {
        const x = -length / 2 + ((i + 0.5) * length) / banners;
        const home = new THREE.Vector3(x, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw * D).x + position[0] < 0;
        const pal = home ? colors.home : colors.away;
        return (
          <group key={i} position={[x, top + 2.5, -depth + 0.03]}>
            <Toon geometry={geo.rbox(5.2, 1.7, 0.06, 0.02)} color={pal[(i % 2 ? 2 : 0) % pal.length]} outline={0.01} castShadow={false} />
            <Toon geometry={geo.rbox(5.2, 0.42, 0.07, 0.02)} color={pal[3 % pal.length]} outline={0} position={[0, i % 2 ? 0.4 : -0.4, 0.01]} castShadow={false} />
          </group>
        );
      })}
      <primitive object={crowd.bodies} />
      <primitive object={crowd.heads} />
      <primitive object={crowd.arms} />
      <primitive object={crowd.cloth} />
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

const boardMats = new Map<string, THREE.MeshBasicMaterial>();
/** A board panel: its colour with an ink frame and one of four printed patterns (stripes, chevrons, dots, a bar). Never a sponsor. */
function boardMat(color: string, pattern: number): THREE.MeshBasicMaterial {
  const key = `${color}:${pattern}`;
  const hit = boardMats.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 64);
  const ink = "#16182A";
  const tone = `#${new THREE.Color(color).multiplyScalar(0.72).getHexString()}`;
  ctx.fillStyle = tone;
  ctx.strokeStyle = tone;
  if (pattern === 0) {
    for (let x = -64; x < 560; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 20, 64);
      ctx.lineTo(x + 68, 0);
      ctx.lineTo(x + 48, 0);
      ctx.fill();
    }
  } else if (pattern === 1) {
    ctx.lineWidth = 11;
    for (let x = 30; x < 512; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x - 16, 8);
      ctx.lineTo(x + 10, 32);
      ctx.lineTo(x - 16, 56);
      ctx.stroke();
    }
  } else if (pattern === 2) {
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath();
      ctx.arc(x, 32, 15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = ink;
    ctx.fillRect(150, 24, 212, 16);
    for (const x of [96, 416]) {
      ctx.beginPath();
      ctx.arc(x, 32, 13, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, 512, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: t });
  boardMats.set(key, m);
  return m;
}

/** LED advertising boards along a line (no sponsors): glowing colour panels with printed patterns that change every second and a half. */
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
        <mesh key={i} geometry={geo.plane(length / n - 0.25, 0.7)} material={boardMat(colors[(i + shift) % colors.length], (i + shift * 3) % 4)} position={[-length / 2 + (i + 0.5) * (length / n), 0.5, 0.13]} />
      ))}
    </group>
  );
};

/** Where the four floodlight masts stand (their feet; the lamps are FLOODLIGHT_HEIGHT above). The night look aims its lights from here. */
export const FLOODLIGHT_HEIGHT = 34;
export const FLOODLIGHTS: Vec3[] = [
  [-PITCH.halfWidth - 22, 0, -PITCH.halfLength - 18],
  [PITCH.halfWidth + 22, 0, -PITCH.halfLength - 18],
  [-PITCH.halfWidth - 22, 0, PITCH.halfLength + 18],
  [PITCH.halfWidth + 22, 0, PITCH.halfLength + 18],
];

/** Floodlight mast with a lit panel of lamps, aimed at the pitch centre. */
export const Floodlight: React.FC<{ position: Vec3; height?: number }> = ({ position, height = FLOODLIGHT_HEIGHT }) => {
  const yaw = Math.atan2(-position[0], -position[2]);
  return (
    <group position={position}>
      <Toon geometry={geo.cyl(0.35, 0.6, height, 10)} color="#2E3146" outline={0.03} position={[0, height / 2, 0]} castShadow={false} />
      <group position={[0, height, 0]} rotation={[0, yaw, 0]}>
        <Toon geometry={geo.rbox(7, 4, 0.5, 0.1)} color="#2E3146" outline={0.03} rotation={[-0.35, 0, 0]} castShadow={false} />
        {/* lamps brighter than white, so bloom finds them; a soft glow card stands in for it when bloom is off */}
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} geometry={geo.sphere(0.42, 12)} material={lampMat("#FFFBE8", 3)} position={[-2.6 + (i % 4) * 1.75, -1.1 + Math.floor(i / 4) * 1.1, 0.35]} />
        ))}
        <Glow size={26} strength={0.5} color="#FFF3CC" position={[0, 0, 0.8]} />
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
      {FLOODLIGHTS.map((p, i) => (
        <Floodlight key={i} position={p} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ ball, graphics on the grass

function ballTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#FBFBF7";
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = INK;
  // big pentagon patches: a ring of five above and five below the equator, staggered, and one on each pole
  const patch = (x: number, y: number, rx: number, ry: number, turn: number) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + turn;
      ctx.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
    }
    ctx.closePath();
    ctx.fill();
  };
  for (let i = 0; i < 6; i++) {
    patch(i * 102.4, 88, 31, 27, -Math.PI / 2);
    patch((i + 0.5) * 102.4, 168, 31, 27, Math.PI / 2);
  }
  // the map pinches to a point at the poles, so a band there reads as one patch
  ctx.fillRect(0, 0, 512, 17);
  ctx.fillRect(0, 239, 512, 17);
  // seams from patch to patch
  ctx.strokeStyle = "#B9BCC4";
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 102.4, 112);
    ctx.lineTo((i + 0.5) * 102.4, 144);
    ctx.lineTo((i + 1) * 102.4, 112);
    ctx.moveTo(i * 102.4, 62);
    ctx.lineTo(i * 102.4, 17);
    ctx.moveTo((i + 0.5) * 102.4, 194);
    ctx.lineTo((i + 0.5) * 102.4, 239);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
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
