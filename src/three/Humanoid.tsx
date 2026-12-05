import React, { useMemo } from "react";
import * as THREE from "three";
import { geo, INK, stripes, Toon } from "./toon";
import { REST, rng, type LimbPose, type Pose, type Rot, type Vec3 } from "./motion";

/**
 * A posable cartoon humanoid built from primitives (about 5.5 heads tall), toon-shaded and outlined.
 * It faces +Z; its left is +X. Pose it with a `Pose` from motion.ts (walkPose, idlePose, layered
 * gestures). Props a character holds go in `slots`, which move with that joint.
 */

export type HumanoidSpec = {
  skin: string;
  hair: string;
  hairStyle: "curly" | "slick";
  /** Shirt colour; with `stripe`, a striped shirt. */
  shirt: string;
  stripe?: string;
  /** Long open coat or a suit jacket (shorter, narrower opening). */
  coat?: { color: string; style: "raincoat" | "jacket" };
  vest?: string;
  pants: string;
  shoes: string;
  glasses?: string;
  moustache?: string;
  bowtie?: string;
  /** Overall height multiplier (1 = about 1.72 m). */
  scale?: number;
  /** Shoulder/hip width multiplier: < 1 slim, > 1 broad. */
  build?: number;
  seed?: number;
};

type Slots = Partial<Record<"spine" | "handL" | "handR" | "head", React.ReactNode>>;

const D = Math.PI / 180;
const rot = (r: Rot): [number, number, number] => [r[0] * D, r[1] * D, r[2] * D];

// Proportions (metres at scale 1)
const LEG = 0.8; // hip joint to floor
const THIGH = 0.4;
const SHIN = 0.37;
const UPPER = 0.29;
const FORE = 0.27;
const SHOULDER_Y = 0.46;
const NECK_Y = 0.53;
const HEAD_R = 0.155;

const Limb: React.FC<{
  pose: LimbPose;
  at: Vec3;
  upper: number;
  lower: number;
  r: number;
  upperColor: string;
  lowerColor: string;
  /** Leg: knee bends the shin back (+x). Arm: elbow bends the forearm forward (-x). */
  kind: "arm" | "leg";
  end: React.ReactNode;
}> = ({ pose, at, upper, lower, r, upperColor, lowerColor, kind, end }) => (
  <group position={at} rotation={rot(pose.root)}>
    <Toon geometry={geo.capsule(r, upper - r)} color={upperColor} position={[0, -upper / 2, 0]} />
    <group position={[0, -upper, 0]} rotation={[(kind === "leg" ? pose.mid : -pose.mid) * D, 0, 0]}>
      <Toon geometry={geo.capsule(r * 0.88, lower - r)} color={lowerColor} position={[0, -lower / 2, 0]} />
      <group position={[0, -lower, 0]}>{end}</group>
    </group>
  </group>
);

const CurlyHair: React.FC<{ color: string; seed: number }> = ({ color, seed }) => {
  const blobs = useMemo(() => {
    const r = rng(seed);
    const out: { p: Vec3; s: number }[] = [];
    // a dome of curls over the top and back of the head, falling to the shoulders
    for (let i = 0; i < 46; i++) {
      const theta = r() * Math.PI * 2;
      const back = Math.cos(theta) < 0.35; // keep the face clear
      if (!back && r() < 0.8) continue;
      const y = 0.02 + r() * 0.3 - (Math.cos(theta) < -0.2 ? r() * 0.18 : 0);
      const rad = HEAD_R * (1.02 + r() * 0.22) * (y > 0.24 ? 0.75 : 1);
      out.push({ p: [Math.sin(theta) * rad, HEAD_R + y - 0.06, Math.cos(theta) * rad - 0.03], s: 0.05 + r() * 0.035 });
    }
    // crown
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      out.push({ p: [Math.sin(a) * 0.07, HEAD_R * 2 - 0.01 + r() * 0.02, Math.cos(a) * 0.07 - 0.02], s: 0.06 + r() * 0.02 });
    }
    return out;
  }, [seed]);
  return (
    <group>
      {blobs.map((b, i) => (
        <Toon key={i} geometry={geo.sphere(Math.round(b.s * 1000) / 1000, 16)} color={color} position={b.p} outline={0.012} />
      ))}
    </group>
  );
};

