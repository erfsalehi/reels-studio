/*
 * The derby channel (داور تویی): its persistent cast in the comic look, how they act, the referee
 * ("you"), the match ball with its smear, the vote-card backdrop, and the clock that ties mouths and
 * cuts to the spoken words. An episode's scene file holds only its own play (where everyone is at each
 * frame) and its cameras; everything a second episode would need again is here.
 */
import React from "react";
import type { Timing } from "../schema/timing";
import { MotionTrail, Stretch } from "./fx";
import { HAND_POSES, mixHand } from "./Hand";
import { Humanoid, type Expression, type HumanoidSpec } from "./Humanoid";
import { idlePose, layerPose, mixPose, REST, runPose, type LimbPose, type Pose, type Vec3 } from "./motion";
import { Sky } from "./Stage";
import { Ball, BlobShadow, Whistle } from "./stadium";
import { Flat, geo, Toon } from "./toon";

const D = Math.PI / 180;

/** The channel's look: pass to setToonLook at the top of an episode's scene file. */
export const DERBY_LOOK = { shading: "comic", outline: 1, ink: "#0E0B10" } as const;
export const DERBY_RED = "#D62828";
export const DERBY_BLUE = "#1E5BD8";
const WHITE = "#F4F4EE";

/** An outfield player in a club shirt; `over` changes what makes him someone in particular. */
export const derbyPlayer = (shirt: string, over: Partial<HumanoidSpec> = {}): HumanoidSpec => ({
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

/** The people of the derby. Fictional players: team colours are the only club identity. */
export const DERBY_CAST = {
  striker: derbyPlayer(DERBY_BLUE, { skin: "#B47A55" }),
  redPlayer: derbyPlayer(DERBY_RED),
  bluePlayer: derbyPlayer(DERBY_BLUE, { skin: "#D9A27E", hair: "#3A2418" }),
  keeper: derbyPlayer("#B5E61D", { pants: "#1B1B22", socks: "#1B1B22", gloves: "#F4F4EE", shortSleeves: false, skin: "#D9A27E", scale: 1.04 }),
  /** The red club's substitute: dark training top under a red-orange bib. */
  sub: { ...derbyPlayer("#2A2D3A"), vest: "#FF4A2E", pants: "#1B1B22", socks: DERBY_RED, shortSleeves: false, hair: "#2B1A10" } as HumanoidSpec,
  capRed: derbyPlayer(DERBY_RED, { beard: "#1E1612", armband: "#FFD23F", scale: 1.03, build: 1.1 }),
  capBlue: derbyPlayer(DERBY_BLUE, { hairStyle: "slick", armband: "#FFD23F", skin: "#D9A27E", hair: "#2B1A10", scale: 1.04 }),
  referee: { skin: "#C98E68", hair: "#241812", hairStyle: "short", shirt: "#16161D", pants: "#16161D", socks: "#16161D", shoes: "#1B1B22", shortSleeves: true, scale: 1.0, build: 1.0, proportions: "hero", trim: "#FFD23F" } as HumanoidSpec,
} satisfies Record<string, HumanoidSpec>;

// ---------------------------------------------------------------- where a player is, as an episode's play gives it
/** Someone running: `run` is the frame of his run cycle. */
export type RunnerState = { p: Vec3; yaw: number; run: number };
/** The substitute: `slide` 0..1 takes him from the sprint into the sliding tackle. */
export type SubState = RunnerState & { slide: number };
/** The keeper: `jump` 0..1 reaches up, `fall` 0..1 lays him on his back. */
export type KeeperState = { p: Vec3; yaw: number; jump: number; fall: number };

const limb = (x: LimbPose, y: LimbPose, t: number): LimbPose => ({ root: [x.root[0] + (y.root[0] - x.root[0]) * t, x.root[1] + (y.root[1] - x.root[1]) * t, x.root[2] + (y.root[2] - x.root[2]) * t], mid: x.mid + (y.mid - x.mid) * t });
const KICK_FOLLOW: Partial<Pose> = { legR: { root: [-75, 0, 0], mid: 8 }, legL: { root: [10, 0, 0], mid: 18 }, armL: { root: [-10, 0, 55], mid: 10 }, armR: { root: [25, 0, -45], mid: 15 }, spine: [-12, 0, 0] };
const ARMS_UP = { armL: { root: [-160, 0, 25], mid: 10 }, armR: { root: [-160, 0, -25], mid: 10 } } satisfies Partial<Pose>;
const HANDS_ON_HEAD = { armL: { root: [-150, 0, 55], mid: 120 }, armR: { root: [-150, 0, -55], mid: 120 } } satisfies Partial<Pose>;

/**
 * A player on the run who can react: `kick` holds the follow-through of a shot, `cheer` 0..1 throws both
 * fists up, `dismay` 0..1 puts both hands on his head (and wins over the cheer).
 */
export const Striker: React.FC<{ s: RunnerState; spec?: HumanoidSpec; kick?: boolean; cheer?: number; dismay?: number }> = ({ s, spec = DERBY_CAST.striker, kick = false, cheer = 0, dismay = 0 }) => {
  let pose: Pose = kick ? layerPose(REST, KICK_FOLLOW) : runPose(s.run, 9, 1.15);
  const up = cheer * (1 - dismay);
  if (up > 0) pose = { ...pose, armL: limb(pose.armL, ARMS_UP.armL, up), armR: limb(pose.armR, ARMS_UP.armR, up) };
  if (dismay > 0) pose = { ...pose, armL: limb(pose.armL, HANDS_ON_HEAD.armL, dismay), armR: limb(pose.armR, HANDS_ON_HEAD.armR, dismay) };
  const fist = mixHand(HAND_POSES.relaxed, HAND_POSES.fist, up);
  return <Humanoid spec={spec} position={s.p} yaw={s.yaw} pose={pose} expr={{ mouth: up * 0.8 + dismay * 0.5, brow: dismay * 15 }} hands={{ L: { pose: fist }, R: { pose: fist } }} />;
};

/** A player who only runs (the ones chasing the play). */
export const Runner: React.FC<{ s: RunnerState; spec: HumanoidSpec; seed?: number }> = ({ s, spec, seed = 0 }) => <Humanoid spec={spec} position={s.p} yaw={s.yaw} pose={runPose(s.run + seed, 8, 1.3)} />;

/** The keeper: crouched, reaching up as he jumps, then down on his back. */
export const Keeper: React.FC<{ k: KeeperState; spec?: HumanoidSpec }> = ({ k, spec = DERBY_CAST.keeper }) => {
  const crouch: Partial<Pose> = { hipsY: -0.12, legL: { root: [-25, 0, 8], mid: 45 }, legR: { root: [-25, 0, -8], mid: 45 }, armL: { root: [-30, 0, 40], mid: 20 }, armR: { root: [-30, 0, -40], mid: 20 }, spine: [12, 0, 0] };
  const reach: Partial<Pose> = { armL: { root: [-170, 0, 15], mid: 0 }, armR: { root: [-170, 0, -15], mid: 0 }, legL: { root: [10, 0, 6], mid: 30 }, legR: { root: [-20, 0, -6], mid: 50 }, spine: [-10, 0, 0], head: [-25, 0, 0] };
  const pose = mixPose(layerPose(REST, crouch), layerPose(REST, reach), k.jump);
  // falls onto his back: pivot at the hips
  return (
    <group position={[k.p[0], k.p[1] - 0.62 * k.fall, k.p[2]]} rotation={[0, k.yaw * D, 0]}>
      <group position={[0, 0.8, 0]} rotation={[-82 * k.fall * D, 0, 0]}>
        <group position={[0, -0.8, 0]}>
          <Humanoid spec={spec} pose={pose} expr={{ mouth: 0.5 * k.jump, brow: 10 }} />
        </group>
      </group>
    </group>
  );
};

/** The substitute: sprinting, then into a slide with the leading leg along the grass. */
export const Substitute: React.FC<{ s: SubState; spec?: HumanoidSpec }> = ({ s, spec = DERBY_CAST.sub }) => {
  const slidePose: Pose = {
    ...REST,
    hipsY: 0,
    spine: [-8, 0, 0],
    head: [18, 0, 0],
    legL: { root: [-38, 0, 4], mid: 0 }, // leading leg along the grass, boot toward the ball
    legR: { root: [5, 0, -6], mid: 85 },
    armL: { root: [-40, 0, 70], mid: 20 },
    armR: { root: [-20, 0, -80], mid: 25 },
  };
  const pose = mixPose(runPose(s.run, 9, 1.3), slidePose, s.slide);
  return (
    <group position={[s.p[0], -0.5 * s.slide, s.p[2]]} rotation={[0, s.yaw * D, 0]}>
      <group position={[0, 0.8, 0]} rotation={[-62 * s.slide * D, 0, 0]}>
        <group position={[0, -0.8, 0]}>
          <Humanoid spec={spec} pose={pose} expr={{ mouth: 0.3 + 0.5 * s.slide, brow: 20 }} />
        </group>
      </group>
    </group>
  );
};

/**
 * The match ball at action time `a`, from the episode's own `at(a)`: it stretches along its flight and
 * drags a smear, both scaled by `rate` (action frames per picture frame, so slow motion smears less).
 */
export const MatchBall: React.FC<{ at: (a: number) => Vec3; a: number; rate?: number; spin?: Vec3 }> = ({ at, a, rate = 1, spin }) => {
  const b = at(a);
  const before = at(a - rate / 2);
  const after = at(a + rate / 2);
  return (
    <>
      <MotionTrail points={[0, 1, 2, 3, 4].map((i) => at(a - i * rate))} radius={0.15} opacity={0.4} />
      <group position={b}>
        <Stretch velocity={[after[0] - before[0], after[1] - before[1], after[2] - before[2]]} gain={0.9} max={1.6}>
          <Ball position={[0, 0, 0]} spin={spin} />
        </Stretch>
      </group>
      <BlobShadow x={b[0]} z={b[2]} height={b[1]} />
    </>
  );
};

// ---------------------------------------------------------------- the referee ("you")
/** Hero: the whistle sits between the lips (head frame) and the hand pinches just under it. */
const WHISTLE_IN_MOUTH: Vec3 = [0, 0.069, 0.215];
const whistleUp = (t: number): Partial<Pose> => ({ armR: { root: [-62 * t, 52 * t, -10 * t], mid: 96 * t } });
/** Left arm straight up (the stop / attention signal, or a card held high). */
const armUp = (t: number): Partial<Pose> => ({ armL: { root: [-168 * t, 0, 8 + 4 * t], mid: 6 } });
/** Right hand cupped to the ear (listening to the VAR). */
const handToEar = (t: number): Partial<Pose> => ({ armR: { root: [-93 * t, 15 * t, -57 * t], mid: 126 * t }, head: [0, 0, -6 * t] });

/**
 * The referee with his signals, each 0..1: `whistle` to the lips (`blow` while it sounds), `arm` straight
 * up, `ear` listening to the VAR. `card` puts a card of that colour in the raised hand.
 */
export const Referee: React.FC<{ frame: number; whistle?: number; arm?: number; ear?: number; blow?: number; card?: string; yaw?: number; position?: Vec3; spec?: HumanoidSpec }> = ({
  frame,
  whistle = 0,
  arm = 0,
  ear = 0,
  blow = 0,
  card,
  yaw = 0,
  position = [0, 0, -30],
  spec = DERBY_CAST.referee,
}) => {
  let pose = idlePose(frame, 46);
  if (whistle) pose = layerPose(pose, whistleUp(whistle));
  if (arm) pose = layerPose(pose, armUp(arm));
  if (ear) pose = layerPose(pose, handToEar(ear));
  return (
    <Humanoid
      spec={spec}
      position={position}
      yaw={yaw}
      pose={pose}
      expr={{ mouth: blow ? 0.25 : 0, brow: 12 + 10 * blow }}
      hands={{
        // raised hand flat with the palm to the pitch (closed on a card); whistle pinched; cupped at the ear
        L: { pose: mixHand(HAND_POSES.relaxed, card ? HAND_POSES.hold : HAND_POSES.flat, arm), twist: -90 * arm },
        R: { pose: ear > whistle ? mixHand(HAND_POSES.relaxed, HAND_POSES.cup, ear) : mixHand(HAND_POSES.relaxed, HAND_POSES.pinch, whistle) },
      }}
      slots={{
        head: whistle > 0.05 ? <Whistle position={WHISTLE_IN_MOUTH} rotation={[0, 90, 0]} size={0.75} lanyard={false} /> : undefined,
        handL: card && arm > 0.5 ? <Toon geometry={geo.rbox(0.125, 0.18, 0.008, 0.003)} color={card} position={[0, -0.17, 0]} outline={0.01} /> : undefined,
      }}
    />
  );
};

// ---------------------------------------------------------------- the spoken words drive mouths and cuts
type SpokenWord = { text: string; start: number; end: number };
/**
 * The episode's clock, from its timing.json and audio/captions.json. Shots are numbered from 1.
 * `speech(t)`: 0..1 loudness stand-in at global second t. `mouthAt(shot, f)`: a talking face for that
 * frame. `wordAt(shot, text, nth)`: the shot-local frame where a word starts, for cutting on the word.
 */
export function matchClock(timing: Timing, words: readonly SpokenWord[]) {
  const beatStart = (shot: number) => timing.beats[shot - 1].start_frame;
  const speech = (t: number): number => {
    let v = 0;
    for (const w of words) {
      if (t < w.start - 0.05 || t > w.end + 0.08) continue;
      v = Math.max(v, Math.min(1, (t - w.start + 0.05) / 0.06, (w.end + 0.08 - t) / 0.08));
    }
    return v;
  };
  const mouthAt = (shot: number, f: number, brow = 22): Expression => {
    const t = (beatStart(shot) + f) / 30;
    return { mouth: speech(t) * (0.55 + 0.45 * Math.abs(Math.sin(t * 23))), brow };
  };
  const wordAt = (shot: number, text: string, nth = 0): number => {
    const b = timing.beats[shot - 1];
    const s0 = b.start_frame / 30;
    const s1 = (b.start_frame + b.frames) / 30;
    const hits = words.filter((w) => w.start >= s0 - 0.001 && w.start < s1 && w.text.replace(/[^\p{L}\p{N}]/gu, "") === text);
    if (!hits[nth]) throw new Error(`word "${text}" #${nth} not in beat ${b.id}`);
    return Math.round(hits[nth].start * 30) - b.start_frame;
  };
  return { beatStart, speech, mouthAt, wordAt };
}

// ---------------------------------------------------------------- the vote card's backdrop
const GLOWS = [
  { c: DERBY_RED, x: -0.9, y: 1.6, r: 0.9, sp: 0.011, ph: 0 },
  { c: DERBY_BLUE, x: 0.9, y: 1.2, r: 1.0, sp: 0.009, ph: 2 },
  { c: "#FFD23F", x: 0.1, y: -0.2, r: 0.7, sp: 0.013, ph: 4 },
  { c: DERBY_RED, x: 0.7, y: -1.6, r: 0.8, sp: 0.008, ph: 1 },
  { c: DERBY_BLUE, x: -0.8, y: -1.1, r: 0.85, sp: 0.01, ph: 3 },
];
/** Dark night with soft club-colour glows drifting slowly, behind the `choices` overlay. Film it from [0, 0, 5] looking at the origin, fov 45. */
export const VoteBackdrop: React.FC<{ frame: number }> = ({ frame: f }) => (
  <>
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
  </>
);
