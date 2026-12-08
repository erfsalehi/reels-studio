// قاضی تویی · قسمت ۱ · برق روی دیوار in three.js: seven shots. The yard is set.tsx, the men are cast.tsx; the
// courtroom, scales and crime-scene kit are in src/three. Word times come from audio/captions.json.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BenchEdge,
  BoltIcon,
  CameraRig,
  ChalkOutline,
  clamp01,
  Courtroom,
  DuskLights,
  ease,
  EvidenceMarker,
  Flat,
  GavelHand,
  gripAt,
  geo,
  Glow,
  HAND_POSES,
  idlePose,
  layerPose,
  lerp,
  mixHand,
  mixPose,
  PoliceTape,
  progress,
  REST,
  rng,
  Scales,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  Sky,
  SmokePuffs,
  Spark,
  Toon,
  track,
  wobble,
  WOOD,
  XRay,
  type Expression,
  type HandPose,
  type Pose,
  type PostOptions,
  type Vec3,
} from "../../../src/three";
import { useFontsReady } from "../../../src/compositor/fonts";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import type { Timing } from "../../../src/schema/timing";
import { Arcs, NightLight, Skyline, WALL, Yard } from "./set";
import { Crutch, Owner, Slipper, Thief, THIEF } from "./cast";

const timing = timingJson as Timing;
const words = captionsJson as { text: string; start: number; end: number }[];
const D = Math.PI / 180;
setToonLook({ shading: "comic", outline: 1, ink: "#14101A" });
const POST: PostOptions = { ssaa: 2, ao: false, dof: false, bloom: false, grade: { vignette: 0.35, saturation: 1.1, contrast: 0.07 } };
const POST_ROOM: PostOptions = { ...POST, dof: { aperture: 16, maxBlur: 6, foreground: false } };

/** Shot-local frame at which the k-th word of a beat starts (0-based inside the beat). */
const wordAt = (shot: number, k: number) => {
  const b = timing.beats[shot - 1];
  if (!b.words) throw new Error(`beat ${b.id} has no words`);
  return Math.round(words[b.words[0] + k].start * 30) - b.start_frame;
};
/** Mouth of whoever is speaking in this shot: open inside words, chattering. */
const talk = (shot: number, f: number, brow: number): Expression => {
  const t = (timing.beats[shot - 1].start_frame + f) / 30;
  let v = 0;
  for (const w of words) if (t > w.start - 0.05 && t < w.end + 0.08) v = Math.max(v, Math.min(1, (t - w.start + 0.05) / 0.06, (w.end + 0.08 - t) / 0.08));
  return { mouth: v * (0.5 + 0.5 * Math.abs(Math.sin(t * 22))), brow };
};
const shake = (f: number, at: number, amp: number, decay = 4): Vec3 =>
  f < at ? [0, 0, 0] : [Math.sin((f - at) * 2.9) * amp * Math.exp(-(f - at) / decay), Math.cos((f - at) * 3.7) * amp * Math.exp(-(f - at) / decay), 0];
const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const toward = (p: Pose, q: Partial<Pose>, t: number): Pose => mixPose(p, { ...p, ...q }, t);

// ---------------------------------------------------------------- shot_01 · hook: برق گرفت!
/** Both hands on the top wire, knees bent on the coping. */
const onWire: Pose = {
  ...REST,
  hipsY: -0.1,
  spine: [16, 0, 0],
  head: [-14, 0, 0],
  armL: { root: [-38, 0, 22], mid: 32 },
  armR: { root: [-38, 0, -22], mid: 32 },
  legL: { root: [-38, 0, 12], mid: 62 },
  legR: { root: [-30, 0, -14], mid: 52 },
};
const shocked: Pose = {
  ...REST,
  hipsY: 0.02,
  spine: [-8, 0, 0],
  head: [-10, 0, 0],
  armL: { root: [-20, 0, 128], mid: 30 },
  armR: { root: [-20, 0, -128], mid: 30 },
  legL: { root: [-6, 0, 32], mid: 34 },
  legR: { root: [-6, 0, -32], mid: 34 },
};
const jitter = (f: number, a: number): Vec3 => [Math.sin(f * 5.1) * a, Math.cos(f * 6.3) * a, 0];
const Rays: React.FC<{ f: number; at: Vec3; a: string; b: string; n?: number }> = ({ f, at, a, b, n = 14 }) => (
  <group position={at} rotation={[0, 0, f * 0.01]}>
    <Flat geometry={geo.plane(120, 120)} color={a} position={[0, 0, -0.3]} />
    {Array.from({ length: n }, (_, i) => (
      <group key={i} rotation={[0, 0, (i / n) * Math.PI * 2]}>
        <Flat geometry={geo.cone(6.4, 60, 3)} color={b} position={[0, -30, 0]} scale={[1, 1, 0.001]} />
      </group>
    ))}
  </group>
);

