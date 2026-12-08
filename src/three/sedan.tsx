import React from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { flatMat, geo, INK, OUTLINE, outlineMat, toonLook, toonMat, Flat } from "./toon";
import { lerp, type Vec3 } from "./motion";

/**
 * A small boxy 1990s sedan (short bonnet, upright glasshouse, stubby boot), the everyday car of
 * Iranian streets, with no badge. Front faces +Z, wheels on y = 0, metres. Every car is a dozen draw
 * calls (parts merged by colour), so a shot can hold a hundred of them.
 */

const HALF_W = 0.8;
const ROOF_Y = 1.45;
const BELT_Y = 0.92;
const WHEEL_R = 0.3;
const WHEEL_Z = [1.14, -1.2] as const;
/** Half width of the glasshouse at height y: it leans in toward the roof. */
const glassHalf = (y: number) => lerp(0.75, 0.62, (y - BELT_Y) / (ROOF_Y - BELT_Y));

export const SEDAN = { length: 3.8, width: 1.64, height: ROOF_Y, roofY: ROOF_Y } as const;
/** Top outline from the nose to the tail, as [z, y]. Ribbons, sheets and dents follow it. */
export const SEDAN_TOP: [number, number][] = [[1.86, 0.5], [1.83, 0.75], [0.78, BELT_Y], [0.16, ROOF_Y], [-0.84, ROOF_Y], [-1.26, BELT_Y + 0.02], [-1.84, 0.9], [-1.88, 0.5]];

type Part = { g: THREE.BufferGeometry; color: string; /** ink hull width; 0 = none */ ink: number };
type Built = { fills: { color: string; g: THREE.BufferGeometry }[]; hulls: { ink: number; g: THREE.BufferGeometry }[] };

const bare = (g: THREE.BufferGeometry) => {
  const out = g.index ? g.toNonIndexed() : g.clone();
  for (const name of Object.keys(out.attributes)) if (name !== "position" && name !== "normal") out.deleteAttribute(name);
  return out;
};
/** Same shape with normals averaged over shared corners, so an ink hull has no cracks. */
const smoothed = (g: THREE.BufferGeometry) => {
  const p = g.clone();
  for (const name of Object.keys(p.attributes)) if (name !== "position") p.deleteAttribute(name);
  const m = mergeVertices(p, 1e-4);
  m.computeVertexNormals();
  return m.toNonIndexed();
};
function build(parts: Part[]): Built {
  const fills = new Map<string, THREE.BufferGeometry[]>();
  const hulls = new Map<number, THREE.BufferGeometry[]>();
  for (const p of parts) {
    const g = bare(p.g);
    fills.set(p.color, [...(fills.get(p.color) ?? []), g]);
    if (p.ink > 0) hulls.set(p.ink, [...(hulls.get(p.ink) ?? []), smoothed(g)]);
  }
  return {
    fills: [...fills].map(([color, gs]) => ({ color, g: mergeGeometries(gs) })),
    hulls: [...hulls].map(([ink, gs]) => ({ ink, g: mergeGeometries(gs) })),
  };
}

const at = (g: THREE.BufferGeometry, p: Vec3, r: Vec3 = [0, 0, 0]) =>
  g.clone().applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p));

/** Side profile (z right, y up) extruded across the car, centred on x = 0. */
function extrudeProfile(shape: THREE.Shape, width: number, bevel: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2); // shape x -> +z, depth -> -x
  return g;
}

