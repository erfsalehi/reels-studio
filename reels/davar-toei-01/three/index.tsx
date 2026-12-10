// داور تویی · قسمت ۱ in three.js: kits, cameras and the seven 3D shots. The stadium, humanoid and
// motion kit live in src/three; the play itself is in action.ts. Render: `reel three davar-toei-01`.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Ball,
  BlobShadow,
  CameraAttached,
  CameraRig,
  DashedPath,
  Flat,
  geo,
  Humanoid,
  idlePose,
  layerPose,
  REST,
  Whistle,
  RingMarker,
  runPose,
  ShotCanvas,
  ShotCompositions,
  Sky,
  Stadium,
  Toon,
  track,
  track3,
  wobble,
  ease,
  HAND_POSES,
  mixHand,
  NightMatchLook,
  beats,
  hitstop,
  impactAt,
  ImpactBurst,
  Shards,
  MotionTrail,
  SpeedLines,
  Stretch,
  NIGHT_POST,
  setToonLook,
  Subject,
  type Expression,
  type PostOptions,
  type HumanoidSpec,
  type Pose,
  type Vec3,
} from "../../../src/three";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import type { Timing } from "../../../src/schema/timing";
import { Referee, REF_SPOT } from "./referee";
import { A_CLEAR, ballAt, ballPath, ballSpin, chasers, keeperAt, strikerAt, subAt, subPath, GZ } from "./action";

const timing = timingJson as Timing;

// ---------------------------------------------------------------- the comic look (lookdev: look-comic-*)
setToonLook({ shading: "comic", outline: 1, ink: "#0E0B10" });
const POST = NIGHT_POST;
const words = captionsJson as { text: string; start: number; end: number }[];
const D = Math.PI / 180;

// ---------------------------------------------------------------- kits (reel.yaml cast)
const RED = "#D62828";
const BLUE = "#1E5BD8";
const WHITE = "#F4F4EE";
const player = (shirt: string, over: Partial<HumanoidSpec> = {}): HumanoidSpec => ({
  skin: "#C98E68",
  hair: "#1E1612",
  hairStyle: "short",
  shirt,
  pants: WHITE,
  socks: shirt,
  shoes: "#1B1B22",
  shortSleeves: true,
  build: 1.05,
  proportions: "hero",
  trim: WHITE,
  ...over,
});
const STRIKER = player(BLUE, { skin: "#B47A55" });
const RED_PLAYER = player(RED);
const BLUE_PLAYER = player(BLUE, { skin: "#D9A27E", hair: "#3A2418" });
const KEEPER = player("#B5E61D", { pants: "#1B1B22", socks: "#1B1B22", gloves: "#F4F4EE", shortSleeves: false, skin: "#D9A27E", scale: 1.04 });
const SUB: HumanoidSpec = { ...player("#2A2D3A"), vest: "#FF4A2E", pants: "#1B1B22", socks: RED, shortSleeves: false, hair: "#2B1A10" };
const CAP_RED = player(RED, { beard: "#1E1612", armband: "#FFD23F", scale: 1.03, build: 1.1 });
const CAP_BLUE = player(BLUE, { hairStyle: "slick", armband: "#FFD23F", skin: "#D9A27E", hair: "#2B1A10", scale: 1.04 });

// ---------------------------------------------------------------- look: a floodlit night derby (src/three/stadium)
const Look = NightMatchLook;
type Cam = { position: Vec3; target: Vec3; fov: number; roll?: number };
const Camera: React.FC<{ cam: Cam }> = ({ cam }) => <CameraRig position={cam.position} target={cam.target} fov={cam.fov} roll={cam.roll} />;