const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const big = wordAt(1, 5) - 2; // «برق»
  const feet: Vec3 = [0, WALL.top, -0.05];
  if (f < big) {
    // a first jolt inside the first half second, then he hangs on, dazed, looking for the police
    const FIRST = 5;
    const END = 17;
    const jolt = f >= FIRST && f < END;
    const daze = f >= END ? 1 : 0;
    const glance = track(f, [[END + 6, 0], [END + 13, 34], [END + 24, 34], [END + 32, -34], [big, -34]]);
    const pose = jolt ? mixPose(onWire, shocked, 0.8) : layerPose(onWire, { head: [daze * 4, daze * glance, 0], hips: [0, 0, daze * wobble(f, END, 5, 12, 0.3)] });
    const p = plus(feet, jolt ? jitter(f, 0.025) : [0, 0, 0]);
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={plus([0.5, 2.35, track(f, [[0, 5.5], [big, 4.8]])], shake(f, FIRST, 0.07, 6))} target={[0, 3.3, 0]} fov={38} />
        <NightLight focus={[0, 3, 0]} />
        <Skyline />
        <Yard f={f} live={jolt ? 1 : 0.55} />
        {jolt ? (
          <XRay pose={pose} position={p} scale={0.98} />
        ) : (
          <Thief sack pose={pose} position={p} expr={{ mouth: daze ? 0.12 : 0, brow: daze ? -16 : 8 }} hands={{ L: { pose: HAND_POSES.fist }, R: { pose: HAND_POSES.fist } }} />
        )}
        {jolt ? <Arcs f={f} at={[0, 3.45, 0.35]} n={8} reach={1.15} width={0.022} /> : null}
        {[-0.42, 0.42].map((x) => {
          const r = rng(Math.floor(f / 2) * 17 + (x > 0 ? 1 : 2));
          return <Spark key={x} position={[x, WALL.top + 0.8, 0.28]} size={0.12 + r() * 0.16} spin={r() * 3} />;
        })}
        <SmokePuffs at={[0, 4.15, 0]} frame={f} amount={daze} size={0.075} />
      </ShotCanvas>
    );
  }
  const g = f - big;
  const pose = layerPose(shocked, {
    armL: { root: [0, 0, 7 * Math.sin(f * 2.1)], mid: 8 * Math.sin(f * 2.7) },
    armR: { root: [0, 0, 7 * Math.cos(f * 2.3)], mid: 8 * Math.cos(f * 2.9) },
    head: [0, 0, 6 * Math.sin(f * 2.2)],
  });
  const p = plus([0, WALL.top + 0.12, -0.05], jitter(f, 0.03));
  const bones = Math.floor(g / 5) % 2 === 0; // 3 swaps a second at most
  return (
    <ShotCanvas post={{ ...POST, grade: { vignette: 0.2, saturation: 1.12, contrast: 0.07 } }}>
      <CameraRig position={plus([-0.35, 2.5, lerp(5.3, 4.8, ease.out(clamp01(g / (n - big))))], shake(f, big, 0.1, 9))} target={[0, 3.4, 0]} fov={38} roll={-4} />
      <NightLight focus={[0, 3, 0]} zap />
      <Rays f={f} at={[0, 3.6, -18]} a="#22A7DC" b="#6FE6FF" />
      <Yard f={f} live={1} />
      {bones ? (
        <XRay pose={pose} position={p} scale={0.98} />
      ) : (
        <Thief burnt pose={pose} position={p} lift={0.8} expr={{ mouth: 1, brow: -24 }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
      )}
      <Arcs f={f} at={[0, 3.6, -0.35]} n={9} reach={1.25} inner={0.6} width={0.026} />
      {[[-0.62, 4.5, 14, 0.42], [0.5, 4.62, -16, 0.46]].map(([x, y, a, s], i) => (
        <BoltIcon key={i} position={[x, y, 0.5]} rotation={[0, 0, (a + 4 * Math.sin(f * 0.9 + i)) * D]} scale={s * progress(g, 2 + i * 3, 9 + i * 3, (t) => ease.back(t))} />
      ))}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- court: the judge's eye view
const CourtLight: React.FC<{ radius?: number }> = ({ radius = 5 }) => (
  <>
    <Sky top="#1B5962" horizon="#1B5962" sunDir={[0, -1, 0]} sunSize={0.001} />
    <DuskLights sunDir={[-0.55, 1, 0.85]} sunColor="#FFF3DC" sunIntensity={2.5} sky="#C9D8E8" groundColor="#B08A5A" fill={1.15} focus={[0, 0.8, 0]} radius={radius} />
  </>
);
type Cam = { p: Vec3; q: Vec3; fov?: number };
const Court: React.FC<{ cam: Cam; bench?: boolean; children: React.ReactNode }> = ({ cam, bench = true, children }) => (
  <ShotCanvas post={POST_ROOM}>
    <CameraRig position={cam.p} target={cam.q} fov={cam.fov ?? 38} />
    <CourtLight />
    <Courtroom />
    {children}
    {bench ? <BenchEdge position={cam.p} target={cam.q} fov={cam.fov ?? 38} /> : null}
  </ShotCanvas>
);
/** Standing on the left leg, the plastered right one forward, the crutch under the right arm. */
const onCrutch = (f: number): Pose =>
  layerPose(idlePose(f, 50), {
    hips: [0, 0, 3],
    spine: [4, 0, 8],
    legR: { root: [-30, 0, -8], mid: 4 },
    armR: { root: [10, 0, -22], mid: 24 },
  });
/** The crutch runs from the right fist to the floor; its cuff is on the arm (cast.tsx). */
const PlantedCrutch: React.FC<{ pose: Pose }> = ({ pose }) => {
  const [x, y, z] = gripAt(THIEF, pose, "R");
  const lean = 9;
  return <Crutch position={[x - y * Math.tan(lean * D), 0, z + y * Math.tan(17 * D)]} lean={lean} pitch={-17} h={y / Math.cos(lean * D) / Math.cos(17 * D)} />;
};
const CourtThief: React.FC<{ pose: Pose; expr: Expression; position?: Vec3; yaw?: number; left?: HandPose; twist?: number }> = ({ pose, expr, position = [0, 0, 0], yaw = 0, left = HAND_POSES.relaxed, twist = 0 }) => (
  <group position={position} rotation={[0, yaw * D, 0]}>
    <Thief plaster pose={pose} expr={expr} hands={{ L: { pose: left, twist }, R: { pose: HAND_POSES.grip } }} />
    <PlantedCrutch pose={pose} />
  </group>
);

// ---------------------------------------------------------------- shot_02 · he falls, then he sues
const StarBurst: React.FC<{ position: Vec3; size: number }> = ({ position, size }) =>
  size <= 0.01 ? null : (
    <group position={position} scale={size}>
      {([["#14101A", 1.14], ["#FF4B3E", 1], ["#FFE23F", 0.58]] as const).map(([color, k], layer) =>
        Array.from({ length: 9 }, (_, i) => (
          <group key={`${layer}:${i}`} rotation={[0, 0, (i / 9) * Math.PI * 2]} position={[0, 0, layer * 0.02]} scale={k}>
            <Flat geometry={geo.cone(0.34, i % 2 ? 1.0 : 1.3, 3)} color={color} position={[0, i % 2 ? 0.5 : 0.65, 0]} scale={[1, 1, 0.01]} />
          </group>
        )),
      )}
    </group>
  );
const Dust: React.FC<{ f: number; at: number; r?: number; pos: Vec3 }> = ({ f, at, r = 0.9, pos }) => {
  const t = (f - at) / 18;
  if (t <= 0 || t >= 1) return null;
  const q = rng(3);
  return (
    <>
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i / 22) * Math.PI * 2 + q() * 0.4;
        const d = r * (0.6 + 0.7 * ease.out(t)) * (0.85 + q() * 0.3);
        const k = Math.max(0.001, (0.09 + q() * 0.12) * (t < 0.25 ? t / 0.25 : 1 - (t - 0.25) / 0.75));
        return <Flat key={i} geometry={geo.sphere(1, 16)} color="#D9D4EE" opacity={0.8} position={[pos[0] + Math.cos(a) * d * 1.2, 0.08 + t * 0.4 * q(), pos[2] + Math.sin(a) * d * 0.7]} scale={k} />;
      })}
    </>
  );
};
const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(2, 3) - 3; // «حالا»
  if (f < cut) {
    const LAND = wordAt(2, 0) + 5; // on «افتاد»
    const crack = wordAt(2, 2); // «شکست»
    const t = clamp01(f / LAND);
    const air = f < LAND;
    const hop = !air && f < LAND + 9 ? 0.22 * Math.sin(((f - LAND) / 9) * Math.PI) : 0;
    const lying: Pose = {
      ...REST,
      head: [-6, 14, wobble(f, LAND, 12, 10, 0.3)],
      armR: { root: [-30, 0, -120], mid: 35 },
      armL: { root: [-84, 0, 14], mid: 40 },
      legL: { root: [-26, 0, 4], mid: 50 },
      legR: { root: [-50 + wobble(f, crack, 22, 7, 0.4), 0, -24], mid: -18 },
    };
    const flail = layerPose(shocked, {
      armL: { root: [40 * Math.sin(f * 1.3), 0, 0], mid: 0 },
      armR: { root: [40 * Math.cos(f * 1.3), 0, 0], mid: 0 },
      legL: { root: [30 * Math.sin(f), 0, 0], mid: 0 },
    });
    const y = lerp(WALL.top + 0.9, 0.2, t * t) + hop;
    const z = lerp(0.35, 1.7, t);
    const k = ease.smooth(f / cut);
    const drop = ease.smooth(clamp01(f / (LAND + 3))); // the camera falls with him
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={plus([0.35, lerp(2.3, 1.5, drop), lerp(7.7, 6.6, k)], shake(f, LAND, 0.13, 5))} target={plus([0, lerp(2.9, 0.35, drop), 0.8], shake(f, LAND, 0.08, 5))} fov={38} />
        <NightLight focus={[0, 1, 1.5]} />
        <Skyline moon={[-3, 11, -40]} />
        <Yard f={f} live={0.5} />
        <group position={[0, y, z]} rotation={[-34 * t * D, 0, 0]}>
          <group rotation={[0, 0, -86 * t * D]}>
            <group position={[0, -0.8, 0]}>
              <Thief burnt pose={air ? flail : lying} lift={air ? 0.7 : 0.15} expr={{ mouth: air ? 1 : f >= crack ? 0.95 : 0.4, brow: -24 }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
            </group>
          </group>
        </group>
        <Dust f={f} at={LAND} pos={[0, 0, 1.7]} />
        <StarBurst position={[-0.42, 0.68, 1.35]} size={f < crack ? 0 : 0.25 * progress(f, crack, crack + 4, (x) => ease.back(x, 2.4)) * (1 - progress(f, crack + 12, crack + 18))} />
        <SmokePuffs at={[0.1, 0.5, 1.3]} frame={f} amount={progress(f, LAND, LAND + 6)} size={0.1} spread={0.8} n={9} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const diye = wordAt(2, 6) - cut; // «دیه»
  const point = progress(g, 6, 11, (x) => ease.back(x)) - 0.25 * progress(g, 0, 5) * (1 - progress(g, 6, 9)); // a wind-up first
  const pose = toward(onCrutch(f), { armL: { root: [-58, 0, 84 + wobble(g, diye, 16, 7, 0.35) + wobble(g, 12, 8, 6, 0.3)], mid: 4 }, spine: [12, -6, 12], head: [-6, 6, -4] }, point);
  const cam: Cam = { p: plus([0.2, 1.9, track(g, [[0, 5.4], [n - cut, 5.0]])], shake(g, diye, 0.02)), q: [0.14, 0.66, 0] };
  return (
    <Court cam={cam}>
      <CourtThief pose={pose} expr={{ mouth: 0.3 + 0.6 * Math.abs(Math.sin(g * 0.5)), brow: 22 }} left={mixHand(HAND_POSES.relaxed, HAND_POSES.point, clamp01(point))} yaw={-6} />
    </Court>
  );
};

// ---------------------------------------------------------------- the scene of the crime
/** Police lights behind the wall, red and blue in turn, about once a second. */
const Sirens: React.FC<{ f: number; spill?: boolean; y?: number; size?: number }> = ({ f, spill, y = 2.5, size = 5.5 }) => {
  const a = 0.5 + 0.5 * Math.sin(f * 0.2);
  return (
    <>
      <Glow size={size} strength={0.75 * a} color="#FF2D3C" position={[-2.0, y, -1.2]} />
      <Glow size={size} strength={0.75 * (1 - a)} color="#2E6BFF" position={[2.0, y, -1.2]} />
      {/* and what spills over onto the wall */}
      {spill ? <Glow size={size * 0.8} strength={0.55 * a} color="#FF2D3C" position={[-1.9, 1.5, 0.6]} /> : null}
      {spill ? <Glow size={size * 0.8} strength={0.6 * (1 - a)} color="#2E6BFF" position={[1.9, 1.5, 0.6]} /> : null}
    </>
  );
};
const Crowbar: React.FC<{ position?: Vec3; yaw?: number }> = ({ position, yaw = 0 }) => (
  <group position={position} rotation={[0, yaw * D, 0]}>
    <Toon geometry={geo.capsule(0.024, 0.62)} color="#E8452F" rotation={[0, 0, Math.PI / 2]} position={[0, 0.03, 0]} outline={0.014} />
    <Toon geometry={geo.torus(0.075, 0.024, Math.PI * 0.95)} color="#E8452F" position={[0.33, 0.03, -0.075]} rotation={[Math.PI / 2, 0, -Math.PI / 2]} outline={0.014} />
    <Toon geometry={geo.rbox(0.12, 0.02, 0.05, 0.008)} color="#C9D3E6" position={[-0.37, 0.035, 0]} rotation={[0, 0, 0.12]} outline={0.01} />
  </group>
);
/** The sack, tipped over, with a brass teapot rolled out of it. */
const Loot: React.FC = () => (
  <group>
    <Toon geometry={geo.sphere(0.3, 28)} color="#C79A5B" position={[0, 0.25, 0]} scale={[1.15, 0.86, 0.95]} />
    <Toon geometry={geo.cone(0.15, 0.26, 18)} color="#C79A5B" position={[-0.4, 0.22, 0.05]} rotation={[0, 0, -Math.PI / 2 + 0.1]} outline={0.014} />
    <Toon geometry={geo.torus(0.085, 0.02)} color="#7A4B26" position={[-0.33, 0.23, 0.04]} rotation={[0, Math.PI / 2, 0]} outline={0.008} />
    <Toon geometry={geo.rbox(0.17, 0.17, 0.02, 0.01)} color="#A97A42" position={[0.06, 0.28, 0.28]} rotation={[-0.15, 0.1, 0.12]} outline={0.008} />
    <group position={[-0.66, 0.11, 0.2]} rotation={[0, 0.6, -0.35]}>
      <Toon geometry={geo.sphere(0.11, 20)} color="#F2C230" outline={0.012} />
      <Toon geometry={geo.capsule(0.018, 0.12)} color="#F2C230" position={[-0.14, 0.04, 0]} rotation={[0, 0, 0.9]} outline={0.009} />
      <Toon geometry={geo.torus(0.06, 0.013)} color="#F2C230" position={[0.12, 0.01, 0]} outline={0.008} />
      <Toon geometry={geo.sphere(0.03, 12)} color="#E8452F" position={[0, 0.125, 0]} outline={0.007} />
    </group>
  </group>
);
/** The yard as the police left it. `pops` scales each marker in. */
const Scene: React.FC<{ f: number; live?: number; pulse?: boolean; tape?: boolean; pops?: [number, number, number]; pool?: boolean; chalk?: boolean }> = ({ f, live = 0.3, pulse, tape = true, pops = [1, 1, 1], pool, chalk = true }) => (
  <>
    <NightLight focus={[0.3, 0.6, 1.6]} radius={6.5} />
    <Skyline moon={[-5.5, 12, -40]} moonSize={3} />
    <Sirens f={f} spill={tape} />
    <Yard f={f} live={live} pulse={pulse} pool={pool} />
    {chalk ? <ChalkOutline position={[-0.42, 0, 1.8]} yaw={-8} /> : null}
    <group position={[1.28, 0, 2.05]} rotation={[0, -0.25, 0]}>
      <Loot />
    </group>
    <Crowbar position={[0.84, 0, 3.0]} yaw={14} />
    <EvidenceMarker digit="۱" position={[1.5, 0, 2.85]} yaw={-10} size={0.36} pop={pops[0]} />
    <EvidenceMarker digit="۲" position={[-0.4, WALL.top, 0.02]} yaw={6} size={0.27} pop={pops[1]} />
    <EvidenceMarker digit="۳" position={[-1.15, 0, 0.62]} yaw={8} size={0.42} pop={pops[2]} />
    {tape ? (
      <>
        <PoliceTape from={[-2.6, 1.1, 5.6]} to={[2.5, 0.8, 5.5]} sag={0.12} frame={f} />
        <PoliceTape from={[-2.4, 2.95, 5.6]} to={[2.6, 3.2, 5.5]} sag={0.08} frame={f + 20} />
      </>
    ) : null}
  </>
);

// ---------------------------------------------------------------- shot_03 · title: the scene, then the gavel
const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const hit = wordAt(3, 3); // «قاضی»
  const again = wordAt(3, 4); // «تویی»
  const cut = hit - 9;
  if (f < cut) {
    const t = ease.smooth(f / cut);
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={[lerp(-0.8, 0.2, t), lerp(2.8, 4.6, t), lerp(11.6, 10.2, t)]} target={[0.32, lerp(0.95, 0.5, t), 1.5]} fov={38} />
        <Scene f={f} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const h = hit - cut;
  const a = again - cut;
  const up = track(g, [[0, 0.9], [h - 5, 1, ease.in], [h, 0, ease.out], [h + 5, 0.16, ease.out], [a - 6, 0.62, ease.in], [a, 0, ease.out], [a + 5, 0.05], [a + 9, 0]]);
  const bang = plus(shake(g, h, 0.02, 5), shake(g, a, 0.016, 5));
  return (
    <ShotCanvas post={{ ...POST_ROOM, dof: { aperture: 7, maxBlur: 8, foreground: false } }}>
      <CameraRig position={plus([0.16, 0.5, lerp(1.62, 1.46, g / (n - cut))], bang)} target={plus([0.11, 0.1, 0], bang)} fov={38} />
      <CourtLight radius={2} />
      <Rays f={g * 1.5} at={[0, 0.1, -6]} a="#B3123A" b="#D8264C" n={16} />
      <Toon geometry={geo.rbox(3, 0.08, 1.5, 0.02)} color="#17715F" position={[0, -0.04, 0.42]} outline={0.014} />
      <Toon geometry={geo.rbox(3, 0.05, 0.05, 0.015)} color={WOOD.light} position={[0, 0.0, -0.33]} outline={0.012} />
      <GavelHand up={up} />
      {[h, a].map((at) => {
        const t = (g - at) / 8;
        if (t <= 0 || t >= 1) return null;
        return Array.from({ length: 9 }, (_, i) => {
          const ang = (i / 9) * Math.PI * 2;
          const d = 0.2 + 0.16 * ease.out(t);
          return <Flat key={`${at}:${i}`} geometry={geo.capsule(0.01, 0.07)} color="#FFE23F" position={[Math.cos(ang) * d, 0.07 + Math.abs(Math.sin(ang)) * 0.06, Math.sin(ang) * d * 0.8]} rotation={[0, -ang, Math.PI / 2 - 0.4]} scale={1 - t} />;
        });
      })}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_04 · the three exhibits
/** The warning sign that should have been there: it shows up on the bricks, then it's gone and its outline stays empty. */
const GhostSign: React.FC<{ empty: number; show: number; gone: number; f: number }> = ({ empty, show, gone, f }) => {
  const s = show * (1 - gone);
  const dash = s > 0.8 ? 0.001 : empty + 0.001; // hidden while the sign covers them
  return (
    <group position={[-0.9, 1.04, 0.2]} scale={0.92}>
      {[0, 1, 2].map((k) => (
        <group key={k} rotation={[0, 0, (k * 2 * Math.PI) / 3]}>
          {Array.from({ length: 6 }, (_, i) => (
            <Flat key={i} geometry={geo.rbox(0.095, 0.026, 0.004, 0.002)} color="#FFFFFF" position={[(i - 2.5) * 0.155, -0.29, 0]} scale={[dash, dash, 1]} />
          ))}
        </group>
      ))}
      {s > 0.01 ? (
        <group scale={s * (1 + 0.03 * Math.sin(f * 0.4))} position={[0, 0, 0.02]}>
          <Flat geometry={geo.cyl(0.54, 0.54, 0.012, 3)} color="#14101A" rotation={[-Math.PI / 2, 0, 0]} />
          <Flat geometry={geo.cyl(0.46, 0.46, 0.012, 3)} color="#FFD23F" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.01]} />
          <BoltIcon position={[0, 0.01, 0.04]} scale={0.42} color="#14101A" />
        </group>
      ) : null}
    </group>
  );
};
const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cuts = [0, wordAt(4, 6) - 4, wordAt(4, 11) - 4, wordAt(4, 17) - 4, n]; // «مدرک دو», «که صاحب‌خونه», «مدرک سه»
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[c]) / (cuts[c + 1] - cuts[c]);
  const pop = (word: number, shot: number) => (c === shot ? progress(f, wordAt(4, word) - 3, wordAt(4, word) + 6, (x) => ease.back(x, 2.2)) : 1);
  const down = ease.inout(clamp01((t - 0.05) / 0.8));
  const sign = wordAt(4, 19); // «تابلوی»
  const gone = wordAt(4, 22); // «نبود!»
  const cams: Cam[] = [
    { p: [lerp(0.65, 0.95, t), lerp(2.2, 1.9, t), lerp(7.3, 6.9, t)], q: [0.98, 0.1, 2.55] },
    { p: [lerp(-1.0, -0.35, t), lerp(2.55, 2.75, t), lerp(4.1, 3.6, t)], q: [0.0, 2.88, 0] },
    { p: [lerp(1.2, 1.75, t), lerp(3.2, 1.35, down), lerp(3.6, 2.7, t)], q: [2.02, lerp(3.05, 1.02, down), 0.15] },
    { p: plus([lerp(-0.5, -0.85, t), 1.35, lerp(5.5, 4.9, t)], shake(f, gone, 0.03)), q: [-0.95, 0.52, 0] },
  ];
  const puff = (f - gone - 2) / 12;
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={cams[c].p} target={cams[c].q} fov={38} />
      <Scene f={f} tape={false} live={[0.2, 0.9, 0.5, 0.2][c]} pulse={c === 1 || c === 2} pops={[pop(0, 0), pop(6, 1), pop(17, 3)]} pool={c !== 3} chalk={c !== 3} />
      {c === 3 ? <GhostSign f={f} empty={progress(f, wordAt(4, 17) + 2, wordAt(4, 17) + 12, (x) => ease.back(x))} show={progress(f, sign - 2, sign + 8, (x) => ease.back(x))} gone={progress(f, gone, gone + 4, ease.in)} /> : null}
      {c === 3 && puff > 0 && puff < 1
        ? Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            const d = 0.25 + 0.5 * ease.out(puff);
            return <Toon key={i} geometry={geo.sphere(1, 18)} color="#FFFFFF" castShadow={false} outline={0.012} position={[-0.9 + Math.cos(a) * d, 1.04 + Math.sin(a) * d, 0.35]} scale={(i % 3 ? 0.14 : 0.22) * (1 - puff) + 0.001} />;
          })
        : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_05 · the owner
