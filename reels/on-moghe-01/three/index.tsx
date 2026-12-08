// اون موقع چند بود؟ · قسمت ۱ · پراید in three.js: seven shots. The car is src/three/sedan.tsx, the series' set is
// src/three/priceShow.tsx, prices and word numbers are ../episode.json. Style guide: channels/on-moghe/STYLE.md.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CameraRig,
  clamp01,
  ease,
  Flat,
  geo,
  Glow,
  HAND_POSES,
  Humanoid,
  idlePose,
  layerPose,
  lerp,
  mixHand,
  progress,
  Sedan,
  SedanRibbon,
  SedanSheet,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  Toon,
  track,
  wobble,
  type Vec3,
} from "../../../src/three";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import type { Timing } from "../../../src/schema/timing";
import episode from "../episode.json";
import {
  Alborz, ANSWER_RAYS, barX, BUYER, Column, Confetti, COUNT_RAYS, drop, Dust, Garage, Light, LOOK, mixMood, MORNING, NIGHT, onHead,
  Platform, plus, POST, POST_FLAT, Rays, RewindStreaks, shake, Sparkle, STAGE, StageLight, Street, TALLEST_BAR, TODAY, toward, wordClock,
} from "../../../src/three/priceShow";

const timing = timingJson as Timing;
const wordAt = wordClock(timing, captionsJson);
setToonLook(LOOK);
const NEW_WHITE = "#FBFAF4";
const OLD_WHITE = "#E4DDCB";