// ---------------------------------------------------------------- speech: mouths and the VAR waveform
const beatStart = (shot: number) => timing.beats[shot - 1].start_frame;
/** 0..1 loudness stand-in at global time `t` s: on inside a word, with a quick attack and release. */
export function speech(t: number): number {
  let v = 0;
  for (const w of words) {
    if (t < w.start - 0.05 || t > w.end + 0.08) continue;
    const inW = Math.min(1, (t - w.start + 0.05) / 0.06, (w.end + 0.08 - t) / 0.08);
    v = Math.max(v, inW);
  }
  return v;
}
const mouthAt = (shot: number, f: number): Expression => {
  const t = (beatStart(shot) + f) / 30;
  const s = speech(t);
  return { mouth: s * (0.55 + 0.45 * Math.abs(Math.sin(t * 23))), brow: 22 };
};

// ---------------------------------------------------------------- acting
const kickFollow: Partial<Pose> = {
  legR: { root: [-75, 0, 0], mid: 8 },
  legL: { root: [10, 0, 0], mid: 18 },
  armL: { root: [-10, 0, 55], mid: 10 },
  armR: { root: [25, 0, -45], mid: 15 },
  spine: [-12, 0, 0],
};
const armsUp: Partial<Pose> = { armL: { root: [-160, 0, 25], mid: 10 }, armR: { root: [-160, 0, -25], mid: 10 } };
const handsOnHead: Partial<Pose> = { armL: { root: [-150, 0, 55], mid: 120 }, armR: { root: [-150, 0, -55], mid: 120 } };

const Striker: React.FC<{ a: number }> = ({ a }) => {
  const s = strikerAt(a);
  const run = runPose(s.run, 9, 1.15);
  let pose: Pose = a < 12 ? layerPose(REST, kickFollow) : run;
  if (a >= 12 && a < 20) pose = layerPose(run, {}); // straight into the run
  const cheer = track(a, [[84, 0], [92, 1]]);
  const dismay = track(a, [[A_CLEAR + 4, 0], [A_CLEAR + 14, 1]]);
  if (cheer > 0 && dismay < 1) pose = { ...pose, armL: lerpLimb(pose.armL, armsUp.armL!, cheer * (1 - dismay)), armR: lerpLimb(pose.armR, armsUp.armR!, cheer * (1 - dismay)) };
  if (dismay > 0) pose = { ...pose, armL: lerpLimb(pose.armL, handsOnHead.armL!, dismay), armR: lerpLimb(pose.armR, handsOnHead.armR!, dismay) };
  const fist = mixHand(HAND_POSES.relaxed, HAND_POSES.fist, cheer * (1 - dismay));
  return <Humanoid spec={STRIKER} position={s.p} yaw={s.yaw} pose={pose} expr={{ mouth: cheer * (1 - dismay) * 0.8 + dismay * 0.5, brow: dismay * 15 }} hands={{ L: { pose: fist }, R: { pose: fist } }} />;
};
const lerpLimb = (x: Pose["armL"], y: Pose["armL"], t: number): Pose["armL"] => ({
  root: [x.root[0] + (y.root[0] - x.root[0]) * t, x.root[1] + (y.root[1] - x.root[1]) * t, x.root[2] + (y.root[2] - x.root[2]) * t],
  mid: x.mid + (y.mid - x.mid) * t,
});

