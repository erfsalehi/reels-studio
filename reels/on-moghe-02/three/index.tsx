// اون موقع چند بود؟ · قسمت ۲ · یه شونه تخم‌مرغ in three.js: eight shots. The tray is src/three/eggs.tsx, the series' set is
// src/three/priceShow.tsx, prices and word numbers are ../episode.json. Style guide: channels/on-moghe/STYLE.md.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  CameraRig,
  clamp01,
  DustSheet,
  ease,
  Egg,
  EggTray,
  eggHop,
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
  SedanSheet,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  Toon,
  track,
  TRAY,
  wobble,
  type SheetShape,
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
const NIGHT_POST = { ...POST_FLAT, grade: { vignette: 0.55, saturation: 1.1, contrast: 0.08 } };
const D = Math.PI / 180;

// ---------------------------------------------------------------- shot_01 · recap: the sheet comes off last episode's car
const Recap: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const off = wordAt("recap", episode.recap.off); // «ولی»: away with the sheet
  const two = wordAt("recap", episode.recap.word); // «دو میلیون»
  const t = clamp01((f - off) / 11);
  const hop = f > two && f < two + 13 ? 0.4 * Math.sin(((f - two) / 13) * Math.PI) : 0;
  const squash = f < two ? wobble(f, off, -0.1, 6, 0.3) : f < two + 12 ? -0.06 : wobble(f, two + 12, 0.15, 4, 0.35);
  return (
    <ShotCanvas post={NIGHT_POST}>
      <CameraRig position={plus([lerp(1.8, 0.8, f / n), 1.6, lerp(12.8, 11.9, f / n) - 0.7 * progress(f, off, off + 8, ease.out)], shake(f, two + 13, 0.08))} target={[0, 1.0, 0]} fov={38} />
      <Light mood={NIGHT} radius={9} />
      <Garage />
      {t < 1 ? (
        <group position={[-2.4 * t, 5.2 * t * t, -0.6 * t]} rotation={[0, 0, 0.7 * t]} scale={[1 - 0.35 * t, 1 + 0.5 * t, 1 - 0.35 * t]}>
          <SedanSheet yaw={28} sway={Math.sin(f * 0.12)} color="#F2DDB6" />
        </group>
      ) : null}
      {f >= off ? <Sedan color="#FBFAF4" yaw={28} position={[0, hop, 0]} squash={squash} lights={f < off + 5 ? 0 : 0.75 + 0.25 * Math.cos((f - off) * 0.5)} /> : null}
      {f < off ? (
        <group rotation={[0, 28 * D, 0]}>
          {[-0.49, 0.49].map((x) => (
            <Glow key={x} size={1.5} strength={Math.round((0.8 + 0.2 * Math.sin(f * 0.14)) * 10) / 10} position={[x, 0.62, 2.12]} />
          ))}
        </group>
      ) : null}
      {f > two ? <Confetti f={f - two} n={70} /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_02 · hook: seven hundred thousand for thirty eggs
const LAND = 7;
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("hook", episode.hook.cut) - 4; // «قیمتش؟»
  const price = wordAt("hook", episode.hook.priceWord);
  if (f < cut) {
    const d = drop(f, LAND, 2.6);
    const hop = f > LAND && f < LAND + 13 ? 0.42 * Math.sin(((f - LAND) / 13) * Math.PI) : 0;
    const scare = track(f, [[LAND, 0], [LAND + 4, 1], [LAND + 24, 1], [LAND + 34, 0.35]]);
    const pose = toward(idlePose(f), { armL: { root: [-60, 0, 60], mid: 85 }, armR: { root: [-60, 0, -60], mid: 85 }, spine: [-10, 0, 0] }, scare);
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={plus([lerp(-0.5, 0.3, f / cut), 3.0, track(f, [[0, 12.4], [LAND, 12.0], [cut, 11.0]])], shake(f, LAND, 0.16))} target={plus([0, 0.75, 0], shake(f, LAND, 0.1))} fov={38} />
        <Light mood={TODAY} />
        <Street mood={TODAY} />
        <Humanoid spec={BUYER} position={[-0.75, hop, track(f, [[LAND, -2.0], [LAND + 13, -2.5]])]} yaw={10} pose={pose} expr={{ mouth: scare * 0.9, brow: -18 * scare }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
        <EggTray kind="today" position={[0, d.y, 0.2]} yaw={24} squash={d.squash} roll={wobble(f, LAND, 3, 9, 0.22)} move={eggHop(f, LAND, 0.9)} />
        <Dust f={f} at={LAND} r={2.5} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const shock = progress(f, price - 2, price + 5, (t) => ease.back(t));
  const look = track(g, [[0, 1], [18, 1], [28, 0]]);
  const pose = toward(layerPose(idlePose(f), { head: [14 * look, 42 * look, 0], armR: { root: [-6, 0, -22], mid: 60 } }), { ...onHead, spine: [-7, 0, 0], head: [-6, 0, 0] }, shock);
  const hand = mixHand(HAND_POSES.relaxed, HAND_POSES.open, clamp01(shock));
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={plus([0.3, 2.3, lerp(8.8, 7.7, g / (n - cut))], shake(f, price, 0.05))} target={[-0.02, 0.8, 0]} fov={36} />
      <Light mood={TODAY} />
      <Street mood={TODAY} />
      <EggTray kind="today" position={[0.75, 0, -0.9]} yaw={-22} move={eggHop(f, price, 0.28)} />
      <Humanoid spec={BUYER} position={[-0.72, 0, 1.25]} yaw={8} pose={pose} expr={{ mouth: clamp01(shock) * 0.95, brow: -20 * shock }} hands={{ L: { pose: hand }, R: { pose: hand } }} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_03 · rewind to 1390
const Rewind: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("rewind", episode.rewind.thingWord) - 3; // «همین شونه»
  if (f < cut) {
    const t = f / cut;
    const arc = Math.sin(Math.PI * t);
    const mood = mixMood(TODAY, MORNING, progress(f, cut * 0.2, cut * 0.85));
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={[1.2 * Math.sin(t * 2.4 - 1.2), 3.0 + 0.4 * t, 12]} target={[0, 0.75, 0]} fov={38} roll={-5 * arc} />
        <Light mood={mood} />
        <Street mood={mood} />
        {/* swapped at the fastest point of the spin */}
        <EggTray kind={t > 0.5 ? "then" : "today"} position={[0, 0.5 * arc, 0]} yaw={24 - 1124 * ease.smooth(t)} squash={-0.08 * arc} />
        <RewindStreaks t={t} />
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const t = g / (n - cut);
  const s = (at: number) => (g < at || g > at + 14 ? 0 : Math.sin(((g - at) / 14) * Math.PI));
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={[lerp(-1.5, -0.4, t), 3.1, lerp(12, 11.1, t)]} target={[0, 0.8, 0]} fov={38} />
      <Light mood={MORNING} />
      <Street mood={MORNING} />
      <EggTray kind="then" yaw={-20} squash={wobble(g, 0, 0.12, 5, 0.35)} move={eggHop(g, 1, 0.3)} ribbon={progress(g, 3, 14, (x) => ease.back(x, 2.6))} />
      <Sparkle p={[-1.15, 1.15, 1.3]} s={s(10)} rot={0.2} />
      <Sparkle p={[0.5, 1.35, 0.4]} s={s(19)} rot={-0.2} />
      <Sparkle p={[1.35, 0.95, 1.2]} s={s(27)} rot={0.4} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_04 · options and count
const Options: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const counts = episode.options.count.map((k) => wordAt("options", k)); // «سه… دو… یک…»
  const cut = counts[0] - 4;
  if (f < cut) {
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={[0, 4.3, lerp(12.9, 12.1, f / cut)]} target={[0, 0.72, 0]} fov={38} />
        <StageLight />
        <Rays f={f} {...STAGE} y={2} />
        <Platform f={f} />
        <EggTray kind="then" yaw={-34 + f * 0.8} squash={wobble(f, 0, 0.08, 5, 0.35)} ribbon={1} />
      </ShotCanvas>
    );
  }
  const k = counts.filter((c) => f >= c - 1).length;
  const hit = Math.max(0, ...counts.map((c) => (f >= c - 1 ? Math.exp(-(f - c + 1) / 5) : 0)));
  const last = counts[Math.max(0, k - 1)];
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={[0, 3.6, lerp(11, 10.1, (f - cut) / (n - cut)) - 0.12 * hit]} target={[0, 0.5, 0]} fov={38} />
      <StageLight />
      <Rays f={f * 2} {...COUNT_RAYS[k]} y={1.5} />
      <Platform f={f} glow={hit} />
      <EggTray kind="then" squash={0.12 * hit} move={k ? eggHop(f, last, 0.35 + 0.12 * k, k) : undefined} ribbon={1} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_05 · the answer
const Answer: React.FC = () => {
  const f = useCurrentFrame();
  const six = Math.max(2, wordAt("answer", episode.answer.word)); // «شش»
  const t = f - six;
  const hop = t > 0 && t < 14 ? 0.42 * Math.sin((t / 14) * Math.PI) : 0;
  const squash = t < 0 ? 0.14 * progress(f, 0, six) : t < 14 ? -0.06 : wobble(f, six + 12, 0.16, 4, 0.35);
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={[lerp(-0.2, 0.5, f / 52), 3.6, 10.9 - 0.6 * progress(f, six, six + 6, ease.out)]} target={[0, 0.55, 0]} fov={38} />
      <StageLight />
      <Rays f={f * 3} {...ANSWER_RAYS} y={1.5} />
      <Platform f={f} glow={1} />
      <EggTray kind="then" position={[0, hop, 0]} squash={squash} move={eggHop(f, six, 1.1, 5)} roll={3 * Math.sin(Math.max(0, t) * 0.45) * Math.exp(-Math.max(0, t) / 14)} ribbon={1} />
      {t > 0 ? <Confetti f={t} /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_06 · the bar race, one linear scale
/** The answer's column, then the race, in the order of episode.json. */
const PRICES = [episode.bars.first, ...episode.bars.items.map((b) => b.value)];
const barH = (i: number) => (PRICES[i] * TALLEST_BAR) / PRICES[PRICES.length - 1];
const ON_BAR = 0.6; // the tray's size on a column
const Bars: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  // each column starts up on its price; the last one on «امروز», so the whole row is in view by «هفتصد»
  const rise = PRICES.map((_, i) => (i === 0 ? -100 : wordAt("bars", episode.bars.items[i - 1].rise ?? episode.bars.items[i - 1].word) + (i === 5 ? 1 : 0)));
  const dur = [1, 8, 10, 14, 18, 30];
  const height = PRICES.map((_, i) => (i === 0 ? barH(0) : barH(i) * progress(f, rise[i], rise[i] + dur[i], i === 5 ? ease.inout : (t) => ease.back(t, 0.9))));
  const cuts = [0, ...episode.bars.items.slice(1).map((b) => wordAt("bars", b.cut!) - 3), n];
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[c]) / (cuts[c + 1] - cuts[c]);
  let pos: Vec3;
  let target: Vec3;
  if (c < 4) {
    // the new column beside the one before it
    const mid = (barX(c + 1) + barX(c)) / 2;
    const dist = [14, 14.4, 17, 27][c];
    pos = [mid + lerp(-2.2, -1.2, t) * (c % 2 ? -1 : 1), lerp(2.6, 2.4 + barH(c + 1) * 0.45, t), lerp(dist, dist * 0.93, t)];
    target = [mid, [0.35, 0.6, 1.3, 3.0][c], 0];
  } else {
    // crane up with the last column, then fall back to show the row against it
    const back = progress(f, rise[5] + 10, rise[5] + 34, ease.smooth);
    pos = [lerp(barX(5) - 2.4, -9, back), lerp(2.6 + height[5] * 0.85, 9.5, back), lerp(12, 68, back)];
    target = [lerp(barX(5), 0.9, back), lerp(0.6 + height[5], 6.5, back), 0];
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
          <Column key={i} i={i} h={height[i]} d={1.9}>
            <EggTray kind={i === 5 ? "today" : "then"} scale={ON_BAR} squash={squash} move={i ? eggHop(f, settle, 0.5, i) : undefined} outline={c === 4 ? 0.45 : 0.7} />
          </Column>
        );
      })}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_07 · one egg today, four trays then
const Payoff: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const lands = episode.payoff.lands.map((k) => wordAt("payoff", k)); // one tray on each of these words
  const cut = wordAt("payoff", episode.payoff.manyWord) - 4; // «چهار تا شونه»
  const again = wordAt("payoff", episode.payoff.againWord); // «چهار تا شونه!»
  const wide = f >= cut;
  const t = wide ? (f - cut) / (n - cut) : f / cut;
  const hit = lands.reduce<Vec3>((s, l) => plus(s, shake(f, l, 0.07)), [0, 0, 0]);
  const pos: Vec3 = wide ? [lerp(-3.4, 1.6, ease.out(t)), lerp(4.2, 5.2, t), lerp(15.6, 16.6, t)] : [lerp(-1.1, -0.5, t), lerp(1.5, 2.3, ease.in(t)), lerp(8.6, 11.4, ease.in(t))];
  const target: Vec3 = wide ? [0.1, 1.05, 0] : [lerp(-0.82, -0.3, ease.in(t)), lerp(0.4, 0.65, t), 0];
  const look = track(f, [[lands[0] - 8, 0], [lands[0] + 2, 1]]);
  const pose = toward(layerPose(idlePose(f), { head: [lerp(18, -12, look), lerp(40, 25, look), 0] }), onHead, progress(f, lands[1], lands[1] + 10));
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={plus(pos, hit)} target={target} fov={38} />
      <Light mood={MORNING} radius={9} />
      <Alborz mood={MORNING} scale={1.2} />
      <Toon geometry={geo.plane(400, 400)} color="#8A8794" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
      {/* today's one egg, the same size as the eggs in the trays */}
      <Egg kind="today" position={[-0.35, 0, 2.5]} rotation={[0, 0, wobble(f, 4, 10, 14, 0.12) + lands.reduce((s, l) => s + wobble(f, l, 9, 7, 0.22), 0)]} />
      {lands.map((land, i) => {
        if (f < land - 9) return null;
        const d = drop(f, land, 6, 9);
        const next = lands[i + 1];
        const pressed = next !== undefined && f >= next ? 0.1 * Math.exp(-(f - next) / 4) : 0;
        // only the top tray's eggs have room to jump
        const top = i === lands.length - 1 || f < next - 2;
        return (
          <EggTray key={i} kind="then" position={[0.25, i * TRAY.stack + d.y, -0.6]} yaw={18 + [0, -5, 4, -3][i]} squash={f < land ? -0.05 : d.squash * 0.6 + pressed} move={top ? eggHop(f, f >= again ? again : land, i === 3 ? 0.55 : 0.2, i + 2) : undefined} outline={0.8} />
        );
      })}
      <group position={[0.25, 0, -0.9]}>
        <Dust f={f} at={lands[0]} r={1.9} />
      </group>
      <Humanoid spec={BUYER} position={[-1.35, 0, 2.2]} yaw={lerp(15, 25, look)} pose={pose} expr={{ mouth: look * 0.9, brow: -18 * look }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_08 · the covered projector: the next question
const reel = (z: number, y: number, r: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [z + r * Math.cos(a), y + r * Math.sin(a)]; });
/** A film projector on its tripod, lens toward +Z: a small reel high in front, a big one behind. The hem shows the legs. */
const PROJECTOR: SheetShape = {
  id: "projector",
  top: [[1.16, 1.0], [1.13, 1.48], [1.04, 1.56], ...reel(0.52, 2.2, 0.36), [0.08, 1.62], ...reel(-0.62, 1.78, 0.55), [-1.18, 1.4]],
  length: 1.19,
  floor: 1.3,
  halfWidth: 0.36,
  flat: 0.42,
  hem: 0.85,
  fold: 0.13,
};
const Next: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cuts = [0, wordAt("next", episode.next.questionWord) - 3, wordAt("next", episode.next.commentWord) - 3, n]; // «بلیت سینما», «کامنت کن»
  const part = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[part]) / (cuts[part + 1] - cuts[part]);
  const cams: { p: Vec3; q: Vec3 }[] = [
    { p: [lerp(1.6, 0.8, t), 1.6, lerp(11, 10.2, t)], q: [0, 1.5, 0] },
    { p: [lerp(0.6, 0.1, t), 1.2, lerp(9.6, 8.9, t)], q: [0, 1.5, 0] },
    { p: [0, 2.2, lerp(15, 14, t)], q: [0, 2.08, 0] },
  ];
  const cam = cams[part];
  // an old lamp: it flickers with the film
  const lamp = 0.82 + 0.12 * Math.sin(f * 1.7) * Math.sin(f * 0.43);
  const YAW = 62;
  return (
    <ShotCanvas post={NIGHT_POST}>
      <CameraRig position={cam.p} target={cam.q} fov={38} />
      <Light mood={NIGHT} radius={9} />
      <Garage />
      <group position={[-0.4, 0, 0]} scale={0.8} rotation={[0, YAW * D, 0]}>
        <DustSheet shape={PROJECTOR} sway={Math.sin(f * 0.12)} color="#F2DDB6" />
        {/* tripod */}
        {[[0, 0.75], [0.62, -0.75], [-0.62, -0.75]].map(([x, z], i) => {
          const len = Math.hypot(x, z, 1.1);
          return <Toon key={i} geometry={geo.capsule(0.05, 1.15)} color="#6B5A8E" position={[x * 0.62, 0.55, -0.15 + z * 0.62]} rotation={[-Math.asin(z / len), 0, Math.asin(x / len)]} />;
        })}
        {/* the lens sticks out of the cloth */}
        <group position={[0, 1.2, 1.25]}>
          <Toon geometry={geo.cyl(0.17, 0.17, 0.6, 28)} color="#4A4668" position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} />
          <Toon geometry={geo.cyl(0.21, 0.21, 0.12, 28)} color="#FFD23F" position={[0, 0, 0.42]} rotation={[Math.PI / 2, 0, 0]} />
          <Flat geometry={geo.cyl(0.15, 0.15, 0.02, 28)} color="#FFF8DC" position={[0, 0, 0.49]} rotation={[Math.PI / 2, 0, 0]} />
          {[0.22, 0.16].map((o, i) => (
            <Flat key={i} geometry={geo.cyl(0.14, 0.8 + i * 0.4, 4.4, 40, true)} color="#FFE9A8" opacity={Math.round(o * lamp * 50) / 50} position={[0, 0, 2.7]} rotation={[-Math.PI / 2, 0, 0]} />
          ))}
        </group>
        <group position={[0, 1.2, 1.77]} rotation={[0, -YAW * D, 0]}>
          <Glow size={1.5} strength={lamp} />
        </group>
      </group>
    </ShotCanvas>
  );
};

registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Recap, shot_02: Hook, shot_03: Rewind, shot_04: Options, shot_05: Answer, shot_06: Bars, shot_07: Payoff, shot_08: Next }} />);