const SlickHair: React.FC<{ color: string }> = ({ color }) => (
  <group>
    {/* swept-back cap with a quiff */}
    {/* set back from the face so the hairline never z-fights the forehead */}
    <Toon geometry={geo.sphere(HEAD_R * 1.07)} color={color} position={[0, HEAD_R + 0.045, -0.055]} scale={[1, 0.95, 1]} />
    <Toon geometry={geo.capsule(0.05, 0.13)} color={color} position={[0, HEAD_R * 2.02, 0.03]} rotation={[0, 0, Math.PI / 2]} outline={0.012} />
  </group>
);

const Face: React.FC<{ spec: HumanoidSpec }> = ({ spec }) => {
  const eyeY = HEAD_R * 1.05;
  const z = HEAD_R * 0.86;
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.055, eyeY, z]}>
          <Toon geometry={geo.sphere(0.03, 16)} color="#FFFFFF" outline={0.006} scale={[1, 1.15, 0.6]} />
          <Toon geometry={geo.sphere(0.017, 12)} color={INK} outline={0} position={[0, -0.002, 0.016]} />
          <Toon geometry={geo.sphere(0.005, 8)} color="#FFFFFF" outline={0} position={[0.006, 0.007, 0.03]} />
          {/* brow */}
          <Toon geometry={geo.capsule(0.009, 0.04)} color={spec.hairStyle === "slick" ? spec.hair : INK} outline={0} position={[0, 0.05, 0.012]} rotation={[0, 0, Math.PI / 2 + sx * 0.12]} />
          {spec.glasses ? <Toon geometry={geo.torus(0.042, 0.007)} color={spec.glasses} outline={0} position={[0, 0, 0.03]} /> : null}
        </group>
      ))}
      {spec.glasses ? <Toon geometry={geo.capsule(0.006, 0.02)} color={spec.glasses} outline={0} position={[0, eyeY + 0.005, z + 0.03]} rotation={[0, 0, Math.PI / 2]} /> : null}
      {/* nose */}
      <Toon geometry={geo.sphere(0.024, 12)} color={spec.skin} outline={0.006} position={[0, HEAD_R * 0.86, HEAD_R * 0.98]} scale={[0.9, 1, 1]} />
      {/* smile: a short arc */}
      <Toon geometry={geo.torus(0.04, 0.007, Math.PI * 0.7)} color="#7A2E2E" outline={0} position={[0, HEAD_R * 0.64, HEAD_R * 0.9]} rotation={[0.25, 0, Math.PI + Math.PI * 0.15]} />
      {spec.moustache
        ? [-1, 1].map((sx) => (
            <Toon key={sx} geometry={geo.capsule(0.012, 0.05)} color={spec.moustache!} outline={0.005} position={[sx * 0.03, HEAD_R * 0.74, HEAD_R * 0.97]} rotation={[0, 0, Math.PI / 2 - sx * 0.35]} />
          ))
        : null}
      {/* ears */}
      {[-1, 1].map((sx) => (
        <Toon key={sx} geometry={geo.sphere(0.03, 12)} color={spec.skin} outline={0.008} position={[sx * HEAD_R * 0.98, HEAD_R * 0.95, 0]} scale={[0.6, 1, 0.8]} />
      ))}
    </group>
  );
};