const Keeper: React.FC<{ a: number }> = ({ a }) => {
  const k = keeperAt(a);
  const crouch: Partial<Pose> = { hipsY: -0.12, legL: { root: [-25, 0, 8], mid: 45 }, legR: { root: [-25, 0, -8], mid: 45 }, armL: { root: [-30, 0, 40], mid: 20 }, armR: { root: [-30, 0, -40], mid: 20 }, spine: [12, 0, 0] };
  const reach: Partial<Pose> = { armL: { root: [-170, 0, 15], mid: 0 }, armR: { root: [-170, 0, -15], mid: 0 }, legL: { root: [10, 0, 6], mid: 30 }, legR: { root: [-20, 0, -6], mid: 50 }, spine: [-10, 0, 0], head: [-25, 0, 0] };
  let pose = layerPose(REST, crouch);
  pose = mixPoseSafe(pose, layerPose(REST, reach), k.jump);
  // falls onto his back: pivot at the hips
  const lie = -82 * k.fall;
  return (
    <group position={[k.p[0], k.p[1] - 0.62 * k.fall, k.p[2]]} rotation={[0, k.yaw * D, 0]}>
      <group position={[0, 0.8, 0]} rotation={[lie * D, 0, 0]}>
        <group position={[0, -0.8, 0]}>
          <Humanoid spec={KEEPER} pose={pose} expr={{ mouth: 0.5 * k.jump, brow: 10 }} />
        </group>
      </group>
    </group>
  );
};
const mixPoseSafe = (a: Pose, b: Pose, t: number): Pose => {
  const L = (x: Pose["armL"], y: Pose["armL"]) => lerpLimb(x, y, t);
  const R = (x: Vec3, y: Vec3): Vec3 => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
  return { hipsY: a.hipsY + (b.hipsY - a.hipsY) * t, hips: R(a.hips, b.hips), spine: R(a.spine, b.spine), head: R(a.head, b.head), armL: L(a.armL, b.armL), armR: L(a.armR, b.armR), legL: L(a.legL, b.legL), legR: L(a.legR, b.legR) };
};

const Sub: React.FC<{ a: number }> = ({ a }) => {
  const s = subAt(a);
  const run = runPose(s.run, 9, 1.3);
  const slidePose: Pose = {
    ...REST,
    hipsY: 0,
    spine: [-8, 0, 0],
    head: [18, 0, 0],
    legL: { root: [-38, 0, 4], mid: 0 }, // leading leg along the grass, boot on the ball
    legR: { root: [5, 0, -6], mid: 85 },
    armL: { root: [-40, 0, 70], mid: 20 },
    armR: { root: [-20, 0, -80], mid: 25 },
  };
  const pose = mixPoseSafe(run, slidePose, s.slide);
  const lean = -62 * s.slide;
  return (
    <group position={[s.p[0], -0.5 * s.slide, s.p[2]]} rotation={[0, s.yaw * D, 0]}>
      <group position={[0, 0.8, 0]} rotation={[lean * D, 0, 0]}>
        <group position={[0, -0.8, 0]}>
          <Humanoid spec={SUB} pose={pose} expr={{ mouth: 0.3 + 0.5 * s.slide, brow: 20 }} />
        </group>
      </group>
    </group>
  );
};

const Chasers: React.FC<{ a: number }> = ({ a }) => (
  <>
    {chasers.map((c, i) => {
      const s = c.at(a);
      return <Humanoid key={i} spec={c.kit === "red" ? RED_PLAYER : BLUE_PLAYER} position={s.p} yaw={s.yaw} pose={runPose(s.run + c.seed, 8, 1.3)} />;
    })}
  </>
);

/** The whole play at action time `a`. */
const Play: React.FC<{ a: number; extras?: boolean; rate?: number }> = ({ a, extras = true, rate = 1 }) => {
  const b = ballAt(a);
  const before = ballAt(a - rate / 2);
  const after = ballAt(a + rate / 2);
  return (
    <>
      <MotionTrail points={[0, 1, 2, 3, 4].map((i) => ballAt(a - i * rate))} radius={0.15} opacity={0.4} />
      <group position={b}>
        <Stretch velocity={[after[0] - before[0], after[1] - before[1], after[2] - before[2]]} gain={0.9} max={1.6}>
          <Ball position={[0, 0, 0]} spin={ballSpin(a)} />
        </Stretch>
      </group>
      <BlobShadow x={b[0]} z={b[2]} height={b[1]} />
      <Subject k={0}>
        <Striker a={a} />
      </Subject>
      <Subject k={1}>
        <Keeper a={a} />
      </Subject>
      <Subject k={2}>
        <Sub a={a} />
      </Subject>
      {extras ? <Chasers a={a} /> : null}
    </>
  );
};