/** Flat polygon given as [z, y] on one side of the glasshouse (side = ±1) or the body, pushed out by `eps`. */
function sidePanel(pts: [number, number][], side: 1 | -1, eps: number, halfAt: (y: number) => number): THREE.BufferGeometry {
  const tri = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
  const v: number[] = [];
  const P = ([z, y]: [number, number]) => [side * (halfAt(y) + eps), y, z];
  const ccw = THREE.ShapeUtils.area(pts.map(([z, y]) => new THREE.Vector2(z, y))) > 0;
  for (const t of tri) {
    const order = (side === 1) !== ccw ? t : [t[0], t[2], t[1]];
    for (const i of order) v.push(...P(pts[i]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

/** Quad across the car between two heights on a sloped front/rear face. `a`, `b` = [z, y] bottom and top. */
function crossPanel(a: [number, number], b: [number, number], halfA: number, halfB: number, eps: number, front: boolean): THREE.BufferGeometry {
  const n = new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize().multiplyScalar(front ? 1 : -1); // outward in (z, y)
  const A = [a[0] + n.x * eps, a[1] + n.y * eps];
  const B = [b[0] + n.x * eps, b[1] + n.y * eps];
  const c = [[-halfA, A[1], A[0]], [halfA, A[1], A[0]], [halfB, B[1], B[0]], [-halfB, B[1], B[0]]];
  const idx = front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(idx.flatMap((i) => c[i]), 3));
  g.computeVertexNormals();
  return g;
}

/** Shrink a polygon toward its centroid by about `d` metres (window glass inside its black rubber). */
const inset = (pts: [number, number][], d: number): [number, number][] => {
  const cz = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([z, y]) => {
    const l = Math.hypot(z - cz, y - cy);
    const k = Math.max(0, (l - d * 1.4) / l);
    return [cz + (z - cz) * k, cy + (y - cy) * k];
  });
};

export type SedanWear = { panel: string; dust: string; rust: string };
const GLASS = "#4E7FA8";
const GLINT = "#BFE3F5";
const TRIM = "#25222E";

function bodyParts(color: string, wear?: SedanWear): Part[] {
  const parts: Part[] = [];
  const add = (g: THREE.BufferGeometry, c: string, ink = 0) => parts.push({ g, color: c, ink });

  // lower body with wheel arches
  const s = new THREE.Shape();
  const sill = 0.27;
  const arch = WHEEL_R + 0.07;
  const half = Math.sqrt(arch * arch - (WHEEL_R - sill) ** 2);
  const a0 = Math.asin((sill - WHEEL_R) / arch);
  s.moveTo(-1.86, sill + 0.03);
  for (const z of [...WHEEL_Z].reverse()) {
    s.lineTo(z - half, sill);
    s.absarc(z, WHEEL_R, arch, Math.PI - a0, a0, true);
  }
  s.lineTo(1.84, sill + 0.03);
  s.lineTo(1.87, 0.5);
  s.lineTo(1.83, 0.74);
  s.quadraticCurveTo(1.8, 0.79, 1.7, 0.8);
  s.lineTo(0.76, BELT_Y);
  s.lineTo(-1.28, BELT_Y + 0.02);
  s.lineTo(-1.78, 0.9);
  s.quadraticCurveTo(-1.85, 0.89, -1.86, 0.8);
  s.lineTo(-1.89, 0.5);
  s.closePath();
  add(toCreasedNormals(extrudeProfile(s, HALF_W * 2, 0.045), 0.7), color, 1);

  // glasshouse, leaning in toward the roof
  const c = new THREE.Shape();
  c.moveTo(0.8, BELT_Y - 0.06);
  c.lineTo(0.2, ROOF_Y - 0.03);
  c.quadraticCurveTo(0.14, ROOF_Y, 0.04, ROOF_Y);
  c.lineTo(-0.74, ROOF_Y);
  c.quadraticCurveTo(-0.84, ROOF_Y, -0.88, ROOF_Y - 0.04);
  c.lineTo(-1.3, BELT_Y - 0.06);
  c.closePath();
  const cabin = extrudeProfile(c, 1.5, 0.05);
  const pos = cabin.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setX(i, (pos.getX(i) / 0.75) * glassHalf(Math.max(BELT_Y, pos.getY(i))));
  add(toCreasedNormals(cabin, 0.7), color, 1);

  // glass: black rubber, then the pane, then a comic glint
  const front: [number, number][] = [[0.6, BELT_Y + 0.03], [0.1, ROOF_Y - 0.09], [-0.24, ROOF_Y - 0.09], [-0.24, BELT_Y + 0.03]];
  const rear: [number, number][] = [[-0.32, BELT_Y + 0.03], [-0.32, ROOF_Y - 0.09], [-0.8, ROOF_Y - 0.09], [-1.1, BELT_Y + 0.03]];
  for (const side of [1, -1] as const) {
    for (const w of [front, rear]) {
      add(sidePanel(w, side, 0.008, glassHalf), TRIM);
      add(sidePanel(inset(w, 0.03), side, 0.02, glassHalf), GLASS);
    }
    add(sidePanel([[0.18, 1.02], [0.02, 1.3], [-0.06, 1.3], [0.1, 1.02]], side, 0.032, glassHalf), GLINT);
    add(sidePanel([[-0.6, 1.02], [-0.76, 1.3], [-0.7, 1.3], [-0.54, 1.02]].map(([z, y]) => [z - 0.02, y] as [number, number]), side, 0.032, glassHalf), GLINT);
  }
  const ws = (k: number): [number, number] => [lerp(0.8, 0.2, k), lerp(BELT_Y - 0.06, ROOF_Y - 0.03, k)];
  const rs = (k: number): [number, number] => [lerp(-1.3, -0.88, k), lerp(BELT_Y - 0.06, ROOF_Y - 0.04, k)];
  add(crossPanel(ws(0.14), ws(0.94), 0.69, 0.59, 0.012, true), TRIM);
  add(crossPanel(ws(0.19), ws(0.89), 0.65, 0.56, 0.028, true), GLASS);
  add(crossPanel(rs(0.2), rs(0.92), 0.66, 0.57, 0.012, false), TRIM);
  add(crossPanel(rs(0.25), rs(0.87), 0.62, 0.54, 0.028, false), GLASS);
  {
    // glint on the windscreen: a slanted strip
    const lo = ws(0.24), hi = ws(0.84);
    const q = crossPanel(lo, hi, 0.08, 0.08, 0.044, true);
    const p = q.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) - 0.32 + (p.getY(i) > (lo[1] + hi[1]) / 2 ? 0.2 : 0));
    add(q, GLINT);
  }
  // wipers
  for (const x of [-0.34, 0.2]) add(at(geo.rbox(0.5, 0.018, 0.018, 0.006), [x, BELT_Y + 0.07, 0.7], [0, 0, 0.1]), INK);

  // sides: rubbing strip, door gaps, handles, mirrors
  for (const side of [1, -1]) {
    const x = side * (HALF_W + 0.004);
    add(at(geo.rbox(0.03, 0.07, 1.48, 0.012), [x, 0.56, -0.03]), TRIM);
    add(at(geo.rbox(0.03, 0.07, 0.24, 0.012), [x, 0.56, 1.68]), TRIM);
    add(at(geo.rbox(0.03, 0.07, 0.22, 0.012), [x, 0.56, -1.73]), TRIM);
    for (const [z, y0, y1] of [[0.66, 0.31, 0.9], [-0.28, 0.31, 0.9], [-0.98, 0.64, 0.9]] as const) add(at(geo.rbox(0.012, y1 - y0, 0.014, 0.004), [x, (y0 + y1) / 2, z]), INK);
    for (const z of [-0.12, -0.84]) add(at(geo.rbox(0.035, 0.035, 0.15, 0.012), [x, 0.8, z]), TRIM);
    add(at(geo.rbox(0.16, 0.12, 0.08, 0.03), [side * 0.85, 1.0, 0.56]), TRIM, 0.6);
  }

  // nose: lamps with orange corners, a slot grille, black-topped bumper, plate
  for (const side of [1, -1]) {
    add(at(geo.rbox(0.34, 0.17, 0.06, 0.025), [side * 0.49, 0.655, 1.865]), "#CBD8DE", 0.7);
    add(at(geo.rbox(0.1, 0.17, 0.12, 0.025), [side * 0.735, 0.655, 1.82]), "#FF9A2E", 0.7);
    // tail lamps
    add(at(geo.rbox(0.3, 0.2, 0.06, 0.025), [side * 0.6, 0.7, -1.87]), "#E03127", 0.55);
    add(at(geo.rbox(0.1, 0.2, 0.065, 0.02), [side * 0.4, 0.7, -1.87]), "#F7F3DC", 0.4);
  }
  add(at(geo.rbox(0.56, 0.09, 0.05, 0.02), [0, 0.67, 1.845]), TRIM);
  for (const [z, dir] of [[1.87, 1], [-1.89, -1]] as const) {
    add(at(geo.rbox(1.66, 0.2, 0.16, 0.05), [0, 0.42, z]), wear ? "#4A4753" : "#57535F", 0.8);
    add(at(geo.rbox(0.46, 0.115, 0.02, 0.01), [0, 0.42, z + dir * 0.085]), "#FBFAF5", 0.35);
    add(at(geo.rbox(0.05, 0.115, 0.024, 0.006), [dir * -0.2, 0.42, z + dir * 0.086]), "#2453B8");
  }

  if (wear) {
    // a door from another car, dust along the sills, two rust blooms, a taped headlamp
    const body = () => HALF_W;
    for (const side of [1, -1] as const) {
      const dust: [number, number][][] = [
        [[-1.84, 0.33], [-1.62, 0.33], [-1.62, 0.43], [-1.84, 0.48]],
        [[-0.8, 0.31], [0.74, 0.31], [0.74, 0.44], [0.4, 0.37], [0.0, 0.45], [-0.4, 0.38], [-0.8, 0.47]],
        [[1.56, 0.33], [1.82, 0.33], [1.82, 0.47], [1.56, 0.44]],
      ];
      for (const d of dust) add(sidePanel(d, side, 0.005, body), wear.dust);
      add(sidePanel([[0.645, 0.43], [0.645, 0.885], [-0.265, 0.885], [-0.265, 0.43]], side, 0.003, body), wear.panel);
      add(sidePanel([[-1.5, 0.7], [-1.42, 0.8], [-1.55, 0.86], [-1.7, 0.8], [-1.68, 0.69]], side, 0.004, body), wear.rust);
      add(sidePanel([[1.36, 0.68], [1.5, 0.66], [1.56, 0.74], [1.42, 0.76]], side, 0.004, body), wear.rust);
    }
    add(at(geo.rbox(0.36, 0.035, 0.01, 0.004), [0.49, 0.665, 1.9], [0, 0, 0.5]), "#B9A06A");
    add(at(geo.rbox(0.36, 0.035, 0.01, 0.004), [0.49, 0.665, 1.901], [0, 0, -0.5]), "#B9A06A");
  }
  return parts;
}