const ownerRant = (f: number): Pose => {
  const beat = Math.sin(f * 0.42);
  return layerPose(idlePose(f, 34), {
    spine: [20 + 6 * beat, 8, 0],
    head: [-16, -4, 3 * Math.sin(f * 0.3)],
    legL: { root: [-20, 0, 4], mid: 16 },
    legR: { root: [8, 0, -6], mid: 12 },
    armR: { root: [-104 + 30 * beat, 0, -16], mid: 62 - 34 * beat },
    armL: { root: [-30, 0, 34 + 8 * Math.sin(f * 0.35)], mid: 70 },
  });
};
const Shot05: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(5, 6) - 3; // «کارت دعوت»
  if (f < cut) {
    // thumps his own chest on «دیوار خودمه، برق خودمه»
    const chest = progress(f, wordAt(5, 2) - 3, wordAt(5, 2) + 4) * (1 - progress(f, cut - 8, cut));
    const pose = toward(ownerRant(f), { armL: { root: [-22, -50, 16], mid: 104 } }, chest);
    return (
      <Court cam={{ p: [-0.1, 1.9, lerp(4.8, 4.35, f / cut)], q: [-0.02, 0.8, 0] }}>
        <Owner slipper position={[0, 0, lerp(-0.7, 0, progress(f, 0, 9, ease.out))]} yaw={2} pose={pose} expr={talk(5, f, 24)} hands={{ L: { pose: HAND_POSES.flat } }} />
      </Court>
    );
  }
  const g = f - cut;
  const pose = toward(ownerRant(f), { armL: { root: [-40, 0, 12], mid: 92 }, head: [-14, 0, 6] }, progress(g, 0, 7));
  return (
    <Court cam={{ p: [0.04, 1.86, lerp(3.5, 3.25, g / (n - cut))], q: [-0.12, 1.14, 0] }} bench={false}>
      <Owner slipper yaw={-4} pose={pose} expr={talk(5, f, 24)} hands={{ L: { pose: HAND_POSES.open, twist: -80 } }} />
    </Court>
  );
};

