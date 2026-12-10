/**
 * Look-dev stills for the kit itself (no reel needed): the hero character under each comic mood, the
 * motion effects, and the stadium at night. Use them to check a kit change before an episode relies on it.
 *
 *   npx remotion still src/three/lookdev.tsx mood-night out.png --gl=angle --scale=0.5
 *
 * Ids: mood-day, mood-dusk, mood-night, mood-indoor; stadium-wide, stadium-close, stadium-top, stadium-lights;
 * fx-kick (30 frames: a shot with a burst, a smear and speed lines; --frame=N), fx-run (dashes streaming past a runner),
 * fx-impact (48 frames: the same kick told in five beats, hit at frame 18: wind-up, two frames of stillness, the inked
 * impact frame, shockwave and flying earth, then the settle; frames 10, 17, 18, 21 and 34 show one beat each).
 */
import React from "react";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { FPS, HEIGHT, WIDTH } from "../schema/constants";
import { Humanoid, type HumanoidSpec } from "./Humanoid";
import { beats, ease, hitstop, idlePose, landSquash, layerPose, progress, runPose, shake, trailOf, velocityOf, type Vec3 } from "./motion";
import { ImpactBurst, MotionTrail, Shards, SpeedLines, Stretch } from "./fx";
import { Ground, House, Tree } from "./props";
import { CameraRig, DuskLights, Mood, ShotCanvas, Sky } from "./Stage";
import { MOODS, setToonLook } from "./toon";
import { impactAt, type PostOptions } from "./post";
import { NIGHT_POST, NightMatchLook } from "./night";
import { Ball, FLOODLIGHTS, PITCH, Stadium } from "./stadium";

const LOOK = { shading: "comic", outline: 1, ink: "#0E0B10" } as const;
const POST: PostOptions = { ssaa: 2, ao: false, dof: false, bloom: false, grade: { vignette: 0.25, saturation: 1.08, contrast: 0.06 } };

const MODEL: HumanoidSpec = { skin: "#C98E68", hair: "#241812", hairStyle: "short", shirt: "#D62828", pants: "#F4F4EE", socks: "#D62828", shoes: "#1B1B22", shortSleeves: true, trim: "#F4F4EE", proportions: "hero", build: 1.05 };
const FRIEND: HumanoidSpec = { ...MODEL, skin: "#D9A27E", hair: "#3A2418", hairStyle: "curly", shirt: "#1E5BD8", socks: "#1E5BD8", beard: "#3A2418" };

type Setting = { sky: [string, string, string]; sun: Vec3; sunColor: string; sunI: number; fill: number; skyFill: string; ground: string; haze?: { color: string; near: number; far: number } };
const SETTINGS: Record<keyof typeof MOODS, Setting> = {
  day: { sky: ["#2F9BE0", "#CFF0FF", "#B9C7B0"], sun: [-0.5, 1, 0.8], sunColor: "#FFF8E6", sunI: 2.6, fill: 1.2, skyFill: "#BFE0FF", ground: "#6FB65A", haze: { color: "#CFF0FF", near: 25, far: 220 } },
  dusk: { sky: ["#E8804F", "#FFD9A0", "#C9A27A"], sun: [-0.8, 0.45, 0.6], sunColor: "#FFD9A8", sunI: 2.5, fill: 1.15, skyFill: "#F3B7A0", ground: "#8FA85A", haze: { color: "#F3B79A", near: 18, far: 160 } },
  night: { sky: ["#070A1E", "#26306A", "#070A1E"], sun: [0.45, 1, 0.75], sunColor: "#EAF0FF", sunI: 2.4, fill: 1.1, skyFill: "#9AA6FF", ground: "#2A6B45", haze: { color: "#0B1030", near: 10, far: 90 } },
  indoor: { sky: ["#3B8A93", "#3B8A93", "#3B8A93"], sun: [-0.4, 1, 0.9], sunColor: "#FFF3DC", sunI: 2.5, fill: 1.2, skyFill: "#C9D8E8", ground: "#C99A62" },
};