// ---------------------------------------------------------------- word-timed cuts
/** Shot-local frame where the `nth` occurrence of `text` starts in shot `shot`'s beat (captions.json). */
function wordAt(shot: number, text: string, nth = 0): number {
  const b = timing.beats[shot - 1];
  const s0 = b.start_frame / 30;
  const s1 = (b.start_frame + b.frames) / 30;
  const hits = words.filter((w) => w.start >= s0 - 0.001 && w.start < s1 && w.text.replace(/[^\p{L}\p{N}]/gu, "") === text);
  if (!hits[nth]) throw new Error(`word "${text}" #${nth} not in beat ${b.id}`);
  return Math.round(hits[nth].start * 30) - b.start_frame;
}

// ---------------------------------------------------------------- shots
/** shot_01 · b1 hook: referee POV running in behind the play; cut to a low reverse from behind the goal as it rolls in and the bib sprints across. */
const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(1, "جا") - 4;
  const a = 4 + (f * 114) / (n - 1); // the ball reaches the line as b2 starts
  if (f < cut) {
    const bob = Math.sin((f / 8) * Math.PI) * 0.05;
    const z = track(f, [[0, -31.4], [cut, -34.6]]);
    const cam: Cam = { position: [track(f, [[0, -4.0], [cut, -3.2]]), 1.68 + bob, z], target: [track(f, [[0, -2.8], [cut, -0.9]]), 1.15 + bob * 0.5, GZ], fov: track(f, [[0, 54], [cut, 48]]), roll: Math.sin((f / 16) * Math.PI) * 1.2 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[0, 0, -46]} radius={16} frame={f} />
        <Stadium frame={f} excite={track(f, [[0, 0.5], [cut, 0.8]])} />
        <Play a={a} rate={114 / (n - 1)} />
        <SpeedLines frame={f} inner={0.8} opacity={0.4} count={36} />
      </ShotCanvas>
    );
  }
  // behind the net, low: the ball rolls toward us, the bib sprints in from screen left
  const g = f - cut;
  const cam: Cam = { position: track3(g, [[0, [-2.5, 0.7, -55.3]], [n - 1 - cut, [-2.1, 0.62, -55.0]]]), target: [1.7, 0.7, -52.3], fov: 54 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -50]} radius={12} frame={f} />
      <Stadium frame={f} excite={1} />
      <Play a={a} rate={114 / (n - 1)} />
    </ShotCanvas>
  );
};

