/**
 * The set of یه لحظه فکر کن (channels/moamma): the violet thinking room, the bulb who hosts every riddle, the countdown
 * ring and the Persian question mark. Episodes import it, so a fix here reaches all of them; an episode's own props and
 * camera work stay in reels/<slug>/three/. Reference episode: reels/moamma-001. Not in the kit's index: import it by path.
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { clamp01, ease, lerp, rng, type Vec3 } from "./motion";
import { Glow } from "./sedan";
import { DuskLights } from "./Stage";
import { Flat, geo, Toon } from "./toon";

const D = Math.PI / 180;
const made = new Map<string, THREE.BufferGeometry>();
const once = <G extends THREE.BufferGeometry>(key: string, make: () => G): G => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key) as G;
};
/** A geometry that changes every frame: rebuilt when `key` changes, the old one freed. */
function useLive(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const g = useMemo(make, [key]);
  useEffect(() => () => g.dispose(), [g]);
  return g;
}
const k3 = (v: Vec3) => v.map((x) => x.toFixed(3)).join(",");

// ---------------------------------------------------------------- the room
export type Room = { wall: string; mark: string; floor: string };
/** Violet = thinking (the channel's colour), red = wrong, gold = the bulb is lit, night = it burned out. */
export const ROOMS = {
  think: { wall: "#5B3FD6", mark: "#6B50E4", floor: "#7A60EE" },
  fact: { wall: "#2F6FE0", mark: "#4381EC", floor: "#5B95F5" },
  wrong: { wall: "#D8343C", mark: "#E34A4F", floor: "#EC6461" },
  lit: { wall: "#F7A81B", mark: "#FBB938", floor: "#FFCB57" },
  night: { wall: "#221A52", mark: "#2C2365", floor: "#2410A8" },
} satisfies Record<string, Room>;

export const RiddleLight: React.FC<{ focus?: Vec3; radius?: number; sun?: number; fill?: number; dir?: Vec3 }> = ({ focus = [0, 0.8, 0], radius = 5, sun = 2.6, fill = 1.2, dir = [-0.5, 1, 0.85] }) => (
  <DuskLights sunDir={dir} sunColor="#FFF8EA" sunIntensity={sun} sky="#DCD6FF" groundColor="#8C86B8" fill={fill} focus={focus} radius={radius} shadowMap={4096} />
);

/** Floor, wall and big pale question marks drifting across the wall. */
export const Backdrop: React.FC<{ f: number; room: Room; z?: number; marks?: boolean }> = ({ f, room, z = -9, marks = true }) => {
  const r = rng(8);
  return (
    <>
      <Flat geometry={geo.plane(120, 80)} color={room.wall} position={[0, 0, z]} />
      <Toon geometry={geo.plane(120, 60)} color={room.floor} outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z + 30]} castShadow={false} />
      {marks
        ? Array.from({ length: 20 }, (_, i) => {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const s = 1.5 + r() * 0.7;
            const y = ((row * 2.9 + (col % 2) * 1.45 + f * 0.006) % 14.5) - 0.6;
            return <QuestionMark key={i} flat color={room.mark} position={[(col - 1.5) * 2.7 + (r() - 0.5) * 0.5, y, z + 0.3]} rotation={[0, 0, (r() - 0.5) * 0.7 + 0.06 * Math.sin(f * 0.03 + i)]} scale={[s, s, 0.02]} />;
          })
        : null}
    </>
  );
};

// ---------------------------------------------------------------- ؟
const MARK: [number, number][] = [[0.34, 0.66], [0.27, 0.9], [0.02, 1.02], [-0.25, 0.92], [-0.35, 0.67], [-0.24, 0.43], [-0.05, 0.25], [0, 0.02]];
const markTube = () => once("mark", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(MARK.map(([x, y]) => new THREE.Vector3(x, y, 0))), 64, 0.115, 20));
/** The Persian question mark (it opens to the right), 1.45 tall with its dot resting on y = 0. */
export const QuestionMark: React.FC<{ color?: string; position?: Vec3; rotation?: Vec3; scale?: Vec3 | number; flat?: boolean }> = ({ color = "#FFD23F", position, rotation, scale = 1, flat }) => {
  const parts: [THREE.BufferGeometry, Vec3][] = [
    [markTube(), [0, 0.3, 0]],
    [geo.sphere(0.115, 20), [MARK[0][0], MARK[0][1] + 0.3, 0]],
    [geo.sphere(0.115, 20), [0, 0.32, 0]],
    [geo.sphere(0.145, 28), [0, 0, 0]],
  ];
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group position={[0, 0.145, 0]}>
        {parts.map(([g, p], i) => (flat ? <Flat key={i} geometry={g} color={color} position={p} /> : <Toon key={i} geometry={g} color={color} position={p} />))}
      </group>
    </group>
  );
};

