// داور تویی · قسمت ۲ in three.js: the play (action.ts), cameras and the seven shots. The cast, their
// acting, the referee and the word clock are the channel kit, src/three/derby. Render: `reel three davar-toei-02`.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CameraRig,
  DashedPath,
  DERBY_CAST,
  DERBY_LOOK,
  ease,
  HAND_POSES,
  Humanoid,
  idlePose,
  ImpactBurst,
  Keeper,
  layerPose,
  MatchBall,
  matchClock,
  mixHand,
  NIGHT_POST,
  NightMatchLook,
  Referee,
  RingMarker,
  Runner,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  SpeedLines,
  Stadium,
  Striker,
  Subject,
  Substitute,
  track,
  track3,
  VoteBackdrop,
  wobble,
  type Vec3,
} from "../../../src/three";
import type { Timing } from "../../../src/schema/timing";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import { A_IN, A_TOUCH, ballAt, ballPath, ballSpin, before, chasers, GZ, keeperAt, strikerAt, subAt, subPath } from "./action";

const timing = timingJson as Timing;
setToonLook(DERBY_LOOK);
const POST = NIGHT_POST;
const Look = NightMatchLook;
const clock = matchClock(timing, captionsJson as { text: string; start: number; end: number }[]);

type Cam = { position: Vec3; target: Vec3; fov: number; roll?: number };
const Camera: React.FC<{ cam: Cam }> = ({ cam }) => <CameraRig position={cam.position} target={cam.target} fov={cam.fov} roll={cam.roll} />;

/** The whole play at action time `a`; `rate` is action frames per picture frame (slow motion < 1). */
const Play: React.FC<{ a: number; rate?: number; extras?: boolean }> = ({ a, rate = 1, extras = true }) => (
  <>
    <MatchBall at={ballAt} a={a} rate={rate} spin={ballSpin(a)} />
    <Subject k={0}>
      <Striker s={strikerAt(a)} kick={a < 12} cheer={track(a, [[A_TOUCH + 8, 0], [A_TOUCH + 20, 1]])} />
    </Subject>
    <Subject k={1}>
      <Keeper k={keeperAt(a)} />
    </Subject>
    <Subject k={2}>
      <Substitute s={subAt(a)} />
    </Subject>
    {extras ? chasers.map((c, i) => <Runner key={i} s={c.at(a)} spec={c.kit === "red" ? DERBY_CAST.redPlayer : DERBY_CAST.bluePlayer} seed={c.seed} />) : null}
  </>
);

/** shot_01 · b1 recap: episode 1's clearance frozen on the line with the ring on the substitute; cut to the referee, red card up. */
const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = clock.wordAt(1, "پنالتی") - 4;
  if (f < cut) {
    const a = before.A_CLEAR;
    const s = before.subAt(a);
    const cam: Cam = { position: track3(f, [[0, [-1.4, 1.6, -50.3]], [cut, [-0.6, 1.15, -51.1]]]), target: [1.45, 0.4, -52.45], fov: 46 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[1, 0, -51]} radius={9} frame={f} />
        <Stadium frame={f} excite={0.6} />
        <MatchBall at={before.ballAt} a={a} rate={0} spin={before.ballSpin(a)} />
        <Keeper k={before.keeperAt(a)} />
        <Subject>
          <Substitute s={s} />
        </Subject>
        <RingMarker x={s.p[0] - 0.2} z={s.p[2] + 0.05} radius={1.25} pulse={track(f, [[0, 0], [8, 1, ease.out]]) * (0.85 + 0.15 * Math.sin(f * 0.3) + wobble(f, 0, 0.25, 6))} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const up = track(g, [[0, 0.35], [9, 1, ease.back]]);
  const cam: Cam = { position: track3(g, [[0, [0.9, 1.4, -26.0]], [n - 1 - cut, [0.75, 1.45, -26.3]]]), target: [0, 1.58, -30], fov: 42 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[0, 0, -30]} radius={10} frame={f} />
      <Stadium frame={300 + f} excite={1} />
      <Subject>
        <Referee frame={f} arm={up} card="#E0202A" />
      </Subject>
      <SpeedLines frame={g} amount={1 - g / 18} center={[0.1, 0.45]} inner={0.5} />
    </ShotCanvas>
  );
};