/** shot_02 · b2: on the goal line in slow motion, the slide and the clearance; cut to a frozen replay angle with the red ring. */
const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const CUT_02 = wordAt(2, "یه") - 4;
  if (f < CUT_02) {
    // the boot meets the ball on «نه!»: the slide is the wind-up, the play holds for three frames on the
    // contact, then the ball and the turf fly
    const HIT = wordAt(2, "نه");
    const rate = 0.42;
    const a = A_CLEAR + (hitstop(f, HIT, 3) - HIT) * rate;
    const b = beats(f, HIT, { lead: HIT });
    const hit = ballAt(A_CLEAR);
    const cam: Cam = {
      position: track3(f, [[0, [-0.9, 0.5, -50.9]], [CUT_02, [-0.6, 0.42, -51.3]]]),
      target: [1.9, 0.55, -52.5],
      fov: 46,
    };
    return (
      <ShotCanvas post={{ ...POST, impact: impactAt(f, HIT, { at: hit }) }}>
        <Camera cam={cam} />
        <Look focus={[1, 0, -51]} radius={9} frame={f} />
        <Stadium frame={131 + f} excite={1} />
        <Play a={a} extras={false} rate={f >= HIT && f < HIT + 3 ? 0 : rate} />
        <ImpactBurst frame={f} at={HIT} position={[hit[0] + 0.15, hit[1] + 0.05, hit[2] + 0.1]} size={0.42} frames={11} />
        <Shards frame={f} at={HIT} position={[hit[0] + 0.3, 0.06, hit[2]]} direction={[-0.5, 1, 0.55]} spread={42} count={18} speed={3.6} size={0.07} kind="chunk" colors={["#2F9548", "#27833F", "#5B3A22"]} frames={34} seed={2} />
        <SpeedLines frame={f} direction={8} count={26} opacity={0.5} amount={0.35 + 0.65 * Math.max(b.telegraph, b.energy)} center={[0.05, -0.1]} inner={0.5} />
      </ShotCanvas>
    );
  }
  // freeze on the contact, from the front-right and higher; slow push
  const a = A_CLEAR;
  const g = f - CUT_02;
  const m = n - 1 - CUT_02;
  const s = subAt(a);
  const pulse = 0.85 + 0.15 * Math.sin(g * 0.3) + wobble(g, 0, 0.25, 6);
  const cam: Cam = {
    position: track3(g, [[0, [-0.6, 1.2, -51.05]], [m, [-0.3, 1.0, -51.35]]]),
    target: [1.45, 0.4, -52.45],
    fov: 46,
  };
  const hit = ballAt(A_CLEAR);
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -51]} radius={9} frame={f} />
      <Stadium frame={131 + CUT_02} excite={1} />
      <Play a={a} extras={false} rate={0} />
      <RingMarker x={s.p[0] - 0.2} z={s.p[2] + 0.05} radius={1.25} pulse={track(g, [[0, 0], [8, 1, ease.out]]) * pulse} />
      <ImpactBurst frame={g} at={0} position={[hit[0] + 0.2, hit[1] + 0.05, hit[2]]} size={0.5} frames={12} />
      <SpeedLines frame={g} amount={1 - g / 16} center={[0.0, -0.15]} inner={0.62} />
    </ShotCanvas>
  );
};

/** shot_03 · b3 intro: the referee under the floodlights raises the whistle and blows; cut closer as the title lands. */
const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(3, "جوابشو") - 4;
  const raise = track(f, [[6, 0], [24, 1, ease.out]]);
  const blowAt = cut + 10;
  const blow = f >= blowAt && f < blowAt + 22 ? 1 : 0;
  const arm = track(f, [[blowAt + 4, 0], [blowAt + 16, 1, ease.back]]);
  const wide = f < cut;
  const g = wide ? f : f - cut;
  const cam: Cam = wide
    ? { position: track3(g, [[0, [1.5, 0.45, -24.8]], [cut, [1.0, 0.55, -26.0]]]), target: [0, 1.45, -30], fov: 50 }
    : { position: track3(g, [[0, [0.55, 1.62, -27.6]], [n - 1 - cut, [0.4, 1.62, -28.0]]]), target: [0, 1.45, -30], fov: 42 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[0, 0, -30]} radius={10} frame={f} />
      <Stadium frame={300 + f} excite={1} />
      <Subject>
        <Referee frame={f} whistle={raise} arm={arm} blow={blow} />
      </Subject>
      <SpeedLines frame={f} amount={f < blowAt ? 0 : 1 - (f - blowAt) / 20} center={[0, 0.2]} inner={0.7} />
    </ShotCanvas>
  );
};

