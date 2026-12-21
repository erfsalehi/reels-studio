// مدیر ساختمون تویی · قسمت ۲ · شارژِ واحدِ خالی (Three.js comic toon route)
// Shared building, lobby, mailboxes, Telegram phone, stamp hand and recurring neighbours live in src/three/building.tsx.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Arash,
  CameraRig,
  ChargeEnvelope,
  clamp01,
  ComicRays,
  DocumentProp,
  DuskLights,
  ease,
  ElectricMeter,
  EvidenceMarker,
  Flat,
  geo,
  HajAgha,
  HAND_POSES,
  idlePose,
  KhanomSharifi,
  layerPose,
  lerp,
  Lobby,
  LobbyDeskEdge,
  mailboxAt,
  MailboxWall,
  ManagerStampHand,
  MiniShaft,
  mixPose,
  progress,
  RecapBoard,
  rng,
  Scales,
  setToonLook,
  ShotCanvas,
  ShotCompositions,
  Sky,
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

// ---------------------------------------------------------------- shot_01 · recap: last episode's three answers, the stamp lands on B
const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const ans = wordAt(1, 9); // «B:»
  const t = ease.smooth(f / n);
  const shock = progress(f, ans, ans + 8, (x) => ease.back(x));
  const smug = layerPose(idlePose(f, 38), {
    spine: [-4, -8, 0],
    head: [-6, -6, 6 + 3 * Math.sin(f * 0.3)],
    armL: { root: [-32, -46, 22], mid: 102 },
    armR: { root: [-34, 46, -22], mid: 102 },
  });
  const pose = toward(smug, { armL: { root: [6, 0, 12], mid: 10 }, armR: { root: [6, 0, -12], mid: 10 }, spine: [-8, 14, 0], head: [-4, 30, 0] }, shock);
  return (
    <LobbyShot desk={false} cam={{ p: plus([lerp(0.2, 0.08, t), 1.5, lerp(4.75, 4.4, t)], shake(f, ans, 0.05, 5)), q: [0.06, 1.2, 0] }}>
      <Subject k={0}>
        <RecapBoard
          id="ep02"
          title="قسمت قبل · آسانسور"
          answerText={f >= ans ? "B · باید کامل بده" : "A  ·  B  ·  C"}
          stamped={f >= ans}
          position={[-0.26, 1.42, -0.3]}
          scale={0.56 + 0.04 * progress(f, ans - 2, ans + 5, (x) => ease.back(x))}
        />
      </Subject>
      <Subject k={1}>
        <HajAgha position={[0.5, 0, 0.55]} yaw={lerp(-16, -34, shock)} pose={pose} expr={{ mouth: shock * 1.05, brow: 16 - 44 * shock }} hands={{ L: { pose: HAND_POSES.open } }} />
      </Subject>
      {f >= ans && f < ans + 12 ? <Spark position={[-0.26, 1.3, 0.2]} size={0.34 * (1 - (f - ans) / 12)} spin={f * 0.3} /> : null}
    </LobbyShot>
  );
};

