// The Mailbox Offer in three.js: cast, the two sets and the four shots. Shared building blocks live
// in src/three; this file holds only what is unique to this reel. Render: `reel three mailbox-offer-3d`.
import React from "react";
import { registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Bush,
  CameraRig,
  Car,
  CashCase,
  DuskLights,
  Fence,
  Ground,
  House,
  Humanoid,
  idlePose,
  Lamp,
  layerPose,
  localFrame,
  Mailbox,
  Path,
  Road,
  ShotCanvas,
  ShotCompositions,
  Sky,
  Suitcase,
  track,
  Tree,
  walkPose,
  wobble,
  type HumanoidSpec,
  type Pose,
  type Vec3,
} from "../../../src/three";
import timingJson from "../timing.json";
import type { Timing } from "../../../src/schema/timing";
import { cam1, cam2, cam3, cam4, COLLECTOR, COLLECTOR_4, MAILBOX, MAYA_B, mayaZ, WALK, type Cam } from "./cameras";

const timing = timingJson as Timing;

// ---------------------------------------------------------------- cast (reel.yaml: maya, collector)
const MAYA: HumanoidSpec = {
  skin: "#B47A55",
  hair: "#2A1A14",
  hairStyle: "curly",
  shirt: "#F4F1EA",
  stripe: "#2B3A67",
  coat: { color: "#E5B33B", style: "raincoat" },
  pants: "#2F3E66",
  shoes: "#F4F4F4",
  glasses: "#1B1320",
  scale: 0.97,
  build: 0.92,
  seed: 11,
};
const COLLECTOR_SPEC: HumanoidSpec = {
  skin: "#E9B58F",
  hair: "#DADDE4",
  hairStyle: "slick",
  shirt: "#F4F1EA",
  vest: "#5E1A28",
  coat: { color: "#7A2333", style: "jacket" },
  pants: "#6E1F2E",
  shoes: "#5A3420",
  moustache: "#DADDE4",
  bowtie: "#E0B23C",
  scale: 1.07,
  build: 0.9,
};

// ---------------------------------------------------------------- look
const SKY = { top: "#8E86D8", horizon: "#F6B48C", ground: "#F6B48C" };
const LAWN = "#7CC04B";
const Look: React.FC<{ focus: Vec3; radius?: number; sun?: Vec3 }> = ({ focus, radius = 12, sun = [0.15, 0.07, -1] }) => (
  <>
    <Sky top={SKY.top} horizon={SKY.horizon} ground={SKY.ground} sunDir={sun} />
    <DuskLights sunDir={[-0.55, 0.6, 0.62]} focus={focus} radius={radius} />
  </>
);
const Camera: React.FC<{ cam: Cam }> = ({ cam }) => <CameraRig position={cam.position} target={cam.target} fov={cam.fov} />;

// ---------------------------------------------------------------- set A: the street (shot_01)
const HOUSES_A = [
  { wall: "#E8A8B8", roof: "#6B5878", door: "#C2413B" },
  { wall: "#A9C4E6", roof: "#4A5578", door: "#E0B23C" },
  { wall: "#F2D7A0", roof: "#7A5E58", door: "#3F7F6E" },
  { wall: "#C7B5E8", roof: "#5A4E7A", door: "#C2413B" },
];
const StreetSet: React.FC = () => (
  <group>
    <Ground color={LAWN} />
    <Path width={1.7} length={90} position={[0, 0, -35]} />
    <Road width={7} length={140} position={[6.6, 0, -50]} />
    {HOUSES_A.map((h, i) => (
      <group key={i}>
        <House {...h} position={[-11.5, 0, -6 - i * 15]} yaw={90} seed={i} />
        <Fence length={11} position={[-2.7, 0, -8 - i * 15]} yaw={90} />
        <Mailbox position={[-1.35, 0, -10 - i * 15]} yaw={90} color={i % 2 ? "#3F7F6E" : "#2E2B3A"} />
        <Tree position={[-6.5, 0, -11 - i * 15]} seed={20 + i} height={6.5} />
        <House {...HOUSES_A[(i + 2) % 4]} position={[17.5, 0, -12 - i * 15]} yaw={-90} />
      </group>
    ))}
    {[0, 1, 2, 3, 4].map((i) => (
      <group key={i}>
        <Tree position={[3.0, 0, -20 - i * 13]} seed={40 + i} height={6} />
        <Lamp position={[1.45, 0, -16 - i * 16]} />
        <Bush position={[-3.4, 0, -11 - i * 15]} flowers={i % 2 ? "#F7A8C8" : "#FFF2E0"} seed={60 + i} />
      </group>
    ))}
    <Car position={[4.3, 0, -26]} />
  </group>
);