/** shot_04 · b4 replay: overhead with dashed paths (ball, then the sub), then a low angle on the clearance. */
const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const CUT_04A = wordAt(4, "یه") - 6;
  const CUT_04B = wordAt(4, "توپ", 1) - 6;
  const a = f < CUT_04A ? f * 0.9 : f < CUT_04B ? 70.2 + ((f - CUT_04A) * 47.8) / (CUT_04B - CUT_04A) : 114 + ((f - CUT_04B) * 16) / (n - CUT_04B);
  const overhead = f < CUT_04B;
  const cam: Cam = overhead
    ? {
        position: track3(f, [[0, [-1.2, 23, -31.5]], [CUT_04A, [0.6, 21, -35.0]], [CUT_04B, [2.6, 14, -42.0]]]),
        target: track3(f, [[0, [-1.6, 0, -43.0]], [CUT_04A, [0.2, 0, -45.6]], [CUT_04B, [2.6, 0, -50.2]]]),
        fov: 50,
      }
    : { position: track3(f - CUT_04B, [[0, [-1.9, 1.05, -50.1]], [n - CUT_04B, [-1.5, 0.95, -50.5]]]), target: [1.5, 0.5, -52.4], fov: 46 };
  const showSub = f >= CUT_04A - 4;
  const s = subAt(a);
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[0, 0, -46]} radius={16} frame={f} rain={!overhead} haze={overhead ? false : undefined} />
      <Stadium frame={300 + f} excite={0.3} />
      <DashedPath points={ballPath(Math.min(a, A_CLEAR))} color="#FFD23F" width={overhead ? 0.38 : 0.12} dash={overhead ? 0.9 : 0.3} gap={overhead ? 0.55 : 0.2} />
      {showSub ? <DashedPath points={subPath(Math.min(a, 122))} color="#FF2E2E" width={overhead ? 0.38 : 0.12} dash={overhead ? 0.9 : 0.3} gap={overhead ? 0.55 : 0.2} /> : null}
      <Play a={a} rate={overhead ? 0.9 : 16 / (n - CUT_04B)} />
      {f >= CUT_04A ? <RingMarker x={s.p[0]} z={s.p[2]} radius={overhead ? 1.6 : 1.2} pulse={track(f, [[CUT_04A, 0], [CUT_04A + 8, 1, ease.out]])} width={overhead ? 0.22 : 0.12} /> : null}
    </ShotCanvas>
  );
};

/** The two captains at the ref's spot, x = 0, z = -40; the ref's eye is at y 1.7. */
const REF: Vec3 = [0, 1.7, -40];
const pointAtGoal: Partial<Pose> = { armR: { root: [-95, -10, -20], mid: 5 } };

/** shot_05 · b5a: the blue captain in your face, pointing at the goal. */
const Shot05: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const dist = track(f, [[0, 2.2], [18, 1.7, ease.out], [n - 1, 1.6]]);
  const point = track(f, [[6, 0], [16, 1, ease.out]]);
  const pose = layerPose(idlePose(f, 30), {
    spine: [10 + 4 * Math.sin(f * 0.5), 0, 0],
    head: [-6, 0, 0],
    armR: { root: [-35 * point, 0, -80 * point], mid: 5 },
    armL: { root: [-30, 0, 30 + 15 * Math.sin(f * 0.4)], mid: 60 },
  });
  const cam: Cam = { position: [REF[0], REF[1], REF[2]], target: [REF[0] + 3, 1.3, REF[2] - track(f, [[0, 0.15], [n - 1, 0.05]])], fov: 50 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -40]} radius={10} frame={f} />
      <Stadium frame={500 + f} excite={0.9} />
      <Subject>
        <Humanoid spec={CAP_BLUE} position={[dist, 0, REF[2] + 0.1]} yaw={-90} pose={pose} expr={mouthAt(5, f)} hands={{ R: { pose: mixHand(HAND_POSES.relaxed, HAND_POSES.point, point) } }} />
      </Subject>
    </ShotCanvas>
  );
};

/** Waving it away: open hands, palms out. */
const WAVE_HANDS = { L: { pose: HAND_POSES.open, twist: -70 }, R: { pose: HAND_POSES.open, twist: 70 } };

