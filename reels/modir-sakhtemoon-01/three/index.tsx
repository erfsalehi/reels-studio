// مدیر ساختمون تویی · قسمت ۱ · آسانسورِ طبقه اول (Three.js comic toon route)
// Shared building, lobby, elevator, Telegram phone, stamp hand and recurring neighbours live in src/three/building.tsx.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BUILDING_COLORS,
  CameraRig,
  clamp01,
  ComicRays,
  DocumentProp,
  DuskLights,
  ease,
  ElevatorHallway,
  EvidenceMarker,
  Flat,
  geo,
  HajAgha,
  HAND_POSES,
  idlePose,
  layerPose,
  lerp,
  Lobby,
  LobbyDeskEdge,
  ManagerStampHand,
  mixHand,
  mixPose,
  Mohandes,
  progress,
  REST,
  rng,
  RolledBill,
  Scales,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  Sky,
  SmokePuffs,
  Spark,
  Subject,
  TelegramPhone,
  Toon,
  track,
  wobble,
  WOOD,
  YasFacade,
  type ChatBubble,
  type Expression,
  type Pose,
  type PostOptions,
  type Vec3,
} from "../../../src/three";
import { useFontsReady } from "../../../src/compositor/fonts";
import timingJson from "../timing.json";
import captionsJson from "../audio/captions.json";
import type { Timing } from "../../../src/schema/timing";

const timing = timingJson as Timing;
const words = captionsJson as { text: string; start: number; end: number }[];
const D = Math.PI / 180;
setToonLook({ shading: "comic", outline: 1, ink: "#14101A" });
const POST: PostOptions = { ssaa: 2, ao: false, dof: false, bloom: false, grade: { vignette: 0.3, saturation: 1.08, contrast: 0.06 } };
const POST_ROOM: PostOptions = { ...POST, dof: { aperture: 16, maxBlur: 5, foreground: false } };

/** Shot-local frame at which the k-th word of a beat starts (0-based inside the beat). */
const wordAt = (shot: number, k: number) => {
  const b = timing.beats[shot - 1];
  if (!b.words) throw new Error(`beat ${b.id} has no words`);
  return Math.round(words[b.words[0] + k].start * 30) - b.start_frame;
};

/** Mouth chatter driven by spoken words in captions.json. */
const talk = (shot: number, f: number, brow: number): Expression => {
  const t = (timing.beats[shot - 1].start_frame + f) / 30;
  let v = 0;
  for (const w of words) if (t > w.start - 0.05 && t < w.end + 0.08) v = Math.max(v, Math.min(1, (t - w.start + 0.05) / 0.06, (w.end + 0.08 - t) / 0.08));
  return { mouth: v * (0.5 + 0.5 * Math.abs(Math.sin(t * 22))), brow };
};

const shake = (f: number, at: number, amp: number, decay = 4.5): Vec3 =>
  f < at ? [0, 0, 0] : [Math.sin((f - at) * 2.9) * amp * Math.exp(-(f - at) / decay), Math.cos((f - at) * 3.7) * amp * Math.exp(-(f - at) / decay), 0];
const plus = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const toward = (p: Pose, q: Partial<Pose>, t: number): Pose => mixPose(p, { ...p, ...q }, t);

// ---------------------------------------------------------------- shared lights & lobby wrapper
const LobbyLight: React.FC<{ radius?: number }> = ({ radius = 5.5 }) => (
  <>
    <Sky top="#1D6A63" horizon="#2A847A" sunDir={[0, -1, 0]} sunSize={0.001} />
    <DuskLights sunDir={[-0.5, 1.0, 0.85]} sunColor="#FFF5E4" sunIntensity={2.5} sky="#CDE4EC" groundColor="#C6A87C" fill={1.2} focus={[0, 0.9, 0]} radius={radius} />
  </>
);

type Cam = { p: Vec3; q: Vec3; fov?: number; roll?: number };
const LobbyShot: React.FC<{ cam: Cam; desk?: boolean; children: React.ReactNode }> = ({ cam, desk = true, children }) => (
  <ShotCanvas post={POST_ROOM}>
    <CameraRig position={cam.p} target={cam.q} fov={cam.fov ?? 38} roll={cam.roll ?? 0} />
    <LobbyLight />
    <Lobby />
    {children}
    {desk ? <LobbyDeskEdge position={cam.p} target={cam.q} fov={cam.fov ?? 38} /> : null}
  </ShotCanvas>
);

