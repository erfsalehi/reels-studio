// یه لحظه فکر کن · معما #۰۰۱ · گوشی و قاب in three.js: five shots. The room, the bulb and the ring are
// src/three/riddle.tsx; the phone, its case and the students are ./props. All action follows the spoken words.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, clamp01, ease, geo, layerPose, lerp, progress, setToonLook, ShotCanvas, ShotCompositions, SmokePuffs, Toon, track, wobble, type Vec3 } from "../../../src/three";
import { Dust, LOOK, plus, POST_FLAT, shake, wordClock, Confetti } from "../../../src/three/priceShow";
import { Backdrop, blink, Bulb, BulbGlow, CountRing, Cross, HANDS_DOWN, mixHandAt, Puff, QuestionMark, RiddleLight, ROOMS, type FaceState, type HandAt } from "../../../src/three/riddle";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import type { Timing } from "../../../src/schema/timing";
import { Bracket, CommentBubble, GapArrow, Phone, PhoneCase, Student } from "./props";

const timing = timingJson as Timing;
const wordAt = wordClock(timing, captionsJson);
setToonLook(LOOK);
const FOV = 34;

/** A jump from `from` to `to` that takes off at `at`: position, height and squash, with a crouch before and a wobble after. */
function hopTo(f: number, at: number, len: number, height: number) {
  const t = clamp01((f - at) / len);
  return {
    t,
    y: f > at && f < at + len ? height * 4 * t * (1 - t) : 0,
    squash: f < at ? 0.12 * progress(f, at - 6, at) : f < at + len ? -0.1 * Math.sin(Math.PI * t) : wobble(f, at + len - 1, 0.2, 5, 0.34),
  };
}