/** Red cross that pops over a wrong answer; faces +Z, about 1 wide. */
export const Cross: React.FC<{ position?: Vec3; scale?: number; color?: string; spin?: number }> = ({ position, scale = 1, color = "#FF3B3B", spin = 0 }) =>
  scale < 0.01 ? null : (
    <group position={position} scale={scale} rotation={[0, 0, spin]}>
      {[1, -1].map((s) => (
        <Toon key={s} geometry={geo.rbox(1.15, 0.28, 0.16, 0.07)} color={color} rotation={[0, 0, s * 45 * D]} position={[0, 0, s * 0.006]} />
      ))}
      {[1, -1].map((s) => (
        <Flat key={`f${s}`} geometry={geo.rbox(1.12, 0.25, 0.02, 0.008)} color={color} rotation={[0, 0, s * 45 * D]} position={[0, 0, 0.085]} />
      ))}
    </group>
  );

// ---------------------------------------------------------------- faces
export type Mouth = "smile" | "grin" | "open" | "flat" | "wavy" | "small" | "smirk";
export type FaceState = {
  /** Where the pupils look: -1..1 each way (+x is the character's left, the viewer's right). */
  look?: [number, number];
  /** 0 wide open .. 1 closed; one number or [viewer's left eye, viewer's right eye]. */
  lid?: number | [number, number];
  /** Brow height (eye heights) and tilt in degrees (+ = worried, - = sly), viewer's left then right. */
  brow?: [number, number];
  tilt?: [number, number];
  mouth?: Mouth;
  /** Pupil size, 1 = normal. */
  pupil?: number;
};

/** A blink every few seconds; add it to any lid value. */
export const blink = (f: number, period = 78, at = 30) => {
  const t = (f + period - at) % period;
  return t < 7 ? Math.sin((t / 7) * Math.PI) : 0;
};

const lidCap = (amount: number) => {
  const k = Math.round(clamp01(amount) * 20);
  return once(`lid:${k}`, () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.max(0.01, (k / 20) * Math.PI * 0.82)));
};

const MOUTHS: Record<Exclude<Mouth, "grin" | "open" | "small">, [number, number][]> = {
  smile: [[-1, 0.28], [-0.5, -0.14], [0, -0.28], [0.5, -0.14], [1, 0.28]],
  flat: [[-0.7, 0], [0, 0.03], [0.7, 0]],
  wavy: [[-1, 0], [-0.6, 0.2], [-0.2, -0.16], [0.2, 0.18], [0.6, -0.16], [1, 0.08]],
  smirk: [[-0.8, -0.1], [-0.2, -0.14], [0.4, -0.02], [0.9, 0.34]],
};