// ---------------------------------------------------------------- set B: Maya's front lawn (shot_02-04)
const HomeSet: React.FC = () => (
  <group>
    <Ground color={LAWN} />
    <House wall="#9DB4D8" roof="#4A5578" door="#C2413B" position={[0, 0, -7]} />
    <House wall="#E8A8B8" roof="#6B5878" door="#3F7F6E" position={[-13, 0, -8]} />
    <House wall="#F2D7A0" roof="#7A5E58" door="#C2413B" position={[13, 0, -8]} />
    <Path width={1.15} length={7.6} position={[0, 0, 2.3]} />
    <Path width={1.7} length={70} position={[0, 0, 7]} yaw={90} />
    <Road width={7} length={90} position={[0, 0, 12]} yaw={90} />
    <Tree position={[-4.6, 0, -1.4]} seed={5} height={6.4} />
    <Tree position={[6.2, 0, -0.5]} seed={8} height={6} />
    <Tree position={[-9, 0, 5.2]} seed={12} height={6.2} />
    {[-3.2, -2.1, 2.3, 3.4].map((x, i) => (
      <Bush key={x} position={[x, 0, -2.9]} size={0.55} flowers={i % 2 ? "#F7A8C8" : "#FFF2E0"} seed={70 + i} />
    ))}
    <Fence length={4.5} position={[-6.8, 0, 6.05]} />
    <Fence length={4.5} position={[2.3, 0, 6.05]} />
    <Lamp position={[-5.5, 0, 8.2]} />
    <Mailbox position={MAILBOX} />
  </group>
);

// ---------------------------------------------------------------- acting
/**
 * Hands on the sides of the open case at waist height; `lift` 0..1 raises it and offers it forward.
 * The case tilts toward the viewer so the cash reads and the lid stays below his chin.
 */
const holdCase = (lift: number): Partial<Pose> => ({
  armL: { root: [-24 - 34 * lift, 0, 9], mid: 34 - 14 * lift },
  armR: { root: [-24 - 34 * lift, 0, -9], mid: 34 - 14 * lift },
  spine: [6 * lift, 0, 0],
});
const caseSlot = (lift: number, bounce = 0, size = 1, push = 0, open = 1.2): React.ReactNode => (
  <group position={[0, -0.08 + 0.24 * lift + bounce, 0.3 + 0.22 * lift + push]} rotation={[0.42, 0, 0]} scale={size}>
    <CashCase position={[0, -0.06, 0]} open={open} />
  </group>
);

const Collector: React.FC<{ frame: number; lift: number; bounce?: number; extra?: Partial<Pose>; yaw?: number; at?: Vec3; size?: number; push?: number }> = ({
  frame,
  lift,
  bounce = 0,
  extra = {},
  yaw = -22,
  at = COLLECTOR,
  size = 1,
  push = 0,
}) => (
  <Humanoid
    spec={COLLECTOR_SPEC}
    position={at}
    yaw={yaw}
    pose={layerPose(layerPose(layerPose(idlePose(frame + 20, 54), holdCase(lift)), extra), {
      armL: { root: [-70 * push, 0, 0], mid: -40 * push },
      armR: { root: [-70 * push, 0, 0], mid: -40 * push },
    })}
    slots={{ spine: caseSlot(lift, bounce, size, push) }}
  />
);