// ---------------------------------------------------------------- shot_01 · hook: eleven students, six of them wrong
const LAND = 7;
const ROW1: { p: Vec3 }[] = [
  ...[-2, -1, 0, 1, 2].map((k) => ({ p: [k * 0.62, 0, 0] as Vec3 })),
  ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((k) => ({ p: [k * 0.57, 0.42, -0.9] as Vec3 })),
];
const TIERS: { p: Vec3 }[] = [
  ...[-1, 0, 1].map((k) => ({ p: [k * 0.86, 0, 0] as Vec3 })),
  ...[-1.5, -0.5, 0.5, 1.5].map((k) => ({ p: [k * 0.78, 0.86, -0.9] as Vec3 })),
  ...[-1.5, -0.5, 0.5, 1.5].map((k) => ({ p: [k * 0.78, 1.72, -1.8] as Vec3 })),
];
/** Six of eleven, in the order the crosses land. */
const WRONG = [4, 1, 9, 6, 2, 7];
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("hook", 11) - 4; // «بیشتر از نصف‌شون»
  if (f < cut) {
    const t = f / cut;
    const fall = clamp01(f / LAND);
    // it swells up in place (a drop would cross the title) and lands with a thump
    const size = lerp(0.72, 1.14, fall * fall);
    const y = f < LAND ? 0.2 * (1 - fall * fall) : 0.1 * Math.abs(Math.sin(((f - LAND) / 11) * Math.PI)) * Math.exp(-(f - LAND) / 9);
    const q = f < LAND ? -0.06 : wobble(f, LAND, 0.26, 6, 0.3);
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={plus([lerp(-0.5, 0.4, t), 2.3, lerp(12.2, 11.3, ease.smooth(t))], shake(f, LAND, 0.16))} target={plus([0, 1.8, 0], shake(f, LAND, 0.1))} fov={FOV} />
        <RiddleLight focus={[0, 1.5, 0]} radius={5.5} />
        <Backdrop f={f} room={ROOMS.think} />
        <Toon geometry={geo.rbox(5.4, 0.42, 1.0, 0.04)} color="#8F78F7" position={[0, 0.21, -0.95]} />
        <Toon geometry={geo.rbox(1.5, 2.2, 1.0, 0.06)} color="#4128A8" position={[0, 1.1, -2.4]} />
        <QuestionMark position={[0, 2.2 + y, -2.3]} rotation={[0, 0.25 * Math.sin(f * 0.07), wobble(f, LAND, 0.2, 10, 0.2)]} scale={[size * (1 + q * 0.6), size * (1 - q), size]} />
        <group position={[0, 2.2, -2.2]} scale={0.5}>
          <Dust f={f} at={LAND} n={18} r={1.5} color="#FFFFFF" />
        </group>
        {ROW1.map((s, i) => {
          const late = LAND + 1 + (i % 4);
          const scare = track(f, [[late, 0], [late + 4, 1], [late + 22, 1], [late + 34, 0]]);
          const hop = f > late && f < late + 12 ? 0.34 * Math.sin(((f - late) / 12) * Math.PI) : 0;
          const think = progress(f, 46 + (i % 5) * 5, 58 + (i % 5) * 5);
          return (
            <Student
              key={i}
              i={i}
              f={f}
              position={s.p}
              hop={hop}
              lift={scare * 0.5 * (hop > 0 ? 1 : 0.2)}
              mouth={scare * 0.9}
              brow={-16 * scare + 8 * think}
              // the jump, then a hand to the chin and a tilted head
              pose={(p) =>
                layerPose(p, {
                  armL: { root: [-70 * scare, 0, 50 * scare], mid: 70 * scare },
                  armR: { root: [-70 * scare - (i % 2 ? 46 * think : 0), 0, -50 * scare + (i % 2 ? 14 * think : 0)], mid: 70 * scare + (i % 2 ? 112 * think : 0) },
                  head: [-10 * think + 3 * Math.sin(f * 0.08 + i) * think, (i % 3 - 1) * 14 * think, (i % 2 ? 10 : -10) * think],
                  spine: [-8 * scare, 0, 0],
                })
              }
            />
          );
        })}
      </ShotCanvas>
    );
  }
  const g = f - cut;
  const t = g / (n - cut);
  const first = 10;
  const wrongWord = wordAt("hook", 14); // «اشتباه»
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={plus([lerp(0.7, 0.1, t), 1.9, lerp(11.6, 10.7, ease.out(t))], shake(f, wrongWord, 0.07))} target={[0, 1.55, -0.9]} fov={FOV} />
      <RiddleLight focus={[0, 1.8, -0.8]} radius={5.5} />
      <Backdrop f={f} room={ROOMS.wrong} marks={false} />
      {[1, 2].map((k) => (
        <Toon key={k} geometry={geo.rbox(4.6, 0.86 * k, 0.95, 0.04)} color={k === 1 ? "#F58A7E" : "#F07268"} position={[0, 0.43 * k, -0.92 * k]} />
      ))}
      {TIERS.map((s, i) => {
        const k = WRONG.indexOf(i);
        const at = first + k * 5;
        const hit = k < 0 ? 0 : progress(g, at, at + 8, ease.out);
        const glad = k < 0 ? progress(g, first + 30, first + 40, (x) => ease.back(x)) : 0;
        return (
          <group key={i}>
            <Student
              i={i}
              f={f}
              position={s.p}
              hop={k < 0 && g > first + 32 ? 0.12 * Math.abs(Math.sin((g - first - 32) * 0.28)) : 0}
              mouth={glad > 0.5 ? 0.9 : 0}
              brow={hit ? -18 * hit : 0}
              pose={(p) =>
                layerPose(p, {
                  spine: [13 * hit, 0, 0],
                  head: [22 * hit, 0, (i % 2 ? 8 : -8) * hit],
                  armL: { root: [-8 * hit - 150 * glad * (i ? 1 : 0), 0, 22 * glad * (i ? 1 : 0)], mid: 14 * glad },
                  armR: { root: [-8 * hit - 150 * glad * (i % 2 || !i ? 1 : 0), 0, -22 * glad * (i % 2 || !i ? 1 : 0)], mid: 14 * glad },
                })
              }
            />
            {k >= 0 ? <Cross position={[s.p[0], s.p[1] + 1.12, s.p[2] + 0.4]} scale={0.46 * progress(g, at, at + 7, (x) => ease.back(x, 2.8))} spin={wobble(g, at, 0.4, 5, 0.3)} /> : null}
          </group>
        );
      })}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_02 · phone + case = 21 million