// ---------------------------------------------------------------- shot_02 · hook: mailbox 2 bursts, six unpaid charge envelopes fly
const ENVELOPE_COLORS = ["#FBF8F0", "#FFE9A8", "#FFD0C8", "#CFEFE6", "#FBF8F0", "#FFE9A8"];
const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const boom = wordAt(2, 4); // «ترکید!»
  const t = ease.smooth(f / n);
  const swing = progress(f, boom - 1, boom + 7, (x) => ease.back(x, 2.4));
  const rattle = f < boom ? 0.09 * Math.sin(f * 1.9) * progress(f, 4, boom) : 0;
  const [bx, by, bz] = mailboxAt(2);
  const r = rng(41);
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={plus([lerp(-0.25, 0.12, t), lerp(1.45, 1.3, t), lerp(4.3, 4.9, t)], shake(f, boom, 0.09, 6))} target={plus([0, lerp(1.2, 0.95, t), 0], shake(f, boom, 0.04, 6))} fov={38} />
      <LobbyLight radius={5} />
      <Lobby />
      <Subject k={0}>
        <group scale={0.84}>
        <MailboxWall open={2} swing={swing} rattle={rattle} />
        {ENVELOPE_COLORS.map((color, i) => {
          const g = (f - boom - i * 2) / 44;
          const vx = (r() - 0.45) * 2.2;
          const vy = 1.2 + r() * 1.3;
          const vz = 0.5 + r() * 0.9;
          const spin = (r() - 0.5) * 9;
          if (g <= 0) return null;
          const y = by + vy * g - 3.4 * g * g;
          const floor = 0.03 + 0.012 * i;
          const landed = y <= floor;
          // time at which it reaches the floor, to freeze it there
          const gl = (vy + Math.sqrt(vy * vy + 4 * 3.4 * (by - floor))) / (2 * 3.4);
          const gg = landed ? gl : g;
          return (
            <ChargeEnvelope
              key={i}
              color={color}
              position={[bx + vx * gg, landed ? floor : y, bz + 0.1 + vz * gg]}
              rotation={landed ? [-Math.PI / 2, 0, spin] : [spin * g, spin * g * 0.6, spin * g * 0.8]}
              scale={1.5}
            />
          );
        })}
        </group>
      </Subject>
      {f >= boom && f < boom + 14 ? <Spark position={[bx, by, bz + 0.3]} size={0.5 * (1 - (f - boom) / 14)} spin={f * 0.4} /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_03 · claim: the owner's voice note in the building group
const TG_MESSAGES: ChatBubble[] = [
  { sender: "واحد ۲ · مالک (از خارج)", text: "🎤 ویس · ۰:۴۷\nمن که اصلاً ایران نیستم!", color: "#BE294B", side: "left" },
  { sender: "واحد ۴ · خانم شریفی", text: "پس شارژِ شش ماه چی؟!", color: "#7A2E6B", side: "right" },
  { sender: "واحد ۲ · مالک (از خارج)", text: "آب هم نخوردم\nهیچی نمی‌دم! ✋", color: "#BE294B", side: "left" },
];

const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const m1 = wordAt(3, 3); // «ویس»
  const m2 = wordAt(3, 5); // «آب»
  const m3 = wordAt(3, 8); // «هیچی»
  const slam = wordAt(3, 9); // «نمی‌دم!»
  const shown = f >= m3 ? 3 : f >= m2 ? 2 : 1;
  const last = shown === 3 ? m3 : shown === 2 ? m2 : m1;
  const popScale = 1 + 0.05 * Math.exp(-Math.max(0, f - last) / 4) * (f >= m1 ? 1 : 0);
  const bump = plus(plus(shake(f, m1, 0.05, 5), shake(f, m2, 0.04, 5)), shake(f, slam, 0.07, 6));
  const t = ease.smooth(f / n);
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={plus([lerp(-0.2, 0.14, t), lerp(0.18, 0.1, t), lerp(4.75, 4.35, t)], bump)} target={[0, 0.14, 0]} fov={36} />
      <Sky top="#15264A" horizon="#1D4E78" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[-0.4, 0.9, 1.0]} sunColor="#FFF5E6" sunIntensity={2.4} sky="#9BD7FF" groundColor="#1B3C66" fill={1.25} focus={[0, 0, 0]} radius={4} />
      <ComicRays f={f} at={[0, 0, -14]} a="#183A63" b="#215285" n={16} speed={0.008} />
      <Subject k={0}>
        <TelegramPhone
          id="ep02"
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

// ---------------------------------------------------------------- shot_04 · title: Yas Building with unit 2 picked out → green stamp slam
const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const hit1 = wordAt(4, 4); // «مدیر»
  const hit2 = wordAt(4, 6); // «تویی!»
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
          <YasFacade f={f} highlightFloor={2} />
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