/** shot_02 · b2 hook: referee POV running in behind the play again; cut low behind the net as the same bib sprints in. */
const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = clock.wordAt(2, "همون") - 4;
  const rate = 110 / (n - 1);
  const a = 4 + f * rate; // the boot is about to arrive as b3 starts
  if (f < cut) {
    const bob = Math.sin((f / 8) * Math.PI) * 0.05;
    const cam: Cam = {
      position: [track(f, [[0, -4.4], [cut, -3.7]]), 1.68 + bob, track(f, [[0, -31.4], [cut, -34.6]])],
      target: [track(f, [[0, -3.4], [cut, -1.8]]), 1.15 + bob * 0.5, GZ],
      fov: track(f, [[0, 54], [cut, 48]]),
      roll: Math.sin((f / 16) * Math.PI) * 1.2,
    };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[0, 0, -46]} radius={16} frame={f} />
        <Stadium frame={f} excite={track(f, [[0, 0.5], [cut, 0.8]])} />
        <Play a={a} rate={rate} />
        <SpeedLines frame={f} inner={0.8} opacity={0.4} count={36} />
      </ShotCanvas>
    );
  }
  // ahead of the substitute as he sprints in from the touchline, tracking back with him
  const sub = subAt(a);
  const cam: Cam = { position: [sub.p[0] - 3.1, 0.95, sub.p[2] + 2.5], target: [sub.p[0] - 0.2, 1.08, sub.p[2]], fov: 42 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[sub.p[0], 0, sub.p[2]]} radius={10} frame={f} />
      <Stadium frame={f} excite={1} />
      <Play a={a} rate={rate} />
      <SpeedLines frame={f} direction={12} count={30} opacity={0.6} center={[0, 0.1]} inner={0.45} />
    </ShotCanvas>
  );
};

/** shot_03 · b3 the touch: slow motion in front of the slide as his toe brushes the ball and it rolls on; cut behind the net as it goes in. */
const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = clock.wordAt(3, "رفت") - 4;
  const touch = clock.wordAt(3, "نوک") + 4; // the toe arrives on «نوک پاش»
  if (f < cut) {
    const rate = 0.2;
    const a = A_TOUCH + (f - touch) * rate;
    const hit = ballAt(A_TOUCH);
    const cam: Cam = { position: track3(f, [[0, [-0.75, 0.8, -50.5]], [cut, [-0.45, 0.7, -50.95]]]), target: [1.75, 0.5, -52.55], fov: 46 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[1, 0, -51]} radius={9} frame={f} />
        <Stadium frame={131 + f} excite={1} />
        <Play a={a} rate={rate} extras={false} />
        <ImpactBurst frame={f} at={touch} position={[hit[0] + 0.25, hit[1], hit[2] - 0.05]} size={0.28} frames={10} />
        <SpeedLines frame={f} direction={8} count={26} opacity={0.5} center={[0.05, -0.1]} inner={0.5} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const a = A_TOUCH + (cut - touch) * 0.2 + g * ((A_IN + 4 - A_TOUCH - (cut - touch) * 0.2) / (n - 1 - cut));
  const cam: Cam = { position: track3(g, [[0, [1.0, 0.6, -55.6]], [n - 1 - cut, [1.15, 0.55, -55.3]]]), target: [1.5, 0.55, -52.6], fov: 50 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -51]} radius={10} frame={f} />
      <Stadium frame={131 + f} excite={1} />
      <Play a={a} rate={0.8} extras={false} />
      <SpeedLines frame={g} amount={g < 4 ? 0 : 1 - (g - 4) / 16} center={[0.1, -0.2]} inner={0.6} />
    </ShotCanvas>
  );
};

/** The two captains come to the ref's spot, x = 0, z = -40; the ref's eye is at y 1.7. */
const REF: Vec3 = [0, 1.7, -40];

/** shot_04 · b4a: the red captain in your face, jabbing a finger at the goal; cut to the substitute on the line, hands out, innocent. */
const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = clock.wordAt(4, "خطاست") + 12;
  if (f < cut) {
    const dist = track(f, [[0, 2.3], [14, 1.8, ease.out], [cut, 1.7]]);
    const jab = 0.5 + 0.5 * Math.sin(f * 0.55);
    const pose = layerPose(idlePose(f + 9, 30), {
      spine: [9, 0, 0],
      armR: { root: [-80 - 8 * jab, 0, -60], mid: 12 + 20 * (1 - jab) },
      armL: { root: [-30, 0, 30], mid: 55 },
    });
    const cam: Cam = { position: REF, target: [REF[0] - 3, 1.25, REF[2] + 0.1], fov: 50 };
    return (
      <ShotCanvas post={POST}>
        <Camera cam={cam} />
        <Look focus={[-1, 0, -40]} radius={10} frame={f} />
        <Stadium frame={600 + f} excite={0.9} />
        <Subject>
          <Humanoid spec={DERBY_CAST.capRed} position={[-dist, 0, REF[2] - 0.1]} yaw={90} pose={pose} expr={clock.mouthAt(4, f)} hands={{ R: { pose: HAND_POSES.point } }} />
        </Subject>
      </ShotCanvas>
    );
  }
  // the man himself, standing by the post: palms up, who, me?
  const g = f - cut;
  const shrug = track(g, [[0, 0.4], [8, 1, ease.back]]);
  const pose = layerPose(idlePose(f, 40), {
    spine: [-4, 0, 0],
    head: [-4, 0, 8 * Math.sin(g * 0.15)],
    armL: { root: [-28 * shrug, 0, 48 * shrug], mid: 100 * shrug },
    armR: { root: [-28 * shrug, 0, -48 * shrug], mid: 100 * shrug },
  });
  const open = mixHand(HAND_POSES.relaxed, HAND_POSES.open, shrug);
  const cam: Cam = { position: track3(g, [[0, [-0.7, 1.3, -48.3]], [n - 1 - cut, [-0.5, 1.3, -48.6]]]), target: [1.6, 1.22, -51.8], fov: 40 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -51]} radius={10} frame={f} />
      <Stadium frame={600 + f} excite={0.9} />
      <MatchBall at={ballAt} a={A_IN + 10} rate={0} spin={ballSpin(A_IN)} />
      <Subject>
        <Humanoid spec={DERBY_CAST.sub} position={[1.6, 0, -51.8]} yaw={-33} pose={pose} expr={{ mouth: 0.15, brow: -14 }} hands={{ L: { pose: open, twist: -80 * shrug }, R: { pose: open, twist: 80 * shrug } }} />
      </Subject>
    </ShotCanvas>
  );
};