// ---------------------------------------------------------------- shot_01 · hook: the billion-toman used car
const LAND = 7;
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("hook", episode.hook.cut) - 4; // «قیمتش؟»
  const billion = wordAt("hook", episode.hook.priceWord);
  if (f < cut) {
    const d = drop(f, LAND, 2.4);
    const hop = f > LAND && f < LAND + 13 ? 0.42 * Math.sin(((f - LAND) / 13) * Math.PI) : 0;
    const scare = track(f, [[LAND, 0], [LAND + 4, 1], [LAND + 26, 1], [LAND + 38, 0.35]]);
    const pose = toward(idlePose(f), { armL: { root: [-60, 0, 60], mid: 85 }, armR: { root: [-60, 0, -60], mid: 85 }, spine: [-10, 0, 0] }, scare);
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={plus([lerp(-0.5, 0.3, f / cut), 1.25, track(f, [[0, 13.6], [LAND, 13.2], [cut, 12.2]])], shake(f, LAND, 0.16))} target={plus([0, 0.8, 0], shake(f, LAND, 0.1))} fov={38} />
        <Light mood={TODAY} />
        <Street mood={TODAY} />
        <Humanoid spec={BUYER} position={[track(f, [[LAND, -1.3], [LAND + 13, -1.5]]), hop, 1.1]} yaw={20} pose={pose} expr={{ mouth: scare * 0.9, brow: -18 * scare }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
        <Sedan color={OLD_WHITE} wear position={[0, d.y, 0]} yaw={36} squash={d.squash} bounce={d.bounce} roll={wobble(f, LAND, 3, 9, 0.22)} />
        <Dust f={f} at={LAND} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const shock = progress(f, billion - 2, billion + 5, (t) => ease.back(t));
  const look = track(g, [[0, 1], [14, 1], [24, 0]]);
  const pose = toward(layerPose(idlePose(f), { head: [4 * look, 48 * look, 0], armR: { root: [-6, 0, -22], mid: 60 } }), { ...onHead, spine: [-7, 0, 0], head: [-6, 0, 0] }, shock);
  const hand = mixHand(HAND_POSES.relaxed, HAND_POSES.open, clamp01(shock));
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={plus([0.3, 1.45, lerp(9.2, 8.0, g / (n - cut))], shake(f, billion, 0.05))} target={[-0.05, 0.95, 0]} fov={36} />
      <Light mood={TODAY} />
      <Street mood={TODAY} />
      <Sedan color={OLD_WHITE} wear position={[0.75, 0, -1.2]} yaw={-34} bounce={wobble(f, billion, 0.05, 8, 0.3)} />
      <Humanoid spec={BUYER} position={[-0.56, 0, 1.3]} yaw={8} pose={pose} expr={{ mouth: clamp01(shock) * 0.95, brow: -20 * shock }} hands={{ L: { pose: hand }, R: { pose: hand } }} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_02 · rewind to the end of 1390
const Rewind: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("rewind", episode.rewind.thingWord) - 3; // «یه پراید صفر»
  if (f < cut) {
    const t = f / cut;
    const isNew = t > 0.5; // swapped at the fastest point of the spin
    const arc = Math.sin(Math.PI * t);
    const mood = mixMood(TODAY, MORNING, progress(f, cut * 0.2, cut * 0.85));
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={[1.2 * Math.sin(t * 2.4 - 1.2), 1.5 + 0.4 * t, 14]} target={[0, 0.6, 0]} fov={38} roll={-5 * arc} />
        <Light mood={mood} />
        <Street mood={mood} />
        <Sedan color={isNew ? NEW_WHITE : OLD_WHITE} wear={!isNew} position={[0, 0.5 * arc, 0]} yaw={36 - 1152 * ease.smooth(t)} squash={-0.08 * arc} />
        <RewindStreaks t={t} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const t = g / (n - cut);
  const s = (at: number) => (g < at || g > at + 14 ? 0 : Math.sin(((g - at) / 14) * Math.PI));
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={[lerp(-1.5, -0.4, t), 1.1, lerp(13.4, 12.4, t)]} target={[0, 0.65, 0]} fov={38} />
      <Light mood={MORNING} />
      <Street mood={MORNING} />
      <Sedan color={NEW_WHITE} yaw={-36} squash={wobble(g, 0, 0.12, 5, 0.35)} bounce={wobble(g, 0, -0.06, 8, 0.28)}>
        <SedanRibbon bow={progress(g, 3, 14, (x) => ease.back(x, 2.6))} />
      </Sedan>
      <Sparkle p={[-1.15, 1.15, 2.1]} s={s(12)} rot={0.2} />
      <Sparkle p={[0.5, 1.75, 1.6]} s={s(22)} rot={-0.2} />
      <Sparkle p={[1.35, 0.95, 1.9]} s={s(32)} rot={0.4} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_03 · options and count
const Options: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const counts = episode.options.count.map((k) => wordAt("options", k)); // «سه… دو… یک…»
  const cut = counts[0] - 4;
  if (f < cut) {
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={[0, 2.5, lerp(13.0, 12.0, f / cut)]} target={[0, 1.45, 0]} fov={38} />
        <StageLight />
        <Rays f={f} {...STAGE} y={2} />
        <Platform f={f} />
        <Sedan color={NEW_WHITE} yaw={-50 + f * 1.1} squash={wobble(f, 0, 0.08, 5, 0.35)} bounce={0.015 * Math.sin(f * 0.35)}>
          <SedanRibbon />
        </Sedan>
      </ShotCanvas>
    );
  }
  const k = counts.filter((c) => f >= c - 1).length;
  const hit = Math.max(0, ...counts.map((c) => (f >= c - 1 ? Math.exp(-(f - c + 1) / 5) : 0)));
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={[0, 1.15, lerp(9.6, 8.4, (f - cut) / (n - cut)) - 0.12 * hit]} target={[0, 1.2, 0]} fov={34} />
      <StageLight />
      <Rays f={f * 2} {...COUNT_RAYS[k]} y={1.5} />
      <Platform f={f} glow={hit} />
      <Sedan color={NEW_WHITE} squash={0.09 * hit} lights={hit} bounce={-0.03 * hit}>
        <SedanRibbon />
      </Sedan>
    </ShotCanvas>
  );
};