// ---------------------------------------------------------------- shot_05 · the three clues
const Shot05: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const c2 = wordAt(5, 7) - 4; // «نکته‌ی دو»
  const c3 = wordAt(5, 16) - 4; // «نکته‌ی سه»
  const cuts = [0, c2, c3, n];
  const c = cuts.findIndex((x, i) => f >= x && f < cuts[i + 1]);
  const t = (f - cuts[c]) / (cuts[c + 1] - cuts[c]);
  const pop = (word: number, idx: number) => (c === idx ? progress(f, wordAt(5, word) - 2, wordAt(5, word) + 7, (x) => ease.back(x, 2.2)) : 1);
  const zero = wordAt(5, 6); // «صفره.»
  const nobody = wordAt(5, 24); // «صفر»
  const big = progress(f, nobody - 2, nobody + 7, (x) => ease.back(x, 2.4));

  const cams: Cam[] = [
    { p: plus([lerp(-0.18, 0.14, t), lerp(1.32, 1.24, t), lerp(4.65, 4.25, t)], shake(f, zero, 0.03, 5)), q: [0.02, 0.64, 0.1] },
    { p: [lerp(0.18, -0.1, t), lerp(1.32, 1.24, t), lerp(4.65, 4.25, t)], q: [0.02, 0.64, 0.1] },
    { p: plus([lerp(-0.14, 0.1, t), lerp(1.26, 1.18, t), lerp(4.35, 3.95, t)], shake(f, nobody, 0.04, 5)), q: [0.0, 0.64, 0.1] },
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
            id="ep02-meter"
            header="کنتور برق واحد ۲"
            headerColor="#B13B3E"
            lines={["شش ماه گذشته", "مصرف برق:", "صفر"]}
            position={[-0.2, 0.68, -0.05]}
            rotation={[-0.08, 0.08, 0.02]}
            scale={0.82}
          />
          <ElectricMeter position={[0.58, 0.46, 0.26]} rotation={[0, -0.3, 0]} scale={0.95 + 0.06 * progress(f, zero - 2, zero + 5, (x) => ease.back(x))} />
          <EvidenceMarker digit="۱" position={[-0.36, 0, 0.68]} yaw={14} size={0.31} pop={pop(0, 0)} />
        </Subject>
      ) : null}

      {c === 1 ? (
        <Subject k={0}>
          <DocumentProp
            id="ep02-costs"
            header="خرج ماهانه‌ی ساختمون"
            headerColor="#1D6A63"
            lines={["آسانسور و نظافت", "برق راهرو", "توافق دیگری نیست"]}
            badge={{ text: "هر ماه", color: "#1D6A63" }}
            position={[-0.2, 0.68, -0.05]}
            rotation={[-0.08, 0.06, -0.02]}
            scale={0.82}
          />
          <MiniShaft f={f} position={[0.56, 0, 0.22]} />
          <EvidenceMarker digit="۲" position={[-0.36, 0, 0.68]} yaw={12} size={0.31} pop={pop(7, 1)} />
        </Subject>
      ) : null}

      {c === 2 ? (
        <Subject k={0}>
          <DocumentProp
            id={f >= nobody ? "ep02-water-zero" : "ep02-water"}
            header="قبض آب مشترک"
            headerColor="#284671"
            lines={["تقسیم بر اساس نفرات", f >= nobody ? "واحد ۲: ۰ نفر" : "واحد ۲: چند نفر؟"]}
            badge={f >= nobody ? { text: "صفر نفر!", color: "#E84A3C" } : undefined}
            position={[0.02, 0.68, -0.05]}
            rotation={[-0.06, -0.04, 0]}
            scale={0.86 + 0.05 * big * (1 - progress(f, nobody + 7, nobody + 14))}
          />
          <EvidenceMarker digit="۳" position={[-0.42, 0, 0.68]} yaw={16} size={0.31} pop={pop(16, 2)} />
          {f >= nobody && f < nobody + 12 ? <Spark position={[0.5, 0.5, 0.3]} size={0.3 * (1 - (f - nobody) / 12)} spin={f * 0.3} /> : null}
        </Subject>
      ) : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- shot_06 · side1: Khanom Sharifi at your lobby desk
const sharifiRant = (f: number): Pose => {
  const beat = Math.sin(f * 0.46);
  return layerPose(idlePose(f, 34), {
    spine: [14 + 5 * beat, 6, 0],
    head: [-12, -4, 4 * Math.sin(f * 0.34)],
    armR: { root: [-92 + 22 * beat, 0, -20], mid: 62 - 24 * beat },
    armL: { root: [-30, 0, 30 + 10 * Math.sin(f * 0.38)], mid: 64 },
  });
};

const Shot06: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(6, 8) - 3; // «چرا»
  if (f < cut) {
    const up = progress(f, wordAt(6, 6) - 2, wordAt(6, 7) + 4, (x) => ease.back(x)); // «تعطیل نشده!»
    const pose = toward(sharifiRant(f), { armL: { root: [-120, 0, 30], mid: 20 } }, up);
    return (
      <LobbyShot cam={{ p: [-0.08, 1.85, lerp(4.75, 4.3, f / cut)], q: [0, 0.88, 0] }}>
        <Subject k={0}>
          <KhanomSharifi phone position={[0, 0, lerp(-0.65, 0, progress(f, 0, 9, ease.out))]} yaw={4} pose={pose} expr={talk(6, f, 24)} hands={{ L: { pose: HAND_POSES.open } }} />
        </Subject>
      </LobbyShot>
    );
  }
  const g = f - cut;
  const lean = progress(g, 0, 7, (x) => ease.back(x));
  const pose = toward(sharifiRant(f), { armL: { root: [-70, -20, 40], mid: 70 }, head: [-14, 6, -6], spine: [22, 0, 0] }, lean);
  return (
    <LobbyShot cam={{ p: [0.06, 1.8, lerp(3.45, 3.18, g / (n - cut))], q: [-0.04, 1.15, 0] }} desk={false}>
      <Subject k={0}>
        <KhanomSharifi phone yaw={-4} pose={pose} expr={talk(6, f, 28)} hands={{ L: { pose: HAND_POSES.open } }} />
      </Subject>
    </LobbyShot>
  );
};