// ---------------------------------------------------------------- shot_01 · hook: broken elevator + Haj Agha tapes red X
const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const boom = wordAt(1, 3); // «سوخت!»
  const cut = wordAt(1, 7) - 4; // «ولی»
  const tapeAt = wordAt(1, 10); // «دکمه‌ش»
  const doneAt = wordAt(1, 13); // «زد!»

  if (f < cut) {
    const t = ease.smooth(f / cut);
    const sparkBurst = f >= boom - 2 && f < boom + 22;
    const r = rng(Math.floor(f / 2) * 19 + 7);
    const hajIdle = layerPose(idlePose(f, 44), {
      spine: [4, -18, 0],
      head: [0, -24, 0],
      armL: { root: [-16, 0, 26], mid: 65 },
      armR: { root: [-16, 0, -26], mid: 65 },
    });
    return (
      <ShotCanvas post={POST}>
        <CameraRig
          position={plus([lerp(0.18, 0.28, t), lerp(1.52, 1.48, t), lerp(6.15, 5.45, t)], shake(f, boom, 0.08, 6))}
          target={plus([0.12, 1.28, 0.2], shake(f, boom, 0.04, 6))}
          fov={38}
        />
        <LobbyLight radius={6.5} />
        <ElevatorHallway display="خراب" alert outOfOrder tapeX={0} />
        <Subject k={0}>
          <HajAgha bill position={[0.72, 0, 0.85]} yaw={-28} pose={hajIdle} expr={{ mouth: f >= boom ? 0.35 : 0, brow: 18 }} />
        </Subject>
        <SmokePuffs at={[-0.35, 2.35, 0.25]} frame={f} amount={progress(f, boom - 2, boom + 8)} size={0.14} spread={0.65} n={9} color="#8E92A8" />
        {(sparkBurst || f % 7 < 3) &&
          [-0.55, 0.15, 0.92].map((x, i) => (
            <Spark key={i} position={[x, i === 2 ? 1.35 : 2.55, 0.25]} size={(sparkBurst ? 0.22 : 0.1) + r() * 0.14} spin={r() * 4} />
          ))}
      </ShotCanvas>
    );
  }

  // Cut 2: tighter on Haj Agha slapping the red X over the elevator call button, then crossing arms smugly
  const g = f - cut;
  const t = ease.smooth(g / (n - cut));
  const tape = progress(f, tapeAt - 2, doneAt + 3, ease.out);
  const cross = progress(f, doneAt + 5, doneAt + 14, ease.back);
  const slapPose = toward(
    layerPose(idlePose(f, 38), {
      spine: [8, 22, 0],
      head: [-4, 18, 0],
      armR: { root: [-76 + 18 * Math.sin(tape * Math.PI * 2), -14, -22], mid: 34 },
      armL: { root: [-28, 0, 26], mid: 56 },
    }),
    {
      spine: [-4, -8, 0],
      head: [-6, -6, 6],
      armL: { root: [-32, -46, 22], mid: 102 },
      armR: { root: [-34, 46, -22], mid: 102 },
    },
    cross,
  );
  return (
    <ShotCanvas post={POST}>
      <CameraRig
        position={plus([lerp(0.85, 0.72, t), lerp(1.46, 1.4, t), lerp(3.95, 3.55, t)], shake(f, doneAt, 0.04, 5))}
        target={[0.64, 1.15, 0.25]}
        fov={36}
      />
      <LobbyLight radius={5} />
      <ElevatorHallway display="خراب" alert outOfOrder tapeX={tape} />
      <Subject k={0}>
        <HajAgha
          position={[0.55, 0, 0.92]}
          yaw={lerp(-140, -18, cross)}
          pose={slapPose}
          expr={{ mouth: 0, brow: 16 }}
          hands={{ R: { pose: cross > 0.4 ? HAND_POSES.fist : HAND_POSES.flat } }}
        />
      </Subject>
      <SmokePuffs at={[-0.35, 2.3, 0.25]} frame={f} amount={0.75} size={0.12} spread={0.55} n={7} color="#8E92A8" />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_02 · claim: Yas Telegram group blows up
const TG_MESSAGES: ChatBubble[] = [
  { sender: "واحد ۵ · مهندس", text: "آسانسور سوخت!! ۳۰ میلیون\nنفری ۶ میلیون بزنید!", color: "#D63A2E", side: "left" },
  { sender: "واحد ۵ · مهندس", text: "حاج‌آقا نوبت واحد ۱ شد\nهمین الان کارت‌به‌کارت کن!", color: "#1E5BD8", side: "left" },
  { sender: "واحد ۱ · حاج‌آقا", text: "عمراً!! من با پله میرم\nیه ریال هم نمی‌دم! ❌", color: "#B86A22", side: "right" },
];

const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const m1 = wordAt(2, 5); // «منفجر»
  const m2 = wordAt(2, 7); // «واحد»
  const m3 = wordAt(2, 11); // «حاج‌آقا»
  const slam = wordAt(2, 13); // «عمراً!»
  const shown = f >= m3 ? 3 : f >= m2 ? 2 : 1;
  const popScale = 1 + 0.05 * Math.exp(-Math.max(0, f - (shown === 3 ? m3 : shown === 2 ? m2 : m1)) / 4) * (f >= m1 ? 1 : 0);
  const bump = plus(plus(shake(f, m1, 0.05, 5), shake(f, m2, 0.04, 5)), shake(f, slam, 0.07, 6));
  const t = ease.smooth(f / n);
  return (
    <ShotCanvas post={POST}>
      <CameraRig
        position={plus([lerp(-0.2, 0.14, t), lerp(0.18, 0.1, t), lerp(4.75, 4.35, t)], bump)}
        target={[0, 0.14, 0]}
        fov={36}
      />
      <Sky top="#15264A" horizon="#1D4E78" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[-0.4, 0.9, 1.0]} sunColor="#FFF5E6" sunIntensity={2.4} sky="#9BD7FF" groundColor="#1B3C66" fill={1.25} focus={[0, 0, 0]} radius={4} />
      <ComicRays f={f} at={[0, 0, -14]} a="#183A63" b="#215285" n={16} speed={0.008} />
      <Subject k={0}>
        <TelegramPhone
          id="ep01"
          messages={TG_MESSAGES}
          shown={shown}
          position={[0, -0.05 + 0.04 * Math.sin(f * 0.16), 0]}
          rotation={[0.04 * Math.sin(f * 0.12), lerp(-0.18, 0.14, t) + wobble(f, m3, 0.18, 6, 0.4), wobble(f, slam, 0.12, 6, 0.45)]}
          scale={1.06 * popScale}
        />
      </Subject>
      {f >= m1 && f < m1 + 14 ? <Spark position={[0.72, 0.68, 0.2]} size={0.28 * (1 - (f - m1) / 14)} spin={f * 0.3} /> : null}
      {f >= slam && f < slam + 14 ? <Spark position={[-0.74, -0.35, 0.2]} size={0.32 * (1 - (f - slam) / 14)} spin={-f * 0.3} color="#FF6B5B" /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_03 · title: Yas Building exterior → green stamp slam
const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const hit1 = wordAt(3, 4); // «مدیر»
  const hit2 = wordAt(3, 6); // «تویی!»
  const cut = hit1 - 9;

  if (f < cut) {
    const t = ease.smooth(f / cut);
    return (
      <ShotCanvas post={POST}>
        <CameraRig position={[lerp(-1.5, 0.9, t), lerp(4.6, 6.2, t), lerp(18.8, 16.8, t)]} target={[0, lerp(5.4, 5.8, t), 0]} fov={38} />
        <Sky top="#1C295B" horizon="#5C6EB5" ground="#2B324D" sunDir={[0.4, 0.15, -1]} sunColor="#FFCC88" sunSize={0.04} />
        <DuskLights sunDir={[-0.5, 0.85, 0.85]} sunColor="#FFEBD0" sunIntensity={2.4} sky="#A2B5FF" groundColor="#4E587A" fill={1.15} focus={[0, 5, 0]} radius={12} />
        <Toon geometry={geo.plane(60, 60)} color="#49506B" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
        <Toon geometry={geo.rbox(14, 0.16, 4.2, 0.03)} color="#CFC8BE" position={[0, 0.08, 3.2]} outline={0.015} />
        <Subject k={0}>
          <YasFacade f={f} alertFloors={[1, 5]} />
        </Subject>
      </ShotCanvas>
    );
  }

  const g = f - cut;
  const h1 = hit1 - cut;
  const h2 = hit2 - cut;
  const up = track(g, [
    [0, 0.95],
    [h1 - 5, 1, ease.in],
    [h1, 0, ease.out],
    [h1 + 5, 0.35, ease.out],
    [h2 - 6, 0.78, ease.in],
    [h2, 0, ease.out],
    [h2 + 6, 0],
    [h2 + 16, 0.62, ease.out],
  ]);
  const stamped = g >= h1;
  const bang = plus(shake(g, h1, 0.025, 5), shake(g, h2, 0.022, 5));
  return (
    <ShotCanvas post={{ ...POST_ROOM, dof: { aperture: 8, maxBlur: 6, foreground: false } }}>
      <CameraRig position={plus([0.08, 0.62, lerp(1.58, 1.4, g / (n - cut))], bang)} target={plus([0.02, 0.06, 0.05], bang)} fov={38} />
      <LobbyLight radius={2.2} />
      <ComicRays f={g * 1.4} at={[0, 0.1, -6]} a="#124944" b="#1E7B72" n={16} />
      <Toon geometry={geo.rbox(3.2, 0.08, 1.6, 0.02)} color={WOOD.mid} position={[0, -0.04, 0.35]} outline={0.014} />
      <Subject k={0}>
        <ManagerStampHand up={up} stamped={stamped} />
      </Subject>
      {[h1, h2].map((at) => {
        const t = (g - at) / 8;
        if (t <= 0 || t >= 1) return null;
        return Array.from({ length: 10 }, (_, i) => {
          const ang = (i / 10) * Math.PI * 2;
          const d = 0.22 + 0.18 * ease.out(t);
          return (
            <Flat
              key={`${at}:${i}`}
              geometry={geo.capsule(0.011, 0.075)}
              color="#FFD23F"
              position={[Math.cos(ang) * d, 0.06 + Math.abs(Math.sin(ang)) * 0.05, 0.1 + Math.sin(ang) * d * 0.75]}
              rotation={[0, -ang, Math.PI / 2 - 0.4]}
              scale={1 - t}
            />
          );
        });
      })}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_04 · the three clues
/** Chunky comic broken elevator motor gear for Clue 1. */
const BrokenGear: React.FC<{ f: number; position?: Vec3 }> = ({ f, position = [0.68, 0.32, 0.1] }) => (
  <group position={position} rotation={[0.25, f * 0.03, 0]}>
    <Toon geometry={geo.cyl(0.28, 0.28, 0.12, 24)} color="#7D8B9F" rotation={[Math.PI / 2, 0, 0]} outline={0.012} />
    <Toon geometry={geo.cyl(0.11, 0.11, 0.15, 16)} color="#2B3145" rotation={[Math.PI / 2, 0, 0]} outline={0.01} />
    {Array.from({ length: 8 }, (_, i) => (
      <group key={i} rotation={[0, 0, (i / 8) * Math.PI * 2]}>
        <Toon geometry={geo.rbox(0.09, 0.12, 0.11, 0.01)} color="#96A4BA" position={[0, 0.3, 0]} outline={0.01} />
      </group>
    ))}
    <SmokePuffs at={[0, 0.25, 0.06]} frame={f} amount={0.85} size={0.08} spread={0.22} n={6} color="#8E92A8" />
  </group>
);

/** Miniature 5-floor shared elevator shaft cutaway for Clue 2. */
const MiniShaft: React.FC<{ f: number; position?: Vec3 }> = ({ f, position = [0.68, 0, 0.1] }) => (
  <group position={position} rotation={[0, -0.35 + 0.12 * Math.sin(f * 0.08), 0]}>
    <Toon geometry={geo.rbox(0.54, 1.38, 0.44, 0.03)} color={BUILDING_COLORS.stone} position={[0, 0.69, 0]} outline={0.014} />
    {/* glowing emerald elevator shaft running through all 5 floors */}
    <Flat geometry={geo.plane(0.2, 1.24)} color="#2AD6A8" position={[0, 0.69, 0.226]} />
    {[0, 1, 2, 3, 4].map((fl) => (
      <Flat key={fl} geometry={geo.plane(0.46, 0.02)} color="#14101A" position={[0, 0.14 + fl * 0.26, 0.228]} />
    ))}
    {/* little moving cabin inside the shaft */}
    <Toon geometry={geo.rbox(0.16, 0.2, 0.06, 0.01)} color="#FFD23F" position={[0, 0.25 + 0.85 * (0.5 + 0.5 * Math.sin(f * 0.11)), 0.24]} outline={0.008} />
  </group>
);

/** Ghost exemption seal for Clue 3: appears on «معافیتی», vanishes in white comic puffs on «نیست!». */
const GhostExemption: React.FC<{ empty: number; show: number; gone: number; f: number }> = ({ empty, show, gone, f }) => {
  const s = show * (1 - gone);
  const dash = s > 0.75 ? 0.001 : empty + 0.001;
  return (
    <group position={[0.02, 0.42, 0.14]}>
      {/* dashed empty rectangle on the minutes sheet */}
      {[-0.22, 0.22].map((y) =>
        Array.from({ length: 5 }, (_, i) => (
          <Flat key={`h${y}:${i}`} geometry={geo.rbox(0.08, 0.022, 0.006, 0.002)} color="#E84A3C" position={[(i - 2) * 0.14, y, 0]} scale={[dash, dash, 1]} />
        )),
      )}
      {[-0.32, 0.32].map((x) =>
        Array.from({ length: 3 }, (_, i) => (
          <Flat key={`v${x}:${i}`} geometry={geo.rbox(0.022, 0.08, 0.006, 0.002)} color="#E84A3C" position={[x, (i - 1) * 0.14, 0]} scale={[dash, dash, 1]} />
        )),
      )}
      {s > 0.01 ? (
        <group scale={s * (1 + 0.04 * Math.sin(f * 0.4))} position={[0, 0, 0.025]}>
          <Toon geometry={geo.rbox(0.68, 0.38, 0.03, 0.015)} color="#2AD6A8" outline={0.012} />
          <Flat geometry={geo.plane(0.56, 0.24)} color="#143D39" position={[0, 0, 0.018]} />
        </group>
      ) : null}
    </group>
  );
};

const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const c2 = wordAt(4, 9) - 4; // «نکته‌ی دو»
  const c3 = wordAt(4, 17) - 4; // «نکته‌ی سه»
  const cuts = [0, c2, c3, n];
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[c]) / (cuts[c + 1] - cuts[c]);
  const pop = (word: number, idx: number) => (c === idx ? progress(f, wordAt(4, word) - 2, wordAt(4, word) + 7, (x) => ease.back(x, 2.2)) : 1);

  const showEx = wordAt(4, 23); // «معافیتی»
  const gone = wordAt(4, 27); // «نیست!»
  const puff = (f - gone - 1) / 13;

  const cams: Cam[] = [
    { p: [lerp(-0.18, 0.14, t), lerp(1.32, 1.24, t), lerp(4.65, 4.25, t)], q: [0.02, 0.64, 0.1] },
    { p: [lerp(0.18, -0.1, t), lerp(1.32, 1.24, t), lerp(4.65, 4.25, t)], q: [0.02, 0.64, 0.1] },
    { p: plus([lerp(-0.14, 0.1, t), lerp(1.26, 1.18, t), lerp(4.35, 3.95, t)], shake(f, gone, 0.035, 5)), q: [0.0, 0.64, 0.1] },
  ];

  return (
    <ShotCanvas post={POST}>
      <CameraRig position={cams[c].p} target={cams[c].q} fov={36} />
      <Sky top="#143C38" horizon="#1E6A63" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[-0.45, 1.0, 0.9]} sunColor="#FFF5E2" sunIntensity={2.5} sky="#BFE8E2" groundColor="#8E6C47" fill={1.2} focus={[0, 0.6, 0]} radius={5} />
      <ComicRays f={f * 0.5} at={[0, 1.2, -12]} a={c === 2 ? "#1F1A4B" : "#154944"} b={c === 2 ? "#2D266A" : "#1D615A"} n={16} />
      {/* lobby evidence table */}
      <Toon geometry={geo.rbox(6, 0.14, 3.2, 0.03)} color={WOOD.mid} position={[0, -0.07, 0]} outline={0.016} />
      <Flat geometry={geo.plane(6, 0.06)} color={WOOD.light} position={[0, 0.006, 1.5]} rotation={[-Math.PI / 2, 0, 0]} />

      {c === 0 ? (
        <Subject k={0}>
          <DocumentProp
            id="invoice"
            header="فاکتور تعمیرکار"
            headerColor="#E84A3C"
            lines={["تعمیر موتور آسانسور", "ساختمون یاس", "۳۰ میلیون تومان"]}
            badge={{ text: "فوری!", color: "#E84A3C" }}
            position={[-0.18, 0.68, -0.05]}
            rotation={[-0.08, 0.08, 0.02]}
            scale={0.82}
          />
          <BrokenGear f={f} position={[0.56, 0.4, 0.28]} />
          <EvidenceMarker digit="۱" position={[-0.36, 0, 0.68]} yaw={14} size={0.31} pop={pop(0, 0)} />
        </Subject>
      ) : null}

      {c === 1 ? (
        <Subject k={0}>
          <DocumentProp
            id="deed"
            header="سند تفکیکی یاس"
            headerColor="#1D6A63"
            lines={["آسانسور و راهرو", "پشت‌بام و لابی", "جزو مشاعات است"]}
            badge={{ text: "مشاعات ✓", color: "#1D6A63" }}
            position={[-0.18, 0.68, -0.05]}
            rotation={[-0.08, 0.06, -0.02]}
            scale={0.82}
          />
          <MiniShaft f={f} position={[0.56, 0, 0.22]} />
          <EvidenceMarker digit="۲" position={[-0.36, 0, 0.68]} yaw={12} size={0.31} pop={pop(9, 1)} />
        </Subject>
      ) : null}

      {c === 2 ? (
        <Subject k={0}>
          <DocumentProp
            id="minutes"
            header="صورت‌جلسه‌ی ساختمون"
            headerColor="#24375E"
            lines={["بند معافیت طبقه‌ی ۱:", "…………………"]}
            position={[0.12, 0.68, -0.05]}
            rotation={[-0.06, -0.04, 0]}
            scale={0.86}
          />
          <group position={[0.1, 0.04, 0]} scale={0.86}>
            <GhostExemption
              f={f}
              empty={progress(f, wordAt(4, 17) + 3, wordAt(4, 17) + 12, (x) => ease.back(x))}
              show={progress(f, showEx - 2, showEx + 8, (x) => ease.back(x))}
              gone={progress(f, gone, gone + 4, ease.in)}
            />
          </group>
          <EvidenceMarker digit="۳" position={[-0.36, 0, 0.68]} yaw={16} size={0.31} pop={pop(17, 2)} />
          {puff > 0 && puff < 0.88
            ? Array.from({ length: 10 }, (_, i) => {
                const a = (i / 10) * Math.PI * 2;
                const d = 0.2 + 0.42 * ease.out(puff);
                return (
                  <Toon
                    key={i}
                    geometry={geo.sphere(1, 16)}
                    color="#FFFFFF"
                    castShadow={false}
                    outline={0.01}
                    position={[0.06 + Math.cos(a) * d, 0.44 + Math.sin(a) * d * 0.72, 0.26]}
                    scale={(i % 2 ? 0.1 : 0.15) * (1 - puff / 0.88) + 0.001}
                  />
                );
              })
            : null}
        </Subject>
      ) : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_05 · side1: Haj Agha rants at your lobby desk
const hajRant = (f: number): Pose => {
  const beat = Math.sin(f * 0.44);
  return layerPose(idlePose(f, 34), {
    spine: [18 + 6 * beat, 8, 0],
    head: [-14, -4, 3 * Math.sin(f * 0.32)],
    legL: { root: [-16, 0, 4], mid: 14 },
    legR: { root: [8, 0, -6], mid: 12 },
    armR: { root: [-96 + 26 * beat, 0, -18], mid: 60 - 28 * beat },
    armL: { root: [-32, 0, 34 + 10 * Math.sin(f * 0.36)], mid: 66 },
  });
};

const Shot05: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(5, 9) - 3; // «با پله»
  if (f < cut) {
    const chest = progress(f, wordAt(5, 2) - 2, wordAt(5, 2) + 5) * (1 - progress(f, cut - 7, cut));
    const pose = toward(hajRant(f), { armL: { root: [-26, -46, 18], mid: 102 } }, chest);
    return (
      <LobbyShot cam={{ p: [-0.08, 1.85, lerp(4.75, 4.3, f / cut)], q: [0, 0.88, 0] }}>
        <Subject k={0}>
          <HajAgha bill position={[0, 0, lerp(-0.65, 0, progress(f, 0, 9, ease.out))]} yaw={4} pose={pose} expr={talk(5, f, 24)} hands={{ L: { pose: HAND_POSES.flat } }} />
        </Subject>
      </LobbyShot>
    );
  }
  const g = f - cut;
  const pointBack = progress(g, 0, 7, ease.back);
  const pose = toward(hajRant(f), { armL: { root: [-58, 22, 64], mid: 34 }, head: [-12, -8, 6] }, pointBack);
  return (
    <LobbyShot cam={{ p: [0.06, 1.8, lerp(3.45, 3.18, g / (n - cut))], q: [-0.08, 1.15, 0] }} desk={false}>
      <Subject k={0}>
        <HajAgha bill yaw={-4} pose={pose} expr={talk(5, f, 26)} hands={{ L: { pose: HAND_POSES.point } }} />
      </Subject>
    </LobbyShot>
  );
};

// ---------------------------------------------------------------- shot_06 · side2: Mohandes lectures → two-shot Haj Agha stunned
const mohandesLecture = (f: number): Pose => {
  const beat = Math.sin(f * 0.4);
  return layerPose(idlePose(f, 36), {
    spine: [12 + 4 * beat, -6, 0],
    head: [-8, 4, 2 * Math.sin(f * 0.28)],
    armR: { root: [-84 + 20 * beat, 0, -24], mid: 44 - 16 * beat },
    armL: { root: [-24, 0, 22], mid: 56 },
  });
};

const Shot06: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(6, 8) - 3; // «فردا»
  if (f < cut) {
    const up = progress(f, wordAt(6, 6) - 2, wordAt(6, 7) + 4, ease.back); // «برده بالا!»
    const pose = toward(mohandesLecture(f), { armR: { root: [-134, 0, -14], mid: 14 }, head: [-14, 0, 0] }, up);
    return (
      <LobbyShot cam={{ p: [0.08, 1.88, lerp(4.65, 4.15, f / cut)], q: [0, 0.94, 0] }}>
        <Subject k={0}>
          <Mohandes position={[0, 0, lerp(-0.55, 0, progress(f, 0, 8, ease.out))]} yaw={-4} pose={pose} expr={talk(6, f, 16)} hands={{ R: { pose: HAND_POSES.point } }} />
        </Subject>
      </LobbyShot>
    );
  }
  const g = f - cut;
  const t = g / (n - cut);
  const punch = wordAt(6, 10) - cut; // «می‌گی»
  const point = progress(g, punch - 4, punch + 5, (x) => ease.back(x));
  const mPose = toward(mohandesLecture(f), { armL: { root: [-68, 0, 72], mid: 24 }, head: [0, 22, -3], spine: [6, 12, 6] }, point);

  const shock = progress(g, punch + 3, punch + 11);
  const fell = g - (punch + 11);
  const dropped = fell >= 0;
  const drop = clamp01(fell / 7);
  const hop = fell > 7 && fell < 14 ? Math.sin(((fell - 7) / 7) * Math.PI) : 0;
  const hPose = toward(
    layerPose(idlePose(f), { head: [0, -34, 0], spine: [0, -10, 0], armR: { root: [12, 40, -28], mid: 82 } }),
    { armL: { root: [6, 0, 12], mid: 10 }, armR: { root: [6, 0, -12], mid: 10 }, spine: [-8, -18, 0], head: [-4, -22, 0] },
    shock,
  );

  return (
    <LobbyShot cam={{ p: [0.06, 1.88, lerp(6.25, 5.95, t)], q: [0.04, 0.8, 0] }}>
      <Subject k={0}>
        <Mohandes position={[-0.56, 0, 0.08]} yaw={18} pose={mPose} expr={talk(6, f, 14)} hands={{ L: { pose: mixHand(HAND_POSES.relaxed, HAND_POSES.point, clamp01(point)) } }} />
      </Subject>
      <Subject k={1}>
        <HajAgha bill={!dropped} position={[0.62, 0, -0.15]} yaw={-18} pose={hPose} expr={{ mouth: shock * 1.05, brow: 16 - 44 * shock }} hands={{ L: { pose: HAND_POSES.open } }} />
      </Subject>
      {dropped ? (
        <group position={[0.38 - 0.08 * drop, 0.06 + 0.56 * (1 - drop * drop) + 0.1 * hop, 0.08 + 0.06 * drop]} rotation={[1.3 * drop, 0, 1.15 * drop]}>
          <RolledBill position={[0, 0, 0]} rotation={[0, 0, 0]} />
        </group>
      ) : null}
    </LobbyShot>
  );
};

// ---------------------------------------------------------------- shot_07 · vote: both neighbours on the giant scales
const Shot07: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const a = wordAt(7, 3); // «حاج‌آقا معافه»
  const b = wordAt(7, 5); // «باید کامل بده»
  const c3 = wordAt(7, 8); // «یا نصفش»
  const say = wordAt(7, 10); // «کامنت کن»

  const base = track(f, [
    [0, 0],
    [a - 3, 0, (x) => ease.back(x, 2)],
    [a + 12, 17],
    [b - 3, 16, (x) => ease.back(x, 2)],
    [b + 13, -17],
    [c3 - 2, -16, (x) => ease.back(x, 2.3)],
    [c3 + 14, 0],
  ]);
  const tilt = base + (f < a ? 4 * Math.sin(f * 0.2) : 0) + (f > c3 + 12 ? 10 * Math.sin((f - c3 - 12) * 0.13) : 0);
  const gasp = Math.abs(Math.cos(f * 0.14));
  const sway = 18 * Math.sin(f * 0.35);
  const sink = clamp01(tilt / 12);
  const rise = clamp01(-tilt / 12);

  const hajPose = layerPose(idlePose(f, 26), {
    armL: { root: [-28, 0, 32 + sway], mid: 52 },
    armR: { root: [-34, 0, -24 + sway], mid: 60 },
    spine: [2 + 10 * sink, 0, sway * 0.45 - tilt * 0.35],
    hipsY: -0.04,
    legL: { root: [-10, 0, 6], mid: 18 },
    legR: { root: [-10, 0, -6], mid: 18 },
  });
  const mohPose = layerPose(idlePose(f, 28), {
    armL: { root: [-30, 0, 28 - sway], mid: 54 },
    armR: { root: [-36, 0, -26 - sway], mid: 56 },
    spine: [2 + 10 * rise, 0, -sway * 0.4 - tilt * 0.35],
    hipsY: -0.04,
    legL: { root: [-10, 0, 6], mid: 18 },
    legR: { root: [-10, 0, -6], mid: 18 },
  });

  const cuts = [0, b - 4, c3 - 4, say - 3, n];
  const k = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[k]) / (cuts[k + 1] - cuts[k]);
  const cams: Cam[] = [
    { p: [lerp(-0.55, -0.18, t), 1.9, lerp(9.6, 9.3, t)], q: [0, 2.05, 0] },
    { p: [lerp(0.75, 0.45, t), 1.75, lerp(9.35, 9.15, t)], q: [0, 2.05, 0] },
    { p: [0, 2.0, lerp(9.55, 9.35, t)], q: [0, 2.05, 0] },
    { p: [lerp(0.45, -0.35, t), 1.85, lerp(9.35, 9.15, t)], q: [0, 2.05, 0] },
  ];

  return (
    <ShotCanvas post={POST}>
      <CameraRig position={cams[k].p} target={cams[k].q} fov={38} />
      <Sky top="#142C3D" horizon="#1D4B58" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[-0.5, 1, 0.85]} sunColor="#FFF6E4" sunIntensity={2.5} sky="#9ED9D5" groundColor="#2E5F64" fill={1.18} focus={[0, 1.4, 0]} radius={5} />
      <ComicRays f={f * 0.6} at={[0, 2.2, -16]} a="#153B45" b="#1E5561" />
      <Flat geometry={geo.plane(80, 60)} color="#102C35" rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.21, 0]} />
      <Flat geometry={geo.cyl(3.0, 3.0, 0.2, 72)} color="#1D6A63" position={[0, -0.1, 0]} />
      <Subject k={0}>
        <Scales
          tilt={tilt}
          height={2.9}
          arm={0.98}
          drop={1.94}
          pan={0.58}
          left={
            <group scale={1.05} position={[0, 0.04, 0]}>
              <HajAgha bill pose={hajPose} yaw={14} expr={{ mouth: 0.15 + 0.35 * gasp + 0.6 * sink, brow: 16 - 40 * sink }} hands={{ L: { pose: HAND_POSES.open } }} />
            </group>
          }
          right={
            <group scale={1.03} position={[0, 0.04, 0]}>
              <Mohandes pose={mohPose} yaw={-14} expr={{ mouth: 0.1 + 0.3 * gasp + 0.6 * rise, brow: 10 - 32 * rise }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
            </group>
          }
        />
      </Subject>
    </ShotCanvas>
  );
};

/** Persian canvas textures (signs, Telegram, documents, evidence markers) wait for Vazirmatn. */
const withFont = (Shot: React.FC): React.FC => {
  const Ready: React.FC = () => (useFontsReady(["Vazirmatn"]) ? <Shot /> : null);
  return Ready;
};

const SHOTS = {
  shot_01: withFont(Shot01),
  shot_02: withFont(Shot02),
  shot_03: withFont(Shot03),
  shot_04: withFont(Shot04),
  shot_05: withFont(Shot05),
  shot_06: withFont(Shot06),
  shot_07: Shot07,
};
registerRoot(() => <ShotCompositions timing={timing} shots={SHOTS} />);