/** Eyes, brows and mouth on a surface facing +Z; `size` is the eye radius. The skin colour makes the lids. */
export const Face: React.FC<{ state: FaceState; size: number; gap?: number; skin: string; ink?: string; mouthY?: number; mouthZ?: number; mouthW?: number; line?: number }> = ({
  state,
  size: e,
  gap = 1.12,
  skin,
  ink = "#14101A",
  mouthY = -1.75,
  mouthZ = 0,
  mouthW = 1,
  line = 0.012,
}) => {
  const { look = [0, 0], lid = 0, brow = [0, 0], tilt = [0, 0], mouth = "smile", pupil = 1 } = state;
  const lids = typeof lid === "number" ? [lid, lid] : lid;
  const stroke = mouth !== "grin" && mouth !== "open" && mouth !== "small" ? once(`mouth:${mouth}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(MOUTHS[mouth].map(([x, y]) => new THREE.Vector3(x, y, 0))), 32, 0.13, 10)) : null;
  return (
    <group>
      {[-1, 1].map((s, i) => (
        <group key={s} position={[s * e * gap, 0, 0]}>
          <Toon geometry={geo.sphere(1, 32)} color="#FFFFFF" scale={[e, e * 1.14, e * 0.55]} outline={line} castShadow={false} receiveShadow={false} />
          <group position={[look[0] * e * 0.4, look[1] * e * 0.44, e * (0.55 * Math.sqrt(Math.max(0.2, 1 - (look[0] * 0.4) ** 2 - (look[1] * 0.386) ** 2)) - 0.04)]}>
            <Flat geometry={geo.sphere(1, 24)} color={ink} scale={[e * 0.46 * pupil, e * 0.52 * pupil, e * 0.12]} />
            <Flat geometry={geo.sphere(1, 12)} color="#FFFFFF" position={[-e * 0.15, e * 0.2, e * 0.13]} scale={[e * 0.14, e * 0.16, e * 0.03]} />
          </group>
          {lids[i] > 0.03 ? <Toon geometry={lidCap(lids[i])} color={skin} scale={[e * 1.06, e * 1.2, e * 0.78]} rotation={[0.25, 0, 0]} outline={line * 0.7} castShadow={false} receiveShadow={false} /> : null}
          <Flat geometry={geo.capsule(0.2, 1.1)} color={ink} position={[s * e * 0.05, e * (1.5 + brow[i]), e * 0.35]} rotation={[0, 0, Math.PI / 2 - s * tilt[i] * D]} scale={[e * 1, e * 1, e * 0.6]} />
        </group>
      ))}
      <group position={[0, e * mouthY, mouthZ]} scale={e * mouthW}>
        {stroke ? <Flat geometry={stroke} color={ink} scale={[0.85, 0.85, 0.5]} /> : null}
        {mouth === "small" ? <Flat geometry={geo.sphere(1, 20)} color="#5A1626" scale={[0.26, 0.32, 0.1]} /> : null}
        {mouth === "grin" || mouth === "open" ? (
          <>
            <Toon geometry={once("grin", () => new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2))} color="#5A1626" scale={[mouth === "open" ? 0.75 : 1.05, mouth === "open" ? 1.2 : 0.95, 0.22]} position={[0, 0.4, 0]} outline={line * 0.8} castShadow={false} receiveShadow={false} />
            <Flat geometry={geo.rbox(1.5, 0.2, 0.06, 0.02)} color="#FFFFFF" position={[0, 0.27, 0.2]} scale={[mouth === "open" ? 0.75 : 1.08, 1, 1]} />
            <Flat geometry={geo.sphere(1, 20)} color="#FF6F78" position={[0, mouth === "open" ? -0.42 : -0.26, 0.17]} scale={[0.42, 0.24, 0.06]} />
          </>
        ) : null}
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the bulb
/** Glass outline: radius at height above the collar. */
const GLASS: [number, number][] = [[0.25, 0], [0.27, 0.08], [0.33, 0.2], [0.43, 0.36], [0.52, 0.54], [0.56, 0.74], [0.53, 0.94], [0.42, 1.12], [0.25, 1.23], [0.0, 1.27]];
const glassCurve = new THREE.SplineCurve(GLASS.map(([r, y]) => new THREE.Vector2(r, y)));
const glassGeo = () => once("glass", () => new THREE.LatheGeometry(glassCurve.getPoints(48).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 56));
const glassPts = glassCurve.getPoints(200);
/** z of the glass front at (x, y), y above the collar. */
const glassZ = (x: number, y: number) => {
  const p = glassPts.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
  return Math.sqrt(Math.max(0, p.x * p.x - x * x));
};
const onGlass = (pts: [number, number][], off = 0.012) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, glassZ(x, y) + off)));
const GLASS_OFF = "#D5E6F7";
const GLASS_DEAD = "#7E7AA6";
const GLASS_ON = "#FFDF3D";
const mixHex = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), Math.round(clamp01(t) * 12) / 12).getHexString()}`;

const Hose: React.FC<{ from: Vec3; to: Vec3; bend: Vec3; r: number; color: string }> = ({ from, to, bend, r, color }) => {
  const g = useLive(`${k3(from)}|${k3(to)}|${k3(bend)}|${r}`, () => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(...bend)), b), 20, r, 12);
  });
  return <Toon geometry={g} color={color} outline={0.015} />;
};