const Setup: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const phone = hopTo(f, wordAt("setup", 1) - 12, 11, 0.9);
  const kase = hopTo(f, wordAt("setup", 3) - 10, 11, 0.8);
  const cut = wordAt("setup", 4) - 3; // «روی هم»
  const total = wordAt("setup", 6); // «بیست و یک میلیون»
  const wide = f >= cut;
  const t = wide ? (f - cut) / (n - cut) : f / cut;
  const close = progress(f, cut + 4, cut + 16, (x) => ease.back(x, 1.4));
  const together = progress(f, cut + 2, cut + 12); // they lean in to each other under the bracket
  const jolt = wobble(f, total, 0.1, 6, 0.3);
  const landed = f > wordAt("setup", 3);
  const b = blink(f, 200, 48); // once, well before the total
  return (
    <ShotCanvas post={POST_FLAT}>
      {wide ? (
        <CameraRig position={plus([0, 1.5, lerp(9.4, 8.8, ease.out(t))], shake(f, total, 0.05))} target={[0, 0.86, 0]} fov={FOV} />
      ) : (
        <CameraRig position={[lerp(-0.9, 0.5, ease.smooth(t)), 1.2, lerp(7.7, 7.1, t)]} target={[lerp(-0.35, 0.05, ease.smooth(t)), 0.66, 0]} fov={FOV} />
      )}
      <RiddleLight radius={3.5} />
      <Backdrop f={f + 300} room={ROOMS.fact} />
      <Phone
        position={[lerp(-2.6, -0.56, phone.t), phone.y, 0]}
        yaw={lerp(50, 14, phone.t) - 8 * together}
        lean={4 * together}
        squash={phone.squash + jolt}
        face={{ look: landed && !wide ? [0.9, 0] : [0, wide ? 0.5 * close : 0], lid: b, brow: [0.1, 0.1], mouth: "grin" }}
      />
      <PhoneCase
        position={[lerp(2.6, 0.58, kase.t), kase.y, 0.02]}
        yaw={lerp(-50, -14, kase.t) + 8 * together}
        lean={-4 * together}
        squash={kase.squash + jolt}
        face={{ look: wide ? [0, 0.5 * close] : [-0.9, 0.1], lid: blink(f, 200, 56), mouth: "smile" }}
      />
      {wide ? <Bracket w={1.95} open={close} position={[0, 2.28, 0.1]} /> : null}
      {([[-0.56, 1], [0.58, 3]] as const).map(([x, k]) => (
        <group key={k} position={[x, 0, 0]} scale={0.5}>
          <Dust f={f} at={wordAt("setup", k) - (k === 1 ? 1 : -1)} n={12} r={1.15} color="#FFFFFF" />
        </group>
      ))}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_03 · exactly 20 million more
const GAP = 1.95;
const Rule: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const up = wordAt("rule", 2) - 5; // «بیست»
  const h = GAP * progress(f, up, up + 12, (x) => ease.back(x, 0.7));
  const t = f / n;
  const rise = progress(f, up - 8, up + 10);
  const antic = 0.14 * progress(f, up - 8, up) * (f < up ? 1 : 0);
  const worry = progress(f, up + 4, up + 12);
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={plus([lerp(0.5, 0, rise), lerp(1.0, 1.35, rise), lerp(10.2, 11.6, rise) - 0.5 * t], shake(f, up + 9, 0.07))} target={[0, lerp(0.75, 1.1, rise), 0]} fov={FOV} />
      <RiddleLight focus={[0, 1.4, 0]} radius={4.2} />
      <Backdrop f={f + 420} room={ROOMS.fact} />
      <group position={[-0.82, 0, 0]}>
        <Toon geometry={geo.rbox(1.14, 1, 0.8, 0.001)} color="#FFD23F" position={[0, h / 2, 0]} scale={[1, Math.max(0.02, h), 1]} />
        {Array.from({ length: Math.max(0, Math.floor((h - 0.05) / 0.39)) }, (_, k) => (
          <Toon key={k} geometry={geo.rbox(1.15, 0.05, 0.81, 0.002)} color="#F0A81C" position={[0, (k + 1) * 0.39 - 0.02, 0]} outline={0} />
        ))}
        <Phone position={[0, h, 0]} yaw={12} squash={f < up ? antic : f < up + 8 ? -0.1 : wobble(f, up + 9, 0.16, 6, 0.3)} face={{ look: [0.6 * worry, -0.7 * worry], lid: 0.3 * worry + blink(f, 60, 12), brow: [0.25 * worry, 0], tilt: [0, -8 * worry], mouth: worry > 0.5 ? "smirk" : "grin" }} />
      </group>
      <PhoneCase position={[0.98, 0, 0.02]} yaw={-14} tip={-7 * worry} squash={wobble(f, up + 2, 0.12, 6, 0.3)} face={{ look: [-0.7 * worry, 0.9 * worry], lid: blink(f, 60, 18), brow: [0.35 * worry, 0.35 * worry], tilt: [16 * worry, 16 * worry], mouth: worry > 0.5 ? "small" : "smile" }} />
      <GapArrow h={Math.min(h, GAP) * progress(f, up + 4, up + 14)} position={[0.12, 0, -0.1]} />
      <group position={[-0.82, 0, 0]} scale={0.55}>
        <Dust f={f} at={up + 1} n={16} r={1.6} color="#FFFFFF" />
      </group>
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- the bulb's gestures
const CHIN: HandAt = { at: [0.3, 0.96, 0.62], rot: [-12, 0, 24], shape: "fist", bend: [0.34, -0.3, 0.1] };
const CROSSED: HandAt = { at: [0.2, 0.72, 0.5], rot: [0, 0, -78], shape: "fist", bend: [-0.42, -0.2, 0.22] };
const UP: { l: HandAt; r: HandAt } = {
  l: { at: [-0.86, 1.62, 0.1], rot: [0, 0, 22], shape: "open", bend: [-0.2, -0.2, 0] },
  r: { at: [0.86, 1.62, 0.1], rot: [0, 0, -22], shape: "open", bend: [0.2, -0.2, 0] },
};

// ---------------------------------------------------------------- shot_04 · how much is the case? Five seconds.
const SECONDS = 5;
const Question: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt("question", 3) - 4; // «یه لحظه فکر کن»
  const start = n - SECONDS * 30;
  const ask = wordAt("question", 1); // «قاب چنده؟»
  if (f < cut) {
    const t = f / cut;
    const pop = progress(f, ask - 8, ask + 2, (x) => ease.back(x, 2.2));
    const shrug = wobble(f, ask, 0.06, 8, 0.25);
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={[lerp(0.35, -0.1, t), 1.35, lerp(8.8, 8.2, ease.smooth(t))]} target={[0.05, 0.86, 0]} fov={FOV} />
        <RiddleLight radius={3} />
        <Backdrop f={f + 520} room={ROOMS.think} />
        <Bulb
          position={[-0.16, 0, 0]}
          yaw={10}
          lean={-3}
          squash={shrug}
          crouch={0.02 + 0.015 * Math.sin(f * 0.2)}
          face={{ look: [0.85, 0.15], lid: blink(f, 70, 38), brow: [0.1, 0.4], tilt: [0, 6], mouth: "small" }}
          hands={{ l: HANDS_DOWN.l, r: { at: [0.72, lerp(0.7, 0.86, pop), 0.42], rot: [-70, 0, -10], shape: "open", bend: [0.2, -0.22, 0.05] } }}
        />
        {pop > 0.3 ? <PhoneCase position={[0.72, 0.98 + 0.06 * pop + 0.03 * Math.sin(f * 0.16), 0.55]} scale={0.56 * pop} yaw={-18 + 10 * Math.sin(f * 0.09)} squash={wobble(f, ask, 0.14, 6, 0.3)} face={{ look: [-0.6, 0.2], lid: blink(f, 60, 40), brow: [0.3, 0.3], tilt: [10, 10], mouth: "smile" }} /> : null}
      </ShotCanvas>
    );
  }
  const left = clamp01((n - f) / (n - start));
  const sec = f < start ? -1 : Math.min(SECONDS - 1, Math.floor((f - start) / 30)); // 0 while «۵» shows
  const tick = f < start ? 0 : Math.exp(-((f - start) % 30) / 5);
  const cut2 = start + 90; // on «۲»
  const tight = f >= cut2;
  const strain = progress(f, cut2, n);
  // almost an idea: the filament flickers, more and more often
  const spark = f < start ? 0 : [0.42, 0.62, 0.7, 0.5, 0.86, 0.35][f % 6] * (Math.sin(f * 0.31) > 0.72 - 0.75 * strain ? 1 : 0) * (0.35 + 0.35 * strain);
  const look: [number, number] = tight ? [0.25 * Math.sin(f * 0.5), 0.75] : [track(f, [[start, -0.7], [start + 24, -0.7], [start + 32, 0.75], [start + 62, 0.75], [start + 70, 0]]), 0.6];
  const face: FaceState = tight
    ? { look, lid: 0.18, brow: [-0.1, -0.1], tilt: [14, 14], mouth: "wavy" }
    : { look, lid: [0.3 + blink(f, 64, 20), blink(f, 64, 20)], brow: [-0.12, 0.35], tilt: [-8, 6], mouth: "flat" };
  const jitter = 0.012 * strain * Math.sin(f * 2.7);
  const ring = sec >= 3 ? "#FF4B3E" : "#FFD23F";
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig
        position={tight ? [lerp(0.9, 0.6, strain), 0.6, lerp(8.8, 8.3, strain)] : [lerp(-0.35, 0.15, (f - cut) / (cut2 - cut)), 1.2, lerp(10.0, 9.5, (f - cut) / (cut2 - cut)) - 0.07 * tick]}
        target={[0, tight ? 0.93 : 0.95, 0]}
        fov={FOV}
      />
      <RiddleLight radius={3.2} />
      <Backdrop f={f * (1 + strain) + 520} room={sec >= 3 ? ROOMS.night : ROOMS.think} />
      <CountRing left={f < start ? progress(f, cut, start - 2, ease.out) : left} radius={1.17} tube={0.085} position={[0, 1.28, -0.75]} pulse={tick} color={ring} track={sec >= 3 ? "#120C36" : "#33208F"} />
      <Bulb
        position={[jitter, 0, 0]}
        scale={0.82}
        yaw={6 * Math.sin(f * 0.05)}
        lean={4 * Math.sin(f * 0.05)}
        crouch={0.03 + 0.03 * tick + 0.05 * strain}
        squash={0.03 * tick}
        lit={spark}
        face={face}
        hands={{ l: { ...mixHandAt(HANDS_DOWN.l, { ...CROSSED, at: [0.12, 0.74, 0.55] }, progress(f, cut, cut + 8)) }, r: mixHandAt(HANDS_DOWN.r, { ...CHIN, at: [0.3, 0.93 + 0.02 * Math.sin(f * 0.4), 0.6] }, progress(f, cut, cut + 8)) }}
        feet={{ l: [-0.2, 0, 0.04], r: [0.22, 0.05 * Math.max(0, Math.sin(f * 0.42)), 0.06] }}
      />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_05 · one million. Are you sure?