/** Two hero characters, a tree and houses stepping back into the distance, under one mood. */
const MoodStill: React.FC<{ mood: keyof typeof MOODS }> = ({ mood }) => {
  setToonLook(LOOK);
  const s = SETTINGS[mood];
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={[1.1, 1.35, 4.6]} target={[0.1, 1.05, 0]} fov={36} />
      <Sky top={s.sky[0]} horizon={s.sky[1]} ground={s.sky[2]} sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={s.sun} sunColor={s.sunColor} sunIntensity={s.sunI} sky={s.skyFill} groundColor={s.ground} fill={s.fill} focus={[0, 0.8, 0]} radius={7} />
      <Mood mood={mood} haze={s.haze} />
      <Ground color={s.ground} />
      <Humanoid spec={MODEL} position={[-0.35, 0, 0]} yaw={14} pose={layerPose(idlePose(20), { armR: { root: [-150, 0, -20], mid: 20 } })} expr={{ mouth: 0.7, brow: -6 }} />
      <Humanoid spec={FRIEND} position={[0.75, 0, -0.9]} yaw={-28} pose={idlePose(50)} />
      {mood === "indoor" ? null : (
        <>
          <Tree position={[-2.6, 0, -3]} />
          <House position={[4.5, 0, -12]} wall="#E8C9A0" roof="#B5533C" door="#5A3A28" />
          <House position={[-7, 0, -26]} yaw={20} wall="#D9D2C4" roof="#6E7B8A" door="#3E4A58" />
          <Tree position={[2, 0, -40]} seed={4} />
          <House position={[9, 0, -60]} wall="#E3B9A8" roof="#8A4A3A" door="#4A2E22" />
          <Tree position={[-9, 0, -75]} seed={9} height={7} />
        </>
      )}
    </ShotCanvas>
  );
};

const KEEPER: HumanoidSpec = { ...MODEL, shirt: "#B5E61D", pants: "#1B1B22", socks: "#1B1B22", gloves: "#F4F4EE", shortSleeves: false, skin: "#D9A27E" };
const STADIUM_CAMS: Record<string, { position: Vec3; target: Vec3; fov: number; haze?: false }> = {
  wide: { position: [3.2, 1.3, -37], target: [0, 1.6, -PITCH.halfLength], fov: 50 },
  close: { position: [0.9, 1.55, -43.2], target: [0, 1.4, -46], fov: 40 },
  top: { position: [0, 34, -30], target: [0, 0, -44], fov: 40, haze: false },
  lights: { position: [14, 1.5, -26], target: [FLOODLIGHTS[0][0] * 0.55, 19, FLOODLIGHTS[0][2]], fov: 52 },
};
/** The night stadium with three players in front of goal: a wide view, a close-up against the crowd, and from above. */
const StadiumStill: React.FC<{ view: keyof typeof STADIUM_CAMS }> = ({ view }) => {
  setToonLook(LOOK);
  const cam = STADIUM_CAMS[view];
  const gz = -PITCH.halfLength;
  return (
    <ShotCanvas post={NIGHT_POST}>
      <CameraRig position={cam.position} target={cam.target} fov={cam.fov} />
      <NightMatchLook focus={[0, 0, -46]} radius={16} frame={40} haze={cam.haze} />
      <Stadium frame={40} excite={0.9} />
      <Humanoid spec={MODEL} position={[0, 0, -46]} yaw={170} pose={layerPose(idlePose(20), { armR: { root: [-150, 0, -20], mid: 20 }, armL: { root: [-150, 0, 20], mid: 20 } })} expr={{ mouth: 0.8, brow: -6 }} />
      <Humanoid spec={FRIEND} position={[-2.4, 0, -47.5]} yaw={150} pose={idlePose(50)} />
      <Humanoid spec={KEEPER} position={[1.2, 0, gz + 1]} yaw={10} pose={layerPose(idlePose(10), { hipsY: -0.1, legL: { root: [-22, 0, 8], mid: 40 }, legR: { root: [-22, 0, -8], mid: 40 }, armL: { root: [-30, 0, 40], mid: 20 }, armR: { root: [-30, 0, -40], mid: 20 } })} />
      <Ball position={[1.1, 0.2, -45.2]} />
    </ShotCanvas>
  );
};