export type GloveShape = "open" | "fist" | "point";
/** Chunky cartoon glove: wrist at the origin, fingers along +Y, back of the hand toward +Z. `side` 1 = thumb on +X. */
const Glove: React.FC<{ shape: GloveShape; side: 1 | -1 }> = ({ shape, side }) => (
  <group>
    <Toon geometry={geo.cyl(0.085, 0.095, 0.06, 24)} color="#FFFFFF" position={[0, 0.0, 0]} />
    <Toon geometry={geo.sphere(0.13, 28)} color="#FFFFFF" position={[0, 0.13, 0]} scale={[1.05, 1, 0.72]} />
    {[-1, 0, 1].map((k) => {
      const straight = shape === "open" || (shape === "point" && k === side);
      return straight ? (
        <group key={k} position={[k * 0.078, 0.2, 0]} rotation={[0, 0, -k * (shape === "open" ? 22 : 4) * D]}>
          <Toon geometry={geo.capsule(0.05, shape === "point" ? 0.16 : 0.1)} color="#FFFFFF" position={[0, 0.07, 0]} />
        </group>
      ) : (
        <Toon key={k} geometry={geo.capsule(0.048, 0.06)} color="#FFFFFF" position={[k * 0.078, 0.2, -0.05]} rotation={[0.6, 0, 0]} />
      );
    })}
    <group position={[side * 0.1, 0.1, -0.01]} rotation={[0, 0, -side * (shape === "open" ? 62 : 30) * D]}>
      <Toon geometry={geo.capsule(0.048, 0.08)} color="#FFFFFF" position={[0, 0.06, 0]} />
    </group>
  </group>
);

export type HandAt = {
  /** Glove wrist, in the bulb's own space. */
  at: Vec3;
  /** Degrees. [0,0,0] = fingers up, back of the hand to the viewer. */
  rot?: Vec3;
  shape?: GloveShape;
  /** How far the arm's middle swings out (bulb space). */
  bend?: Vec3;
  /** Something in this hand, in glove space. */
  hold?: React.ReactNode;
};
/** Hands at rest by the sides. */
export const HANDS_DOWN: { l: HandAt; r: HandAt } = {
  l: { at: [-0.66, 0.5, 0.12], rot: [0, 0, 165], shape: "open", bend: [-0.16, 0.1, 0] },
  r: { at: [0.66, 0.5, 0.12], rot: [0, 0, -165], shape: "open", bend: [0.16, 0.1, 0] },
};
export const mixHandAt = (a: HandAt, b: HandAt, t: number): HandAt => {
  const m = (x: Vec3 = [0, 0, 0], y: Vec3 = [0, 0, 0]): Vec3 => [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)];
  return { at: m(a.at, b.at), rot: m(a.rot, b.rot), bend: m(a.bend, b.bend), shape: t > 0.5 ? b.shape : a.shape, hold: t > 0.5 ? b.hold : a.hold };
};

/** Height of the bulb from the floor to the top of the glass, and of its eyes. */
export const BULB = { height: 2.0, eyes: 1.46, collar: 0.73 } as const;

/**
 * The host: a light bulb on two legs, facing +Z. `l` and `r` are the viewer's left and right.
 * lit 0..1 turns it on (glow and rays behind it are separate: BulbGlow); dead 0..1 is burned out, sooty glass.
 * squash: + flattened, - stretched. lean/twist in degrees. hop lifts the body, feet included.
 */