const Doubt: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const aha = wordAt("doubt", 3) - 2; // «یک میلیون»
  const sure = wordAt("doubt", 5) - 3; // «مطمئنی؟»
  const call = wordAt("doubt", 6) - 3; // «جوابت رو کامنت کن»
  const next = wordAt("doubt", 10); // «جواب درست»

  if (f < sure) {
    const on = f >= aha;
    const lit = on ? Math.min(1, 0.5 + (f - aha) / 6) : 0;
    const j = hopTo(f, aha, 13, 0.3);
    const j2 = hopTo(f, aha + 17, 12, 0.2);
    const hop = j.y + (f > aha + 15 ? j2.y : 0);
    const arms = progress(f, aha - 1, aha + 5, (x) => ease.back(x));
    const t = f / sure;
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={plus([lerp(-0.4, 0.2, t), on ? 0.95 : 1.2, on ? lerp(9.6, 9.0, progress(f, aha, sure)) : lerp(8.2, 7.9, t)], shake(f, aha + 13, 0.05))} target={[0, on ? 0.98 : 0.86, 0]} fov={FOV} />
        <RiddleLight radius={3.2} />
        <Backdrop f={f + 700} room={on ? ROOMS.lit : ROOMS.think} />
        <BulbGlow f={f} amount={on ? progress(f, aha, aha + 6, (x) => ease.back(x)) : 0} position={[0, 1.42 + hop, -1]} color="#FFFFFF" />
        <Bulb
          hop={hop}
          lit={lit}
          squash={on && f > aha + 14 ? j2.squash : j.squash}
          crouch={on ? 0 : 0.08 * progress(f, aha - 8, aha)}
          lean={on ? 5 * Math.sin((f - aha) * 0.3) : 4 * Math.sin(f * 0.1)}
          face={on ? { look: [0, 0.1], brow: [0.55, 0.55], mouth: "grin", pupil: 1.12 } : { look: [0.5, 0.8], lid: [0.25, 0], brow: [0, 0.35], tilt: [-8, 6], mouth: "flat" }}
          hands={{ l: mixHandAt({ ...CROSSED, at: [0.12, 0.74, 0.55] }, UP.l, arms), r: mixHandAt(CHIN, UP.r, arms) }}
          feet={on && hop > 0.03 ? { l: [-0.32, 0.06, 0], r: [0.32, 0.06, 0] } : undefined}
        />
        {on ? (
          <group scale={0.8} position={[0, 0.1, -1.9]}>
            <Confetti f={f - aha} n={70} />
          </group>
        ) : null}
      </ShotCanvas>
    );
  }

  if (f < call) {
    // flickers, pops, and looks at you
    const g = f - sure;
    const POP = 9;
    const lit = g < POP ? [1, 0.2, 1, 0.9, 0.1, 0.8, 0.1, 1, 1][g] : 0;
    const dead = g >= POP ? 1 : 0;
    const turn = progress(g, POP + 3, POP + 9);
    const t = g / (call - sure);
    return (
      <ShotCanvas post={POST_FLAT}>
        <CameraRig position={plus([0, 1.42, lerp(6.5, 6.0, ease.smooth(t))], shake(g, POP, 0.07))} target={[0, 1.24, 0]} fov={FOV} />
        <RiddleLight radius={3} sun={lit > 0.5 ? 2.6 : 2.3} />
        <Backdrop f={f + 700} room={lit > 0.5 ? ROOMS.lit : ROOMS.night} />
        <Bulb
          lit={lit}
          dead={dead}
          squash={wobble(g, POP, 0.16, 5, 0.32)}
          lean={-7 * turn}
          face={
            g < POP
              ? { look: [0, 0.9], brow: [0.5, 0.5], tilt: [10, 10], mouth: "grin" }
              : turn < 0.5
                ? { look: [0, 0.9], brow: [0.4, 0.4], tilt: [18, 18], mouth: "small", pupil: 0.7 }
                : { look: [0.05, -0.05], lid: [0.42, 0.05], brow: [-0.25, 0.62], tilt: [-6, 10], mouth: "smirk" }
          }
          hands={{ l: mixHandAt(UP.l, HANDS_DOWN.l, progress(g, POP, POP + 8)), r: mixHandAt(UP.r, { ...CHIN, at: [0.3, 0.96, 0.6] }, progress(g, POP + 2, POP + 12)) }}
        />
        <Puff f={g} at={POP} position={[0, 1.95, 0.1]} n={12} r={0.75} size={0.15} />
        <SmokePuffs at={[0.3, 1.9, 0]} frame={f} amount={progress(g, POP + 4, POP + 12)} n={3} size={0.08} spread={0.1} />
      </ShotCanvas>
    );
  }

  const g = f - call;
  const t = g / (n - call);
  const bubble = progress(g, 0, 8, (x) => ease.back(x, 2.2));
  const poke = Math.max(0, Math.sin(g * 0.32));
  const wink = track(f, [[next + 8, 0], [next + 12, 1], [next + 24, 1], [next + 28, 0]]);
  return (
    <ShotCanvas post={POST_FLAT}>
      <CameraRig position={[lerp(-0.3, 0.1, ease.smooth(t)), 1.3, lerp(9.4, 8.9, ease.smooth(t))]} target={[0, 0.95, 0]} fov={FOV} />
      <RiddleLight radius={3.4} />
      <Backdrop f={f + 700} room={ROOMS.think} />
      <Bulb
        position={[0.6, 0, 0]}
        yaw={-12}
        lean={-4 - 2 * poke}
        squash={wobble(g, 0, 0.1, 6, 0.3) + 0.02 * Math.sin(g * 0.32)}
        crouch={0.03 + 0.02 * poke}
        face={{ look: wink > 0.3 || g > 46 ? [-0.1, 0] : [-0.8, 0.05], lid: [blink(f, 80, 20), Math.max(blink(f, 80, 20), wink)], brow: [0.3, 0.3 - 0.35 * wink], mouth: "grin" }}
        hands={{ l: { at: [-0.62 - 0.06 * poke, 1.08 + 0.06 * poke, 0.35], rot: [0, 0, 42], shape: "point", bend: [-0.05, -0.2, 0.1] }, r: { at: [0.6, 0.66, 0.28], rot: [0, 0, 95], shape: "fist", bend: [0.34, 0.06, 0] } }}
      />
      <CommentBubble f={g} position={[-0.7, 1.84 + 0.04 * Math.sin(g * 0.14), 0.3]} scale={0.74 * bubble * (1 + 0.05 * poke)} lean={4 + wobble(g, 4, 10, 8, 0.25)} />
    </ShotCanvas>
  );
};

registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Hook, shot_02: Setup, shot_03: Rule, shot_04: Question, shot_05: Doubt }} />);