// ---------------------------------------------------------------- shots
const Shot01: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const z = mayaZ(f, n);
  // right hand on the suitcase handle: arm held back and out, no swing
  const pose = layerPose(walkPose(f + 3, WALK.stepFrames, 0.88), {});
  pose.armR = { root: [22, 0, -14], mid: 10 };
  const sw = Math.sin(((f + 3) / WALK.stepFrames) * Math.PI);
  pose.armL = { root: [28 * sw, 0, 12 + 8 * Math.max(0, sw)], mid: 18 + 26 * Math.max(0, sw) };
  return (
    <ShotCanvas>
      <Camera cam={cam1(f, n)} />
      <Look focus={[0, 0, z]} radius={9} />
      <StreetSet />
      <Humanoid spec={MAYA} position={[0, 0, z]} pose={pose} />
      <Suitcase position={[-0.34, 0, z - 0.95]} tilt={-48} />
    </ShotCanvas>
  );
};

const Shot02: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  // anticipation dip, then he offers it up and toward her, overshoots and settles
  const lift = track(f, [[0, 0.05], [6, -0.3], [36, 1.45], [44, 1.3]]);
  const lean = track(f, [[0, 0], [n - 1, 1]]);
  // Maya: a startled little rise and a head tilt as she sees him
  const maya = layerPose(idlePose(f, 50), {
    hipsY: 0.02 * track(f, [[2, 0], [8, 1], [20, 0.4]]),
    head: [0, 0, 6 * track(f, [[6, 0], [18, 1]])],
    armR: { root: [18, 0, -10], mid: 8 },
  });
  return (
    <ShotCanvas>
      <Camera cam={cam2(f, n)} />
      <Look focus={[1, 0, 4.5]} radius={10} />
      <HomeSet />
      <Collector frame={f} lift={lift} extra={{ spine: [10 * lean, 0, 0], head: [-4 * lean, 0, -6 * Math.max(0, lift)] }} />
      <Humanoid spec={MAYA} position={MAYA_B} yaw={156} pose={maya} />
      <Suitcase position={[MAYA_B[0] - 0.45, 0, MAYA_B[2] + 0.1]} yaw={160} tilt={-8} />
    </ShotCanvas>
  );
};

const Shot03: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const hit = localFrame(timing, "shot_03", 4.76); // "million"
  // pulls the case back, then thrusts it at the camera on "million"
  const lift = track(f, [[0, 1.05], [hit - 6, 0.85], [hit, 1.35], [hit + 10, 1.22]]);
  const push = track(f, [[0, 0], [hit - 6, -0.1], [hit, 0.32], [hit + 5, 0.24], [hit + 12, 0.27]]);
  const bounce = wobble(f, hit, 0.05, 5, 0.5);
  const extra: Partial<Pose> = {
    head: [8 * track(f, [[hit - 4, 0], [hit + 4, 1]]), 0, 7 * track(f, [[hit - 2, 0], [hit + 6, 1]])],
    spine: [4 * track(f, [[hit - 4, 0], [hit + 3, 1], [hit + 14, 0.4]]), 0, 0],
  };
  return (
    <ShotCanvas>
      <Camera cam={cam3(f, n)} />
      <Look focus={[1.5, 0, 4.5]} radius={8} />
      <HomeSet />
      <Collector frame={f + 48} lift={lift} bounce={bounce} extra={extra} size={0.85} push={push} />
    </ShotCanvas>
  );
};

const Shot04: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: n } = useVideoConfig();
  const word = localFrame(timing, "shot_04", 6.42); // "mailbox"
  const lean = track(f, [[0, 0.35], [word - 2, 1.15], [word + 8, 1]]);
  const extra: Partial<Pose> = { spine: [8 * lean, -8 * lean, 22 * lean], head: [6 * lean, -12 * lean, 8 * lean] };
  return (
    <ShotCanvas>
      <Camera cam={cam4(f, n)} />
      <Look focus={[1.4, 0, 4.8]} radius={6} />
      <HomeSet />
      <Collector frame={f + 104} lift={0.35} extra={extra} yaw={-30} at={COLLECTOR_4} size={0.72} />
    </ShotCanvas>
  );
};

registerRoot(() => <ShotCompositions timing={timing} shots={{ shot_01: Shot01, shot_02: Shot02, shot_03: Shot03, shot_04: Shot04 }} />);