/** shot_06 · b5b: the red captain shoulders in waving it away; cut to a two-shot. */
const Shot06: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const CUT_06 = wordAt(6, "نهایتش") - 6;
  const wave = Math.sin(f * 0.55);
  const redPose = layerPose(idlePose(f + 9, 30), {
    spine: [8, 0, 0],
    armL: { root: [-70, 0, 20 + 35 * wave], mid: 15 },
    armR: { root: [-70, 0, -20 - 35 * wave], mid: 15 },
  });
  if (f < CUT_06) {
    const dist = track(f, [[0, 2.3], [14, 1.8, ease.out], [CUT_06, 1.7]]);
    const cam: Cam = { position: [REF[0], REF[1], REF[2]], target: [REF[0] - 3, 1.25, REF[2] + 0.1], fov: 50 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[-1, 0, -40]} radius={10} frame={f} />
        <Stadium frame={600 + f} excite={0.9} />
        <Subject>
          <Humanoid spec={CAP_RED} position={[-dist, 0, REF[2] - 0.1]} yaw={90} pose={redPose} expr={mouthAt(6, f)} hands={WAVE_HANDS} />
        </Subject>
      </ShotCanvas>
    );
  }
  const g = f - CUT_06;
  const cam: Cam = { position: track3(g, [[0, [0, 1.66, -35.0]], [n - CUT_06, [0, 1.62, -35.7]]]), target: [0, 1.25, -41], fov: 50 };
  const bluePose = layerPose(idlePose(f, 28), { spine: [6, -10, 0], armL: { root: [-35, 0, 55 + 10 * Math.sin(f * 0.4)], mid: 30 }, armR: { root: [-35, 0, -55 - 10 * Math.sin(f * 0.4)], mid: 30 }, head: [0, -20, 0] });
  const redTwo = layerPose(idlePose(f + 9, 30), { spine: [8, 0, 0], armL: { root: [-55, 0, 15 + 20 * wave], mid: 40 }, armR: { root: [-55, 0, -15 - 20 * wave], mid: 40 } });
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[0, 0, -41]} radius={10} frame={f} />
      <Stadium frame={600 + f} excite={0.9} />
      <Subject k={0}>
        <Humanoid spec={CAP_RED} position={[-1.05, 0, -40.6]} yaw={25} pose={redTwo} expr={mouthAt(6, f)} hands={WAVE_HANDS} />
      </Subject>
      <Subject k={1}>
        <Humanoid spec={CAP_BLUE} position={[1.1, 0, -40.8]} yaw={-30} pose={bluePose} hands={{ L: { pose: HAND_POSES.open, twist: -60, bend: -25 }, R: { pose: HAND_POSES.open, twist: 60, bend: -25 } }} expr={{ mouth: 0.4 + 0.3 * Math.abs(Math.sin(f * 0.3)), brow: 25 }} />
      </Subject>
    </ShotCanvas>
  );
};