/** A kick at frame 8: wind-up, a burst at the boot, the ball stretched with a smear behind it, speed lines and a camera shake. */
const KICK_AT = 8;
const FxKick: React.FC = () => {
  setToonLook(LOOK);
  const f = useCurrentFrame();
  const ball = (t: number): Vec3 => (t < KICK_AT ? [0.25, 0.2, 0.55] : [0.25 + (t - KICK_AT) * 0.16, 0.2 + (t - KICK_AT) * 0.11 - (t - KICK_AT) ** 2 * 0.0035, 0.55 + (t - KICK_AT) * 0.62]);
  const swing = progress(f, 0, KICK_AT + 2, ease.anticipate);
  const s = SETTINGS.day;
  const cam = shake(f, KICK_AT, 0.05);
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={[3.4 + cam[0], 1.2 + cam[1], 4.4]} target={[0.6, 0.9, 1.2]} fov={38} />
      <Sky top={s.sky[0]} horizon={s.sky[1]} ground={s.sky[2]} sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={s.sun} sunColor={s.sunColor} sunIntensity={s.sunI} sky={s.skyFill} groundColor={s.ground} fill={s.fill} focus={[0, 0.8, 0]} radius={7} />
      <Mood mood="day" haze={s.haze} />
      <Ground color={s.ground} />
      <Humanoid
        spec={MODEL}
        pose={layerPose(idlePose(0), { legR: { root: [40 - 115 * swing, 0, 0], mid: 60 - 52 * swing }, legL: { root: [8, 0, 0], mid: 14 }, armL: { root: [-30 * swing, 0, 40], mid: 10 }, armR: { root: [30 * swing, 0, -35], mid: 15 }, spine: [10 - 22 * swing, 0, 0] })}
        expr={{ mouth: 0.6, brow: 14 }}
      />
      <MotionTrail points={trailOf(ball, f, 5)} radius={0.2} />
      <group position={ball(f)}>
        <Stretch velocity={velocityOf(ball, f)}>
          <group scale={landSquash(f, 0, 0)}>
            <Ball position={[0, 0, 0]} spin={[f * 30, 0, 0]} />
          </group>
        </Stretch>
      </group>
      <ImpactBurst frame={f} at={KICK_AT} position={[0.25, 0.25, 0.5]} size={0.55} />
      <SpeedLines frame={f} amount={f < KICK_AT ? 0 : 1 - (f - KICK_AT) / 14} center={[0.1, -0.3]} inner={0.55} />
    </ShotCanvas>
  );
};

/**
 * The kick again, told in five beats (beats() in motion.ts), hit at frame 18: the leg winds up and the
 * camera leans in (anticipation, telegraph), everything stops for two frames (hold), the picture goes to
 * ink for two (impact) while a shockwave leaves the point of contact and earth flies, the ball travels (payload), and
 * the shake and the lines die away (aftermath).
 */