/** shot_05 · b4b: the blue captain shoulders in from the other side, both arms out: it's in, that's it. */
const Shot05: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const dist = track(f, [[0, 2.3], [12, 1.8, ease.out], [n - 1, 1.7]]);
  const out = track(f, [[2, 0], [12, 1, ease.back]]);
  const pose = layerPose(idlePose(f, 30), {
    spine: [10 + 3 * Math.sin(f * 0.5), 0, 0],
    head: [-6, 0, 0],
    armL: { root: [-40 * out, 0, 62 * out], mid: 22 },
    armR: { root: [-40 * out, 0, -62 * out], mid: 22 },
  });
  const cam: Cam = { position: REF, target: [REF[0] + 3, 1.3, REF[2] - 0.1], fov: 50 };
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[1, 0, -40]} radius={10} frame={f} />
      <Stadium frame={700 + f} excite={0.9} />
      <Subject>
        <Humanoid
          spec={DERBY_CAST.capBlue}
          position={[dist, 0, REF[2] + 0.1]}
          yaw={-90}
          pose={pose}
          expr={clock.mouthAt(5, f)}
          hands={{ L: { pose: HAND_POSES.open, twist: -60, bend: -20 }, R: { pose: HAND_POSES.open, twist: 60, bend: -20 } }}
        />
      </Subject>
    </ShotCanvas>
  );
};

/** shot_06 · b5 replay: from above with the dashed paths, the ring on the touch; cut to a low angle on the line as the ball crosses it. */
const Shot06: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = clock.wordAt(6, "ولی") - 4;
  const overhead = f < cut;
  const rate = overhead ? (A_TOUCH + 1) / cut : (A_IN - A_TOUCH + 6) / (n - 1 - cut);
  const a = overhead ? f * rate : A_TOUCH - 3 + (f - cut) * rate;
  const cam: Cam = overhead
    ? {
        position: track3(f, [[0, [-1.2, 23, -31.5]], [cut * 0.5, [0.6, 21, -35.0]], [cut, [2.4, 14, -42.4]]]),
        target: track3(f, [[0, [-1.6, 0, -43.0]], [cut * 0.5, [0.2, 0, -45.6]], [cut, [2.4, 0, -50.4]]]),
        fov: 50,
      }
    : { position: track3(f - cut, [[0, [-1.9, 1.0, -50.2]], [n - 1 - cut, [-1.4, 0.85, -50.7]]]), target: [1.5, 0.45, -52.6], fov: 46 };
  const s = subAt(Math.min(a, A_TOUCH));
  const showSub = f >= clock.wordAt(6, "ذخیره") - 4;
  return (
    <ShotCanvas post={POST}>
      <Camera cam={cam} />
      <Look focus={[0, 0, -46]} radius={16} frame={f} rain={!overhead} haze={overhead ? false : undefined} />
      <Stadium frame={300 + f} excite={0.3} />
      <DashedPath points={ballPath(a)} color="#FFD23F" width={overhead ? 0.38 : 0.12} dash={overhead ? 0.9 : 0.3} gap={overhead ? 0.55 : 0.2} />
      {showSub ? <DashedPath points={subPath(Math.min(a, 122))} color="#FF2E2E" width={overhead ? 0.38 : 0.12} dash={overhead ? 0.9 : 0.3} gap={overhead ? 0.55 : 0.2} /> : null}
      <Play a={a} rate={rate} />
      {showSub ? <RingMarker x={s.p[0]} z={s.p[2]} radius={overhead ? 1.6 : 1.2} pulse={track(f, [[clock.wordAt(6, "ذخیره") - 4, 0], [clock.wordAt(6, "ذخیره") + 4, 1, ease.out]])} width={overhead ? 0.22 : 0.12} /> : null}
    </ShotCanvas>
  );
};

/** shot_07 · b6: the vote card's backdrop (the question and options are the `choices` overlay in edit.json). */
const Shot07: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <ShotCanvas shadows={false}>
      <CameraRig position={[0, 0, 5]} target={[0, 0, 0]} fov={45} />
      <VoteBackdrop frame={f} />
    </ShotCanvas>
  );
};

registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Shot01, shot_02: Shot02, shot_03: Shot03, shot_04: Shot04, shot_05: Shot05, shot_06: Shot06, shot_07: Shot07 }} />);