/** shot_07 · b6 VAR: the earpiece in the dark with a waveform pulsing with the VAR's voice; cut to the referee listening. */
const BARS = 29;
const Shot07: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const t = (beatStart(7) + f) / 30;
  const env = speech(t);
  const cut = wordAt(7, "تصمیم") - 8;
  if (f >= cut) {
    const g = f - cut;
    const ear = track(g, [[0, 0.75], [8, 1, ease.out]]);
    const nod = Math.sin(g * 0.18) * 3;
    const camR: Cam = { position: track3(g, [[0, [-0.9, 1.62, -27.7]], [n - 1 - cut, [-0.75, 1.62, -28.1]]]), target: [0, 1.5, -30], fov: 40 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={camR} />
        <Look focus={[0, 0, -30]} radius={10} frame={f} />
        <Stadium frame={1000 + f} excite={0.6} />
        <Subject>
          <Referee frame={f} ear={ear} yaw={-12 + nod} />
        </Subject>
      </ShotCanvas>
    );
  }
  const cam: Cam = { position: [0, 0, track(f, [[0, 3.3], [cut, 2.95]])], target: [0, 0.05, 0], fov: 40 };
  return (
    <ShotCanvas shadows={false}>
      <Camera cam={cam} />
      <Sky top="#05060F" horizon="#121838" ground="#05060F" sunDir={[0, -1, 0]} sunSize={0.001} />
      <ambientLight intensity={1.0} color="#9FB4FF" />
      <directionalLight position={[2, 3, 4]} intensity={2.2} color="#FFFFFF" />
      {/* earpiece: a black curved bud with a coiled wire, upper area */}
      <group position={[0, 0.5, 0]} rotation={[0.15, -0.35, Math.sin(f * 0.05) * 0.05]}>
        {/* over-ear hook */}
        <Toon geometry={geo.torus(0.2, 0.03, Math.PI * 1.25)} color="#3A3E55" position={[0, 0.12, -0.02]} rotation={[0, 0, Math.PI * 0.15]} outline={0.01} />
        {/* the bud */}
        <Toon geometry={geo.sphere(0.1, 24)} color="#2A2D40" position={[-0.13, -0.08, 0.04]} scale={[1, 1, 0.75]} outline={0.012} />
        <Flat geometry={geo.sphere(0.03, 12)} color={env > 0.2 ? "#3BFF9A" : "#1B6B45"} position={[-0.13, -0.05, 0.12]} />
        {/* coiled cable down from the bud */}
        {Array.from({ length: 9 }, (_, i) => (
          <Toon key={i} geometry={geo.torus(0.04, 0.011)} color="#3A3E55" position={[-0.12 + i * 0.008, -0.24 - i * 0.05, 0.02]} rotation={[Math.PI / 2, 0, 0]} outline={0} />
        ))}
      </group>
      {/* waveform */}
      {Array.from({ length: BARS }, (_, i) => {
        const c = (i - (BARS - 1) / 2) / ((BARS - 1) / 2);
        const shape = 1 - c * c * 0.75;
        const jitter = 0.45 + 0.55 * Math.abs(Math.sin(f * 0.9 + i * 1.7) * Math.cos(f * 0.37 + i * 0.6));
        const h = 0.03 + 0.42 * env * shape * jitter;
        return <Flat key={i} geometry={geo.rbox(0.032, 1, 0.01, 0.005)} color={env > 0.15 ? "#3BE7FF" : "#2A6C88"} position={[c * 0.52, -0.25, 0]} scale={[1, h, 1]} />;
      })}
      <Flat geometry={geo.plane(1.2, 0.006)} color="#2A6C88" position={[0, -0.25, -0.01]} />
    </ShotCanvas>
  );
};

/** shot_08 · b7 vote card background: dark night with soft club-colour glows drifting slowly (text is overlaid). */
const GLOWS = [
  { c: "#D62828", x: -0.9, y: 1.6, r: 0.9, sp: 0.011, ph: 0 },
  { c: "#1E5BD8", x: 0.9, y: 1.2, r: 1.0, sp: 0.009, ph: 2 },
  { c: "#FFD23F", x: 0.1, y: -0.2, r: 0.7, sp: 0.013, ph: 4 },
  { c: "#D62828", x: 0.7, y: -1.6, r: 0.8, sp: 0.008, ph: 1 },
  { c: "#1E5BD8", x: -0.8, y: -1.1, r: 0.85, sp: 0.01, ph: 3 },
];
const Shot08: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <ShotCanvas shadows={false}>
      <CameraRig position={[0, 0, 5]} target={[0, 0, 0]} fov={45} />
      <Sky top="#0B0D1C" horizon="#11142A" ground="#0B0D1C" sunDir={[0, -1, 0]} sunSize={0.001} />
      {GLOWS.map((g, i) => (
        <Flat
          key={i}
          geometry={geo.sphere(1, 32)}
          color={g.c}
          opacity={0.13 + 0.04 * Math.sin(f * 0.05 + g.ph)}
          position={[g.x + 0.35 * Math.sin(f * g.sp + g.ph), g.y + 0.25 * Math.cos(f * g.sp * 1.3 + g.ph), -1 - i * 0.1]}
          scale={g.r * (1 + 0.08 * Math.sin(f * 0.04 + g.ph))}
        />
      ))}
    </ShotCanvas>
  );
};

registerRoot(() => (
  <ShotCompositions
    timing={timing}
    shots={{ shot_01: Shot01, shot_02: Shot02, shot_03: Shot03, shot_04: Shot04, shot_05: Shot05, shot_06: Shot06, shot_07: Shot07, shot_08: Shot08 }}
  />
));