export const Humanoid: React.FC<{
  spec: HumanoidSpec;
  pose?: Pose;
  position?: Vec3;
  /** Facing, degrees about Y (0 = facing +Z). */
  yaw?: number;
  slots?: Slots;
}> = ({ spec, pose = REST, position = [0, 0, 0], yaw = 0, slots = {} }) => {
  const s = spec.scale ?? 1;
  const b = spec.build ?? 1;
  const top = spec.coat?.color ?? spec.shirt;
  const shirtMap = spec.stripe ? stripes(spec.shirt, spec.stripe, 7) : undefined;
  const hipW = 0.085 * b;
  const shW = 0.2 * b;
  const raincoat = spec.coat?.style === "raincoat";
  const coatLen = raincoat ? 0.8 : 0.66;
  const gap = raincoat ? 0.55 : 0.75; // radians of open front
  const foot = (
    <Toon geometry={geo.rbox(0.1, 0.075, 0.23, 0.035)} color={spec.shoes} position={[0, -0.035, 0.045]} />
  );
  const hand = (slot: React.ReactNode) => (
    <group>
      <Toon geometry={geo.sphere(0.05, 16)} color={spec.skin} position={[0, -0.03, 0]} scale={[0.85, 1.1, 0.95]} outline={0.01} />
      {slot}
    </group>
  );

  return (
    <group position={position} rotation={[0, yaw * D, 0]} scale={s}>
      <group position={[0, LEG + pose.hipsY, 0]} rotation={rot(pose.hips)}>
        {/* pelvis */}
        <Toon geometry={geo.capsule(0.13 * b, 0.05)} color={spec.pants} position={[0, 0.02, 0]} scale={[1.05, 0.9, 0.8]} />
        <Limb kind="leg" pose={pose.legL} at={[hipW, 0, 0]} upper={THIGH} lower={SHIN} r={0.068} upperColor={spec.pants} lowerColor={spec.pants} end={foot} />
        <Limb kind="leg" pose={pose.legR} at={[-hipW, 0, 0]} upper={THIGH} lower={SHIN} r={0.068} upperColor={spec.pants} lowerColor={spec.pants} end={foot} />

        <group position={[0, 0.06, 0]} rotation={rot(pose.spine)}>
          {/* torso: shirt shows in the coat's open front */}
          <Toon geometry={geo.capsule(0.135 * b, 0.27)} color={spec.shirt} map={shirtMap} position={[0, 0.24, 0]} scale={[1, 1, 0.82]} />
          {spec.vest ? (
            <Toon geometry={geo.cyl(0.142 * b, 0.15 * b, 0.4, 32, true, 0.35, Math.PI * 2 - 0.7)} color={spec.vest} side={THREE.DoubleSide} position={[0, 0.2, 0]} scale={[1, 1, 0.85]} outline={0.01} />
          ) : null}
          {spec.coat ? (
            <>
              <Toon
                geometry={geo.cyl(0.155 * b, (raincoat ? 0.245 : 0.18) * b, coatLen, 32, true, gap / 2, Math.PI * 2 - gap)}
                color={spec.coat.color}
                side={THREE.DoubleSide}
                position={[0, 0.5 - coatLen / 2, 0]}
                scale={[1, 1, 0.86]}
              />
              {/* shoulders / collar */}
              <Toon geometry={geo.capsule(0.11 * b, 0.22 * b)} color={spec.coat.color} position={[0, SHOULDER_Y + 0.01, -0.01]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]} />
              {[-1, 1].map((sx) => (
                <Toon key={sx} geometry={geo.rbox(0.05, 0.2, 0.03, 0.012)} color={spec.coat!.color} position={[sx * 0.075, 0.39, 0.105]} rotation={[0.15, 0, sx * -0.35]} outline={0.008} />
              ))}
            </>
          ) : (
            <Toon geometry={geo.capsule(0.1 * b, 0.2 * b)} color={spec.shirt} map={shirtMap} position={[0, SHOULDER_Y, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]} />
          )}
          {spec.bowtie
            ? [-1, 1].map((sx) => (
                <Toon key={sx} geometry={geo.cone(0.035, 0.06, 12)} color={spec.bowtie!} outline={0.006} position={[sx * 0.028, NECK_Y - 0.02, 0.12]} rotation={[0, 0, (sx * Math.PI) / 2]} />
              ))
            : null}
          <Limb kind="arm" pose={pose.armL} at={[shW, SHOULDER_Y, 0]} upper={UPPER} lower={FORE} r={0.055} upperColor={top} lowerColor={top} end={hand(slots.handL)} />
          <Limb kind="arm" pose={pose.armR} at={[-shW, SHOULDER_Y, 0]} upper={UPPER} lower={FORE} r={0.055} upperColor={top} lowerColor={top} end={hand(slots.handR)} />
          {slots.spine}
          {/* neck + head */}
          <Toon geometry={geo.cyl(0.05, 0.055, 0.1, 16)} color={spec.skin} position={[0, NECK_Y + 0.02, 0]} outline={0.01} />
          <group position={[0, NECK_Y + 0.05, 0]} rotation={rot(pose.head)}>
            <Toon geometry={geo.sphere(HEAD_R)} color={spec.skin} position={[0, HEAD_R, 0]} scale={[0.96, 1.08, 1]} />
            <Face spec={spec} />
            {spec.hairStyle === "curly" ? <CurlyHair color={spec.hair} seed={spec.seed ?? 7} /> : <SlickHair color={spec.hair} />}
            {slots.head}
          </group>
        </group>
      </group>
    </group>
  );
};

/** Rest proportions in metres at scale 1, for placing held props and cameras. */
export const PROPORTIONS = { LEG, THIGH, SHIN, UPPER, FORE, SHOULDER_Y, NECK_Y, HEAD_R };