// ---------------------------------------------------------------- shot_07 · side2: the absent owner on speaker, Arash holding the phone
/** Loudspeaker rings off the phone, as wide as the voice is loud. */
const SpeakerRings: React.FC<{ at: Vec3; f: number; loud: number }> = ({ at, f, loud }) => (
  <>
    {[0, 1, 2].map((i) => {
      const p = ((f * 0.07 + i / 3) % 1) * 1;
      return loud > 0.05 ? (
        <Flat key={i} geometry={geo.torus(0.12 + 0.34 * p, 0.012)} color="#FFD23F" position={at} scale={(1 - p) * 0.4 + 0.6} />
      ) : null;
    })}
  </>
);

const Shot07: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const cut = wordAt(7, 11) - 3; // «شارژ»
  const voice = talk(7, f, 0).mouth ?? 0;
  const buzz = 3 * voice * Math.sin(f * 1.7);
  if (f < cut) {
    const pose = layerPose(idlePose(f, 32), {
      spine: [6, -4, 0],
      head: [-6, 10, 4 * Math.sin(f * 0.2)],
      armR: { root: [-88 + buzz, 0, -12], mid: 42 },
      armL: { root: [-24, 0, 26], mid: 58 },
    });
    return (
      <LobbyShot cam={{ p: [0.08, 1.88, lerp(4.65, 4.05, f / cut)], q: [0, 0.94, 0] }}>
        <Subject k={0}>
          <Arash phone position={[0, 0, lerp(-0.55, 0, progress(f, 0, 8, ease.out))]} yaw={-4} pose={pose} expr={{ mouth: 0.08, brow: 6 + 6 * Math.sin(f * 0.2) }} />
        </Subject>
        <SpeakerRings at={[-0.3, 1.52, 0.62]} f={f} loud={voice} />
      </LobbyShot>
    );
  }
  const g = f - cut;
  const t = g / (n - cut);
  const punch = wordAt(7, 12) - cut; // «چی؟!»
  const shock = progress(g, punch - 2, punch + 7, (x) => ease.back(x));
  const aPose = layerPose(idlePose(f, 30), {
    spine: [4, 14, 0],
    head: [-4, 26, 0],
    armL: { root: [-68, 0, 72], mid: 24 },
    armR: { root: [-88 + buzz, 0, -12], mid: 42 },
  });
  const sPose = toward(
    layerPose(idlePose(f), { head: [6, -30, 0], spine: [16, -16, 0], armL: { root: [-30, 0, 30], mid: 70 }, armR: { root: [-20, 0, -24], mid: 60 } }),
    { spine: [-8, -18, 0], head: [-6, -24, 0], armL: { root: [-60, 0, 50], mid: 40 }, armR: { root: [-60, 0, -50], mid: 40 } },
    shock,
  );
  return (
    <LobbyShot cam={{ p: [0.06, 1.88, lerp(6.25, 5.95, t)], q: [0.04, 0.8, 0] }}>
      <Subject k={0}>
        <Arash phone position={[-0.56, 0, 0.08]} yaw={18} pose={aPose} expr={{ mouth: 0.08, brow: 10 }} />
      </Subject>
      <Subject k={1}>
        <KhanomSharifi position={[0.62, 0, -0.15]} yaw={-18} pose={sPose} expr={{ mouth: shock * 1.05, brow: 16 - 44 * shock }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
      </Subject>
      <SpeakerRings at={[-0.72, 1.5, 0.6]} f={f} loud={voice} />
    </LobbyShot>
  );
};

// ---------------------------------------------------------------- shot_08 · vote: both sides on the giant scales
const Shot08: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const a = wordAt(8, 2); // «A:»
  const b = wordAt(8, 6); // «B:»
  const c3 = wordAt(8, 9); // «C:»
  const say = wordAt(8, 15); // «کامنت»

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
  const onPan = (dir: number, lean: number): Partial<Pose> => ({
    armL: { root: [-28, 0, 30 + dir * sway], mid: 54 },
    armR: { root: [-34, 0, -26 + dir * sway], mid: 58 },
    spine: [2 + 10 * lean, 0, dir * sway * 0.42 - tilt * 0.35],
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
              <KhanomSharifi pose={layerPose(idlePose(f, 26), onPan(1, sink))} yaw={14} expr={{ mouth: 0.15 + 0.35 * gasp + 0.6 * sink, brow: 16 - 40 * sink }} hands={{ L: { pose: HAND_POSES.open }, R: { pose: HAND_POSES.open } }} />
            </group>
          }
          right={
            <group scale={1.03} position={[0, 0.04, 0]}>
              <Arash phone pose={layerPose(idlePose(f, 28), onPan(-1, rise))} yaw={-14} expr={{ mouth: 0.1 + 0.3 * gasp + 0.6 * rise, brow: 10 - 32 * rise }} hands={{ L: { pose: HAND_POSES.open } }} />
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
  shot_07: withFont(Shot07),
  shot_08: Shot08,
};
registerRoot(() => <ShotCompositions timing={timing} shots={SHOTS} />);