const HIT = 18;
const FxImpact: React.FC = () => {
  setToonLook(LOOK);
  const f = useCurrentFrame();
  const b = beats(f, HIT, { lead: 14, hold: 2, punch: 2, payload: 14, cool: 14 });
  const a = hitstop(f, HIT, 2); // the action freezes on contact, then carries on
  const at: Vec3 = [0.25, 0.2, 0.55];
  const ball = (t: number): Vec3 => (t < HIT ? at : [at[0] + (t - HIT) * 0.16, at[1] + (t - HIT) * 0.11 - (t - HIT) ** 2 * 0.0035, at[2] + (t - HIT) * 0.62]);
  const swing = progress(a, HIT - 16, HIT + 2, ease.anticipate);
  const s = SETTINGS.day;
  const cam = shake(f, HIT, 0.07 * b.energy + 0.01);
  const lean = 0.35 * b.anticipation - 0.2 * b.payload; // push in on the build-up, kick back on the hit
  return (
    <ShotCanvas post={{ ...POST, impact: impactAt(f, HIT, { at: [at[0], at[1] + 0.1, at[2]], payload: 14 }) }}>
      <CameraRig position={[3.4 - lean + cam[0], 1.2 + cam[1], 4.4 - lean]} target={[0.6, 0.9, 1.2]} fov={38} />
      <Sky top={s.sky[0]} horizon={s.sky[1]} ground={s.sky[2]} sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={s.sun} sunColor={s.sunColor} sunIntensity={s.sunI} sky={s.skyFill} groundColor={s.ground} fill={s.fill} focus={[0, 0.8, 0]} radius={7} />
      <Mood mood="day" haze={s.haze} />
      <Ground color={s.ground} />
      <Tree position={[-2.6, 0, -3]} />
      <House position={[4.5, 0, -12]} wall="#E8C9A0" roof="#B5533C" door="#5A3A28" />
      <Humanoid
        spec={MODEL}
        pose={layerPose(idlePose(0), { legR: { root: [40 - 115 * swing, 0, 0], mid: 60 - 52 * swing }, legL: { root: [8, 0, 0], mid: 14 }, armL: { root: [-30 * swing, 0, 40], mid: 10 }, armR: { root: [30 * swing, 0, -35], mid: 15 }, spine: [10 - 22 * swing, 0, 0], hipsY: -0.05 * b.anticipation * (1 - b.payload) })}
        expr={{ mouth: 0.6, brow: 14 }}
      />
      <MotionTrail points={trailOf(ball, a, 5)} radius={0.2} />
      <group position={ball(a)}>
        <Stretch velocity={velocityOf(ball, a)}>
          <Ball position={[0, 0, 0]} spin={[a * 30, 0, 0]} />
        </Stretch>
      </group>
      <Shards frame={f} at={HIT} position={[at[0], 0.06, at[2]]} direction={[0.25, 1, 0.5]} spread={50} count={16} speed={4.2} size={0.11} kind="chunk" colors={["#3E7A32", "#5A3A28", "#7A5236"]} />
      <ImpactBurst frame={f} at={HIT} position={[at[0], 0.25, at[2] - 0.05]} size={0.6} />
      <SpeedLines frame={f} amount={f < HIT ? 0 : b.energy} center={[0.1, -0.3]} inner={0.55} />
    </ShotCanvas>
  );
};

/** A sprint: dashes streaming across the lens against the run. */
const FxRun: React.FC = () => {
  setToonLook(LOOK);
  const f = useCurrentFrame();
  const s = SETTINGS.dusk;
  return (
    <ShotCanvas post={POST}>
      <CameraRig position={[3.2, 1.1, 0.6]} target={[0, 0.95, 0]} fov={38} />
      <Sky top={s.sky[0]} horizon={s.sky[1]} ground={s.sky[2]} sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={s.sun} sunColor={s.sunColor} sunIntensity={s.sunI} sky={s.skyFill} groundColor={s.ground} fill={s.fill} focus={[0, 0.8, 0]} radius={7} />
      <Mood mood="dusk" haze={s.haze} />
      <Ground color={s.ground} />
      <Humanoid spec={FRIEND} yaw={0} pose={runPose(f + 3, 8, 1.4)} expr={{ mouth: 0.5, brow: 16 }} />
      <SpeedLines frame={f} direction={180} count={34} opacity={0.8} center={[0, 0.1]} inner={0.42} />
    </ShotCanvas>
  );
};

registerRoot(() => (
  <>
    {(Object.keys(MOODS) as (keyof typeof MOODS)[]).map((m) => (
      <Composition key={m} id={`mood-${m}`} component={() => <MoodStill mood={m} />} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
    ))}
    <Composition id="fx-kick" component={FxKick} durationInFrames={30} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="fx-run" component={FxRun} durationInFrames={30} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="fx-impact" component={FxImpact} durationInFrames={48} fps={FPS} width={WIDTH} height={HEIGHT} />
    {Object.keys(STADIUM_CAMS).map((v) => (
      <Composition key={v} id={`stadium-${v}`} component={() => <StadiumStill view={v} />} durationInFrames={1} fps={FPS} width={WIDTH} height={HEIGHT} />
    ))}
  </>
));