export const Bulb: React.FC<{
  position?: Vec3;
  yaw?: number;
  scale?: number;
  face: FaceState;
  lit?: number;
  dead?: number;
  squash?: number;
  lean?: number;
  tip?: number;
  hop?: number;
  /** Body moves down toward the feet (bent knees), metres. */
  crouch?: number;
  hands?: { l: HandAt; r: HandAt };
  feet?: { l: Vec3; r: Vec3 };
}> = ({ position = [0, 0, 0], yaw = 0, scale = 1, face, lit = 0, dead = 0, squash = 0, lean = 0, tip = 0, hop = 0, crouch = 0, hands = HANDS_DOWN, feet = { l: [-0.2, 0, 0.04], r: [0.2, 0, 0.04] } }) => {
  const glass = mixHex(mixHex(GLASS_OFF, GLASS_DEAD, dead), GLASS_ON, lit);
  const wire = mixHex(dead > 0.5 ? "#2B2540" : "#8A93B8", "#FF7A1A", lit);
  const eyeY = BULB.eyes - BULB.collar;
  const filament = once("filament", () => new THREE.TubeGeometry(onGlass([[-0.15, 1.08], [-0.11, 1.165], [-0.055, 1.095], [0, 1.18], [0.055, 1.095], [0.11, 1.165], [0.15, 1.08]]), 60, 0.015, 8));
  const shine = once("shine", () => new THREE.TubeGeometry(onGlass([[-0.44, 0.72], [-0.43, 0.86], [-0.37, 0.99], [-0.29, 1.08]], 0.004), 24, 0.026, 8));
  const wide = 1 + squash * 0.6;
  return (
    <group position={[position[0], position[1] + hop, position[2]]} rotation={[0, yaw * D, 0]} scale={scale}>
      {([["l", -1], ["r", 1]] as const).map(([k, s]) => (
        <group key={k}>
          <Hose from={[s * 0.11, 0.42 - crouch, 0]} to={[feet[k][0], feet[k][1] + 0.12, feet[k][2] - 0.04]} bend={[s * (0.02 + crouch * 0.5), 0, crouch * 0.9]} r={0.048} color="#14101A" />
          <group position={feet[k]} rotation={[0, s * 14 * D, 0]}>
            <Toon geometry={geo.rbox(0.2, 0.06, 0.36, 0.028)} color="#FFFFFF" position={[0, 0.032, 0.05]} />
            <Toon geometry={geo.sphere(0.5, 28)} color="#F0413A" position={[0, 0.085, 0.07]} scale={[0.19, 0.2, 0.32]} />
            <Toon geometry={geo.cyl(0.075, 0.09, 0.1, 24)} color="#F0413A" position={[0, 0.14, -0.04]} />
          </group>
        </group>
      ))}
      <group position={[0, 0.4 - crouch, 0]} rotation={[tip * D, 0, -lean * D]} scale={[wide, 1 - squash, wide]}>
        <group position={[0, -0.4, 0]}>
          {/* screw base */}
          <Toon geometry={geo.cyl(0.16, 0.09, 0.08, 32)} color="#2B2540" position={[0, 0.4, 0]} />
          <Toon geometry={geo.cyl(0.225, 0.2, 0.28, 40)} color="#AEB6CC" position={[0, 0.57, 0]} />
          {[0.49, 0.57, 0.65].map((y, i) => (
            <Toon key={y} geometry={geo.torus(0.212 + i * 0.006, 0.03)} color="#D3DAEA" position={[0, y, 0]} rotation={[Math.PI / 2 + 0.05, 0, 0]} outline={0.009} />
          ))}
          <Toon geometry={geo.cyl(0.265, 0.255, 0.07, 40)} color="#AEB6CC" position={[0, 0.725, 0]} />
          <group position={[0, BULB.collar, 0]}>
            <Toon geometry={glassGeo()} color={glass} />
            <Flat geometry={filament} color={wire} />
            <Flat geometry={shine} color="#FFFFFF" opacity={dead > 0.5 ? 0.35 : 0.95} />
            <group position={[0, eyeY, glassZ(0.15, eyeY) - 0.02]}>
              <Face state={face} size={0.14} skin={glass} mouthY={-1.85} mouthZ={glassZ(0, eyeY - 0.26) - glassZ(0.15, eyeY) + 0.03} />
            </group>
          </group>
          {([["l", -1, hands.l], ["r", 1, hands.r]] as const).map(([k, s, h]) => (
            <group key={k}>
              <Hose from={[s * 0.33, 0.98, 0.04]} to={h.at} bend={h.bend ?? [s * 0.18, -0.12, 0.05]} r={0.045} color="#14101A" />
              <group position={h.at} rotation={[(h.rot?.[0] ?? 0) * D, (h.rot?.[1] ?? 0) * D, (h.rot?.[2] ?? 0) * D]}>
                <Glove shape={h.shape ?? "open"} side={s === 1 ? -1 : 1} />
                {h.hold}
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

/** Light rays and a glow behind a lit bulb centred on `position`. */
export const BulbGlow: React.FC<{ f: number; amount: number; position?: Vec3; size?: number; color?: string }> = ({ f, amount, position = [0, 1.5, -1.2], size = 1, color = "#FFF3B0" }) =>
  amount <= 0.02 ? null : (
    <group position={position} scale={size}>
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i} rotation={[0, 0, (i / 12) * Math.PI * 2 + f * 0.012]}>
          <Flat geometry={geo.capsule(0.06, 0.3)} color={color} position={[0, 1.02 + 0.12 * amount + (i % 2) * 0.1 + 0.04 * Math.sin(f * 0.4 + i), 0]} scale={[1, amount * (i % 2 ? 0.75 : 1.1), 0.2]} />
        </group>
      ))}
      <Glow size={3.6} strength={0.55 * amount} color="#FFE98A" position={[0, 0, -0.1]} />
    </group>
  );

// ---------------------------------------------------------------- countdown
/** Countdown ring facing +Z; `left` 1..0 is how much is left, running out clockwise from the top. */
export const CountRing: React.FC<{ left: number; radius?: number; tube?: number; color?: string; track?: string; position?: Vec3; pulse?: number }> = ({ left, radius = 1.4, tube = 0.11, color = "#FFD23F", track: bed = "#2A1C7A", position, pulse = 0 }) => {
  const arc = Math.max(0.001, Math.min(1, left)) * Math.PI * 2;
  const g = useLive(`ring:${radius}:${tube}:${arc.toFixed(3)}`, () => new THREE.TorusGeometry(radius, tube, 14, Math.max(8, Math.round(arc * 24)), arc));
  const end = (a: number): Vec3 => [Math.cos(a) * radius, Math.sin(a) * radius, 0];
  return (
    <group position={position} scale={1 + pulse * 0.05}>
      <Toon geometry={once(`bed:${radius}:${tube}`, () => new THREE.TorusGeometry(radius, tube * 0.72, 12, 120))} color={bed} position={[0, 0, -0.06]} castShadow={false} receiveShadow={false} />
      {left > 0.004 ? (
        // the arc starts at the top and is eaten clockwise
        <group rotation={[0, 0, Math.PI / 2]}>
          <Toon geometry={g} color={color} castShadow={false} receiveShadow={false} />
          <Toon geometry={geo.sphere(tube, 18)} color={color} position={end(0)} castShadow={false} receiveShadow={false} outline={0} />
          <Toon geometry={geo.sphere(tube * 1.5, 20)} color="#FFFFFF" position={end(arc)} castShadow={false} receiveShadow={false} />
        </group>
      ) : null}
    </group>
  );
};

/** A one-off puff (a burned-out filament, a pop): solid balls that fly out and shrink. */
export const Puff: React.FC<{ f: number; at: number; position: Vec3; n?: number; r?: number; size?: number; color?: string; frames?: number }> = ({ f, at, position, n = 10, r = 0.8, size = 0.16, color = "#CFC9EE", frames = 20 }) => {
  const t = (f - at) / frames;
  if (t <= 0 || t >= 1) return null;
  const q = rng(13);
  return (
    <group position={position}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + q();
        const d = r * ease.out(t) * (0.7 + q() * 0.5);
        const s = size * (0.7 + q() * 0.6) * (1 - t) ** 0.7;
        return <Toon key={i} geometry={geo.sphere(1, 18)} color={color} position={[Math.cos(a) * d, Math.sin(a) * d * 0.8 + t * 0.35, 0.1 * q()]} scale={s} castShadow={false} />;
      })}
    </group>
  );
};