function wheelParts(wear?: SedanWear): Part[] {
  const parts: Part[] = [];
  for (const z of WHEEL_Z)
    for (const side of [1, -1]) {
      const missing = wear && side === 1 && z === WHEEL_Z[0]; // a used car has lost one hubcap
      const R: Vec3 = [0, 0, Math.PI / 2];
      parts.push({ g: at(geo.cyl(WHEEL_R, WHEEL_R, 0.2, 28), [side * 0.69, WHEEL_R, z], R), color: "#2A2730", ink: 0.8 });
      parts.push({ g: at(geo.cyl(0.19, 0.19, 0.02, 24), [side * 0.796, WHEEL_R, z], R), color: missing ? "#5A4A44" : "#D5D8DE", ink: 0 });
      parts.push({ g: at(geo.cyl(0.065, 0.065, 0.02, 16), [side * 0.806, WHEEL_R, z], R), color: missing ? "#2A2730" : "#9AA0AC", ink: 0 });
      if (!missing)
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          parts.push({ g: at(geo.cyl(0.02, 0.02, 0.02, 10), [side * 0.806, WHEEL_R + Math.sin(a) * 0.13, z + Math.cos(a) * 0.13], R), color: "#2A2730", ink: 0 });
        }
    }
  return parts;
}

let glowTexture: THREE.CanvasTexture | undefined;
const glowMats = new Map<string, THREE.MeshBasicMaterial>();
/** Soft additive glow on a card facing +Z: lit headlamps, a lamp behind cloth. strength 0..1. */
export const Glow: React.FC<{ size?: number; strength?: number; color?: string; position?: Vec3 }> = ({ size = 1, strength = 1, color = "#FFE08A", position }) => {
  if (!glowTexture) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [k, v] of [[0, 1], [0.12, 0.75], [0.35, 0.28], [0.65, 0.07], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${v})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    glowTexture = new THREE.CanvasTexture(c);
  }
  const step = Math.round(strength * 20) / 20;
  const key = `${color}:${step}`;
  if (!glowMats.has(key)) glowMats.set(key, new THREE.MeshBasicMaterial({ map: glowTexture, color, transparent: true, opacity: step, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  return step > 0 ? <mesh geometry={geo.plane(1, 1)} material={glowMats.get(key)} position={position} scale={size} /> : null;
};

const built = new Map<string, Built>();
const cachedBuild = (key: string, parts: () => Part[]) => {
  if (!built.has(key)) built.set(key, build(parts()));
  return built.get(key)!;
};

const Meshes: React.FC<{ b: Built; outline: number; shadow: boolean; /** false = casts a shadow but takes none */ receive?: boolean; /** one flat colour, no light bands */ flat?: boolean }> = ({ b, outline, shadow, receive = shadow, flat }) => {
  const look = toonLook();
  const ink = look.ink === "tint" ? INK : look.ink;
  return (
    <>
      {b.fills.map((f) => (
        <mesh key={f.color} geometry={f.g} material={flat ? flatMat(f.color) : toonMat(f.color)} castShadow={shadow} receiveShadow={receive} />
      ))}
      {outline > 0 ? b.hulls.map((h) => <mesh key={h.ink} geometry={h.g} material={outlineMat(Math.round(OUTLINE * look.outline * outline * h.ink * 1e5) / 1e5, ink, look.shading === "comic")} />) : null}
    </>
  );
};

/**
 * bounce: body height above the wheels (springs), metres. squash: 0 = none, + = flattened, - = stretched.
 * pitch: nose-down degrees. lights: headlamp glow 0..1. outline: scales the ink (use ~0.4 for a car far
 * away, where the comic look's screen-size line would swallow it). wear: the used, patched-up version.
 */
export const Sedan: React.FC<{
  color?: string;
  wear?: SedanWear | boolean;
  position?: Vec3;
  yaw?: number;
  roll?: number;
  bounce?: number;
  squash?: number;
  pitch?: number;
  lights?: number;
  outline?: number;
  shadow?: boolean;
  children?: React.ReactNode;
}> = ({ color = "#F4F1E8", wear, position = [0, 0, 0], yaw = 0, roll = 0, bounce = 0, squash = 0, pitch = 0, lights = 0, outline = 1, shadow = true, children }) => {
  const D = Math.PI / 180;
  const w: SedanWear | undefined = wear === true ? { panel: "#CFD6D8", dust: "#BFA27A", rust: "#A5562C" } : wear || undefined;
  const key = `${color}:${w ? `${w.panel}${w.dust}${w.rust}` : ""}`;
  const body = cachedBuild(`body:${key}`, () => bodyParts(color, w));
  const wheels = cachedBuild(`wheels:${w ? 1 : 0}`, () => wheelParts(w));
  return (
    <group position={position} rotation={[0, yaw * D, roll * D]} scale={[1 + squash * 0.5, 1 - squash, 1 + squash * 0.5]}>
      <Meshes b={wheels} outline={outline} shadow={shadow} />
      <group position={[0, bounce, 0]} rotation={[pitch * D, 0, 0]}>
        <Meshes b={body} outline={outline} shadow={shadow} />
        {lights > 0
          ? [-0.49, 0.49].map((x) => (
              <group key={x} position={[x, 0.655, 1.9]}>
                <Flat geometry={geo.rbox(0.32, 0.15, 0.02, 0.01)} color={lights > 0.35 ? "#FFD84A" : "#F9EDB4"} />
                {lights > 0.35 ? <Flat geometry={geo.rbox(0.22, 0.09, 0.02, 0.01)} color="#FFFDF0" position={[0, 0, 0.006]} /> : null}
                {/* small, so the halo stays off the grille and the ink */}
                <Glow size={0.8} strength={lights * 0.7} position={[0, 0, 0.05]} />
              </group>
            ))
          : null}
        {children}
      </group>
    </group>
  );
};

/** The red bow of a new thing: about 0.9 m wide, knot at the origin, loops along X, tails toward +Z. */
export const GiftBow: React.FC<{ color?: string; position?: Vec3; rotation?: Vec3; scale?: number }> = ({ color = "#E02B3C", position, rotation, scale = 1 }) => {
  const loops = cachedBuild(`bow:${color}`, () => [
    ...[-1, 1].flatMap((s) => [
      { g: at(geo.torus(0.17, 0.05).clone().scale(1.35, 0.85, 1.6), [s * 0.23, 0.13, 0], [0, 0, s * 0.35]), color, ink: 0.7 },
      { g: at(geo.rbox(0.13, 0.03, 0.42, 0.01), [s * 0.16, 0.02, 0.2], [0.12, s * 0.5, 0]), color, ink: 0.6 },
    ]),
    { g: at(geo.sphere(0.09, 20), [0, 0.1, 0]), color, ink: 0.7 },
  ]);
  return (
    <group position={position} rotation={rotation} scale={Math.max(0.001, scale)}>
      <Meshes b={loops} outline={1} shadow />
    </group>
  );
};

/** Gift ribbon over the car from nose to tail with a bow on the roof. Put it inside a Sedan. */
export const SedanRibbon: React.FC<{ color?: string; bow?: number }> = ({ color = "#E02B3C", bow = 1 }) => {
  const b = cachedBuild(`ribbon:${color}`, () => {
    const t = 0.022;
    const up = (o: number) => SEDAN_TOP.map(([z, y], i, all) => {
      const p = all[Math.max(0, i - 1)], n = all[Math.min(all.length - 1, i + 1)];
      const d = new THREE.Vector2(n[0] - p[0], n[1] - p[1]).normalize();
      // clear of the grille and lamps at the nose
      return new THREE.Vector2(z + d.y * o + (i < 2 && o > 0 ? 0.03 : 0), y - d.x * o);
    });
    const s = new THREE.Shape([...up(t * 1.6), ...up(-0.01).reverse()]);
    return [{ g: extrudeProfile(s, 0.22, 0.004), color, ink: 0.5 }];
  });
  return (
    <>
      {/* flat: the bonnet would otherwise catch the light as a pale patch on the band */}
      <Meshes b={b} outline={1} shadow flat />
      <GiftBow color={color} position={[0, ROOF_Y + 0.02, -0.3]} scale={bow} />
    </>
  );
};

/**
 * What a dust sheet hangs over: the side outline from front to back as [z, y], the half length of the cloth,
 * the height where the outline ends, the half width, how flat the top is across (0.26 = a car roof, higher = a tent),
 * the height of the hem (just above the ground unless given) and the depth of the folds there.
 */
export type SheetShape = { id: string; top: [number, number][]; length: number; floor: number; halfWidth: number; flat: number; hem?: number; fold?: number };
const SEDAN_SHEET: SheetShape = { id: "sedan", top: SEDAN_TOP, length: 2.02, floor: 0.72, halfWidth: 0.87, flat: 0.26 };
type SheetProps = { color?: string; position?: Vec3; yaw?: number; sway?: number };

export const SedanSheet: React.FC<SheetProps> = (p) => <DustSheet shape={SEDAN_SHEET} {...p} />;

/** A dust sheet draped over something, down to just above the ground, with folds toward the hem. */
export const DustSheet: React.FC<SheetProps & { shape: SheetShape }> = ({ shape, color = "#CDBFA6", position = [0, 0, 0], yaw = 0, sway = 0 }) => {
  const b = cachedBuild(`sheet:${shape.id}:${color}`, () => {
    const NZ = 120, NS = 64;
    const top = (z: number) => {
      // height of the top outline, widened a little and blurred so the cloth bridges the corners
      let sum = 0;
      for (let k = -6; k <= 6; k++) {
        const q = z * 0.93 + k * 0.016;
        let y = shape.floor;
        for (let i = 0; i + 1 < shape.top.length; i++) {
          const [z0, y0] = shape.top[i], [z1, y1] = shape.top[i + 1];
          if (q <= z0 && q >= z1 && z0 > z1) y = Math.max(y, lerp(y0, y1, (z0 - q) / (z0 - z1)));
        }
        sum += y;
      }
      return sum / 13 + 0.05;
    };
    const L = shape.length;
    const hem = shape.hem ?? 0.06;
    const lift = hem - 0.06;
    const v: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= NZ; i++) {
      const u = -1 + (2 * i) / NZ;
      const zn = Math.sin((u * Math.PI) / 2); // more rows at the ends
      const end = Math.pow(Math.max(0, 1 - Math.abs(zn) ** 30), 1 / 4); // rounds the corners in plan and drops the ends
      for (let j = 0; j <= NS; j++) {
        const th = (Math.PI * j) / NS;
        const c = Math.cos(th), s = Math.sin(th);
        const H = top(zn * L);
        const y = hem + (H - hem) * Math.pow(s, shape.flat) * (Math.abs(zn) > 0.999 ? 0.02 : Math.pow(end, 0.7));
        const low = Math.pow(1 - Math.min(1, (y - lift) / (H - lift)), 1.5);
        const x = Math.sign(c) * Math.pow(Math.abs(c), 0.36) * (shape.halfWidth + 0.12 * low) * (0.55 + 0.45 * end);
        const fold = low * (shape.fold ?? 0.055) * Math.sin(zn * L * 9 + (c > 0 ? 0 : 1.7));
        v.push(x + Math.sign(c) * fold, y, zn * L * (1 + 0.03 * low));
      }
    }
    for (let i = 0; i < NZ; i++)
      for (let j = 0; j < NS; j++) {
        const a = i * (NS + 1) + j, d = a + NS + 1;
        ix.push(a, a + 1, d, a + 1, d + 1, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    return [{ g, color, ink: 1 }];
  });
  return (
    <group position={position} rotation={[0, (yaw * Math.PI) / 180, 0]} scale={[1 + sway * 0.01, 1 + sway * 0.012, 1]}>
      {/* its own shadow would saw-tooth along the folds */}
      <Meshes b={b} outline={1} shadow receive={false} />
    </group>
  );
};