const Answer: React.FC = () => {
  const f = useCurrentFrame();
  const ten = Math.max(2, wordAt("answer", episode.answer.word)); // «ده»
  const t = f - ten;
  const hop = t > 0 && t < 14 ? 0.42 * Math.sin((t / 14) * Math.PI) : 0;
  const squash = t < 0 ? 0.1 * progress(f, 0, ten) : t < 14 ? -0.06 : wobble(f, ten + 12, 0.16, 4, 0.35);
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={[lerp(-0.2, 0.5, f / 42), 1.15, 9.1 - 0.7 * progress(f, ten, ten + 6, ease.out)]} target={[0, 1.08, 0]} fov={36} />
      <StageLight />
      <Rays f={f * 3} {...ANSWER_RAYS} y={1.5} />
      <Platform f={f} glow={1} />
      <Sedan color={NEW_WHITE} position={[0, hop, 0]} squash={squash} lights={t >= 0 ? 0.6 + 0.4 * Math.cos(t * 0.9) : 0} roll={4 * Math.sin(Math.max(0, t) * 0.45) * Math.exp(-Math.max(0, t) / 14)}>
        <SedanRibbon />
      </Sedan>
      {t > 0 ? <Confetti f={t} /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_05 · the bar race, one linear scale
/** The answer's column, then the race, in the order of episode.json. */
const PRICES = [episode.bars.first, ...episode.bars.items.map((b) => b.value)];
const barH = (i: number) => (PRICES[i] * TALLEST_BAR) / PRICES[PRICES.length - 1];
const Bars: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  // each column starts up on its price; the last one on «امروز», so the whole row is in view by «میلیارد»
  const rise = PRICES.map((_, i) => (i === 0 ? -100 : wordAt("bars", episode.bars.items[i - 1].rise ?? episode.bars.items[i - 1].word) + (i === 5 ? 3 : 0)));
  const dur = [1, 8, 10, 14, 20, 34];
  const height = PRICES.map((_, i) => (i === 0 ? barH(0) : barH(i) * progress(f, rise[i], rise[i] + dur[i], i === 5 ? ease.inout : (t) => ease.back(t, 0.9))));
  const cuts = [0, ...episode.bars.items.slice(1).map((b) => wordAt("bars", b.cut!) - 3), n];
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[c]) / (cuts[c + 1] - cuts[c]);
  let pos: Vec3;
  let target: Vec3;
  if (c < 4) {
    // the new column beside the one before it
    const mid = (barX(c + 1) + barX(c)) / 2;
    const dist = [16.4, 16, 18.5, 34][c];
    pos = [mid + lerp(-2.2, -1.2, t) * (c % 2 ? -1 : 1), lerp(1.7, 1.5 + barH(c + 1) * 0.35, t), lerp(dist, dist * 0.93, t)];
    target = [mid, [0.5, 0.8, 1.5, 4.0][c], 0];
  } else {
    // crane up with the last column, then fall back to show the row against it
    const back = progress(f, rise[5] + 12, rise[5] + 40, ease.smooth);
    pos = [lerp(barX(5) - 2.4, -9, back), lerp(1.8 + height[5] * 0.75, 7.5, back), lerp(13, 68, back)];
    target = [lerp(barX(5), 0.9, back), lerp(1.0 + height[5], 6.5, back), 0];
  }
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={pos} target={target} fov={38} />
      <Light mood={MORNING} radius={22} />
      <Alborz mood={MORNING} scale={1.1} />
      <Toon geometry={geo.plane(400, 400)} color="#E9D9B6" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
      {PRICES.map((_, i) => {
        if (i > c + 1) return null;
        const settle = rise[i] + dur[i] * 0.7;
        const squash = i === 0 || f < rise[i] ? 0 : f < settle ? 0.1 : wobble(f, settle, -0.1, 5, 0.3);
        return (
          <Column key={i} i={i} h={height[i]}>
            <Sedan color={NEW_WHITE} squash={squash} bounce={i ? wobble(f, settle, 0.07, 7, 0.3) : 0} outline={0.8} />
          </Column>
        );
      })}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_06 · one hundred Prides
const FIELD = Array.from({ length: 100 }, (_, k) => {
  const col = k % 10;
  const row = Math.floor(k / 10); // row 0 is nearest the camera
  return { x: (col - 4.5) * 2.35, z: -row * 4.5, col, row };
});
const HERO = 4; // the car that is there from the start
const Payoff: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const start = wordAt("payoff", episode.payoff.start) - 2; // «آخر سال نود»: the rows begin to fall
  const cut = wordAt("payoff", episode.payoff.manyWord) - 4; // «صد تا پراید»
  const wide = f >= cut;
  const t = wide ? (f - cut) / (n - cut) : f / cut;
  const heroX = FIELD[HERO].x;
  const pos: Vec3 = wide ? [lerp(-7, 0, ease.out(t)), lerp(27, 50, ease.out(t)), lerp(30, 54, ease.out(t))] : [heroX + lerp(2.6, 1.2, t), lerp(1.4, 3.2, ease.in(t)), lerp(12.6, 15.5, ease.in(t))];
  const target: Vec3 = wide ? [0, 0, lerp(-6, -11, ease.out(t))] : [heroX + 0.3, lerp(0.65, 1.1, t), 0];
  const look = track(f, [[start, 0], [start + 12, 1]]);
  const pose = toward(layerPose(idlePose(f), { head: [0, 60 * look, 0] }), onHead, progress(f, start + 10, start + 20));
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={pos} target={target} fov={38} />
      <Light mood={MORNING} focus={[0, 0, wide ? -18 : 0]} radius={wide ? 34 : 14} />
      <Alborz mood={MORNING} scale={1.2} />
      <Toon geometry={geo.plane(400, 400)} color="#8A8794" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
      {Array.from({ length: 11 }, (_, i) => (
        <Toon key={i} geometry={geo.plane(0.1, 45)} color="#F3E9D2" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[(i - 5) * 2.35, 0.01, -20.2]} castShadow={false} />
      ))}
      {FIELD.map((c, k) => {
        const outline = wide ? 0.35 : c.row ? 0.6 : 1;
        if (k === HERO) return <Sedan key={k} color={NEW_WHITE} position={[c.x, 0, c.z]} outline={outline} bounce={wobble(f, start + 8, 0.05, 10, 0.3)} />;
        const land = start + 6 + c.row * 7 + Math.abs(c.col - HERO) * 2.2;
        if (f < land - 10) return null;
        const d = drop(f, land, 9, 10);
        return <Sedan key={k} color={NEW_WHITE} position={[c.x, d.y, c.z]} squash={d.squash} bounce={d.bounce} outline={outline} />;
      })}
      <Humanoid spec={BUYER} position={[heroX + 1.45, 0, 2.5]} yaw={lerp(0, 25, look)} pose={pose} expr={{ mouth: look * 0.9, brow: -18 * look }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_07 · the covered car: the next question
const Next: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cuts = [0, wordAt("next", episode.next.questionWord) - 3, wordAt("next", episode.next.commentWord) - 3, n]; // «اولین پراید», «کامنت کن»
  const part = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[part]) / (cuts[part + 1] - cuts[part]);
  const cams: { p: Vec3; q: Vec3 }[] = [
    { p: [lerp(2.6, 1.6, t), 1.5, lerp(13, 12, t)], q: [0, 1.55, 0] },
    { p: [lerp(1.0, 0.4, t), 1.0, lerp(11.8, 10.9, t)], q: [0.12, 1.5, 0] },
    { p: [0, 2.2, lerp(14.5, 13.2, t)], q: [0, 1.7, 0] },
  ];
  const cam = cams[part];
  const glow = Math.round((0.8 + 0.2 * Math.sin(f * 0.14)) * 10);
  return (
    <ShotCanvas post={{ ...POST_FLAT, grade: { vignette: 0.55, saturation: 1.1, contrast: 0.08 } }}>
      <CameraRig position={cam.p} target={cam.q} fov={38} />
      <Light mood={NIGHT} radius={9} />
      <Garage />
      <group rotation={[0, (28 * Math.PI) / 180, 0]}>
        <Flat geometry={geo.rbox(2.2, 0.01, 4.4, 0.003)} color="#1C1B40" position={[0, 0.012, 0]} />
      </group>
      <SedanSheet yaw={28} sway={Math.sin(f * 0.12)} color="#F2DDB6" />
      <group rotation={[0, (28 * Math.PI) / 180, 0]}>
        {[-0.49, 0.49].map((x) => (
          <Glow key={x} size={1.5} strength={glow / 10} position={[x, 0.62, 2.12]} />
        ))}
      </group>
    </ShotCanvas>
  );
};

registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Hook, shot_02: Rewind, shot_03: Options, shot_04: Answer, shot_05: Bars, shot_06: Payoff, shot_07: Next }} />);