// ---------------------------------------------------------------- shot_06 · the burglar
const Shot06: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cuts = [0, wordAt(6, 3) - 3, wordAt(6, 5) - 3, n]; // «ولی آدمم», «یه تابلو»
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const g = f - cuts[c];
  const t = g / (cuts[c + 1] - cuts[c]);
  const heart: Partial<Pose> = { armL: { root: [-22, -50, 16], mid: 104 }, head: [4, 0, 10] };
  if (c === 0) {
    const pose = toward(layerPose(onCrutch(f), { head: [6, 0, 0] }), heart, progress(f, wordAt(6, 2) - 5, wordAt(6, 2) + 5)); // «دزدم»
    return (
      <Court cam={{ p: [-0.1, 1.9, lerp(5.2, 4.8, t)], q: [-0.06, 0.7, 0] }}>
        <CourtThief pose={pose} expr={talk(6, f, -20)} left={HAND_POSES.flat} yaw={4} />
      </Court>
    );
  }
  if (c === 1) {
    const pose = toward(onCrutch(f), { ...heart, head: [-4, 0, 12 + 3 * Math.sin(g * 0.25)] }, 1);
    return (
      <Court cam={{ p: [0.12, 1.75, lerp(2.5, 2.2, t)], q: [0.0, 1.26, 0] }} bench={false}>
        <CourtThief pose={pose} expr={talk(6, f, -20)} left={HAND_POSES.flat} yaw={2} />
      </Court>
    );
  }
  // two-shot: he points next door, perfectly reasonable; the owner can't believe it
  const next = wordAt(6, 8) - cuts[2]; // «می‌رفتم»
  const point = progress(g, next - 4, next + 5, (x) => ease.back(x));
  const pose = toward(onCrutch(f), { armL: { root: [-72, 0, 76], mid: 30 }, head: [0, 16, -2], spine: [4, 6, 7] }, point);
  const shock = progress(g, next + 4, next + 12);
  const fell = g - (next + 12);
  const dropped = fell >= 0;
  const drop = clamp01(fell / 7);
  const hop = fell > 7 && fell < 14 ? Math.sin(((fell - 7) / 7) * Math.PI) : 0;
  const ownerPose = toward(
    layerPose(idlePose(f), { head: [0, 38, 0], spine: [0, 12, 0], armL: { root: [14, -50, 30], mid: 84 } }),
    { armL: { root: [4, 0, 5], mid: 4 }, armR: { root: [4, 0, -5], mid: 4 }, spine: [10, 4, 0], head: [-2, 24, 0] },
    shock,
  );
  return (
    <Court cam={{ p: [0.12, 1.9, lerp(6.2, 5.95, t)], q: [0.09, 0.72, 0] }}>
      <CourtThief position={[0.26, 0, 0.1]} pose={pose} expr={talk(6, f, -12)} left={mixHand(HAND_POSES.relaxed, HAND_POSES.point, clamp01(point))} yaw={-6} />
      <Owner slipper={!dropped} position={[-0.62, 0.03, -0.2]} yaw={14} pose={ownerPose} expr={{ mouth: shock * 1.1, brow: 18 - 46 * shock }} hands={{ L: { pose: HAND_POSES.relaxed } }} />
      {dropped ? (
        // the slipper falls out of his hand, bounces and lies there
        <group position={[-0.84 + 0.1 * drop, 0.05 + 0.6 * (1 - drop * drop) + 0.12 * hop, 0.02 + 0.08 * drop]} rotation={[-1.2 * drop, 0, 1.35 * drop]} scale={1 + 0.15 * drop}>
          <Slipper />
        </group>
      ) : null}
    </Court>
  );
};

// ---------------------------------------------------------------- shot_07 · the scales: your verdict
const Shot07: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const a = wordAt(7, 3); // «صاحب‌خونه دیه بده»
  const b = wordAt(7, 6); // «دزد هیچی نگیره»
  const c3 = wordAt(7, 9); // «یا نصف‌نصف»
  const say = wordAt(7, 11); // «کامنت کن»
  // the owner is in the left pan, the thief in the right; + lowers the left one
  const base = track(f, [[0, 0], [a - 3, 0, (x) => ease.back(x, 2)], [a + 12, 17], [b - 3, 16, (x) => ease.back(x, 2)], [b + 13, -17], [c3 - 2, -16, (x) => ease.back(x, 2.4)], [c3 + 14, 0]]);
  const tilt = base + (f < a ? 4 * Math.sin(f * 0.2) : 0) + (f > c3 + 12 ? 11 * Math.sin((f - c3 - 12) * 0.13) : 0);
  const gasp = Math.abs(Math.cos(f * 0.13));
  const sway = 20 * Math.sin(f * 0.36);
  const sink = clamp01(tilt / 12); // the owner goes down
  const rise = clamp01(-tilt / 12); // the thief goes down
  const ownerPose = layerPose(idlePose(f, 26), {
    armL: { root: [-26, 0, 34 + sway], mid: 54 },
    armR: { root: [-34, 0, -22 + sway], mid: 62 },
    spine: [2 + 10 * sink, 0, sway * 0.5 - tilt * 0.4],
    hipsY: -0.04,
    legL: { root: [-12, 0, 7], mid: 22 },
    legR: { root: [-12, 0, -7], mid: 22 },
  });
  const thiefPose = layerPose(onCrutch(f), { armL: { root: [-34, 0, 28 - sway], mid: 62 }, spine: [10 * rise, 0, -sway * 0.3 - tilt * 0.4] });
  const cuts = [0, b - 4, c3 - 4, say - 3, n];
  const k = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[k]) / (cuts[k + 1] - cuts[k]);
  const cams: Cam[] = [
    { p: [lerp(-0.6, -0.2, t), 1.9, lerp(9.6, 9.3, t)], q: [0, 2.0, 0] },
    { p: [lerp(0.8, 0.5, t), 1.7, lerp(9.3, 9.1, t)], q: [0, 2.0, 0] },
    { p: [0, 2.0, lerp(9.5, 9.3, t)], q: [0, 2.0, 0] },
    { p: [lerp(0.5, -0.4, t), 1.8, lerp(9.3, 9.1, t)], q: [0, 2.0, 0] },
  ];
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={cams[k].p} target={cams[k].q} fov={38} />
      <Sky top="#1D1650" horizon="#1D1650" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[-0.5, 1, 0.85]} sunColor="#FFF6E4" sunIntensity={2.5} sky="#B4ACF0" groundColor="#5B4AA0" fill={1.15} focus={[0, 1.4, 0]} radius={5} />
      <Rays f={f * 0.6} at={[0, 2.2, -16]} a="#231A5E" b="#2E2376" />
      <Flat geometry={geo.plane(80, 60)} color="#191247" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} />
      <Flat geometry={geo.cyl(3.0, 3.0, 0.2, 72)} color="#4A37B0" position={[0, -0.1, 0]} />
      <Scales
        tilt={tilt}
        height={2.9}
        arm={0.98}
        drop={1.94}
        pan={0.58}
        left={<group scale={1.06} position={[0, 0.07, 0]}><Owner slipper pose={ownerPose} yaw={14} expr={{ mouth: 0.15 + 0.35 * gasp + 0.6 * sink, brow: 16 - 40 * sink }} hands={{ L: { pose: HAND_POSES.open } }} /></group>}
        right={<group scale={1.06}><CourtThief pose={thiefPose} yaw={-10} expr={{ mouth: 0.1 + 0.3 * gasp + 0.6 * rise, brow: 6 - 28 * rise }} left={HAND_POSES.open} /></group>}
      />
    </ShotCanvas>
  );
};

/** The evidence digits are drawn with Vazirmatn, so nothing renders before it has loaded. */
const withFont = (Shot: React.FC): React.FC => {
  const Ready: React.FC = () => (useFontsReady(["Vazirmatn"]) ? <Shot /> : null);
  return Ready;
};
const SHOTS = { shot_01: Shot01, shot_02: Shot02, shot_03: withFont(Shot03), shot_04: withFont(Shot04), shot_05: Shot05, shot_06: Shot06, shot_07: Shot07 };
registerRoot(() => <ShotCompositions timing={timing} shots={SHOTS} />);
