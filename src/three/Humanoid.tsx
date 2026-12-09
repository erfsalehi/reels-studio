import React, { useMemo } from "react";
import * as THREE from "three";
import { geo, INK, stripes, Toon } from "./toon";
import { Hand, HAND_POSES, type HandPose } from "./Hand";
import { HeroHead } from "./heroHead";
import { Cuff, HERO_LIMBS, HeroShorts, HeroStripes, HeroTorso, limbGeo, limbRadius, neckGeo, Sleeve, type LimbProfile } from "./heroBody";
import { REST, rng, type LimbPose, type Pose, type Rot, type Vec3 } from "./motion";

/**
 * A posable cartoon humanoid built from primitives (about 5.5 heads tall), toon-shaded and outlined.
 * It faces +Z; its left is +X. Pose it with a `Pose` from motion.ts (walkPose, idlePose, layered
 * gestures). Props a character holds go in `slots`, which move with that joint.
 */

export type HumanoidSpec = {
  skin: string;
  hair: string;
  hairStyle: "curly" | "slick" | "short";
  /** Shirt colour; with `stripe`, a striped shirt. */
  shirt: string;
  stripe?: string;
  /** Long open coat or a suit jacket (shorter, narrower opening). */
  coat?: { color: string; style: "raincoat" | "jacket" };
  vest?: string;
  pants: string;
  /** Second colour of vertically striped trousers (pyjamas). */
  pantsStripe?: string;
  /** Hero proportions: no inked cloth folds on the shirt (they read as glitches on white or striped cloth). */
  plainShirt?: boolean;
  shoes: string;
  glasses?: string;
  moustache?: string;
  bowtie?: string;
  /** Football kit: socks colour (shins), captain's armband on the left arm, keeper gloves, a beard. */
  socks?: string;
  armband?: string;
  gloves?: string;
  beard?: string;
  /** Short sleeves: forearms show skin (football shirts). */
  shortSleeves?: boolean;
  /** Kit trim (hero): collar, sleeve hems, shorts waistband. */
  trim?: string;
  /** Overall height multiplier (1 = about 1.72 m). */
  scale?: number;
  /** Shoulder/hip width multiplier: < 1 slim, > 1 broad. */
  build?: number;
  seed?: number;
  /**
   * toon (default): the house cartoon, about 5.5 heads tall with ball hands. hero: comic-book proportions,
   * about 7 heads, an egg-shaped head with a jaw, broad chest and shoulders, five-finger hands.
   */
  proportions?: "toon" | "hero";
};

/** Hero hands: a finger pose, and a wrist twist in degrees about the forearm (+ turns the palm forward on the right, back on the left). */
export type HandSet = { pose?: HandPose; twist?: number; /** Wrist bend in degrees: + curls toward the palm, - bends the hand back. */ bend?: number };

/** handL/handR: wrist frame; shinL/shinR: knee frame, the shin along -Y (a plaster cast, a knee pad). */
type Slots = Partial<Record<"spine" | "handL" | "handR" | "head" | "shinL" | "shinR", React.ReactNode>>;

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
  /** A band around the upper part (captain's armband). */
  band?: string;
  /** Cloth over the top of the upper part (a short sleeve, a shorts leg), in the upper part's frame. */
  cover?: React.ReactNode;
  /** Something at the top of the lower part (a sock top), in its frame. */
  lowerTop?: React.ReactNode;
  /** Cloth pattern for both parts (striped pyjamas); the colours are then in the texture. */
  map?: THREE.Texture;
  /** Colour of rings around both parts (the sleeves of a striped jumper). */
  rings?: string;
  /** Sculpted segments (hero) instead of capsules: the radius along each part, and a swell on the back of the lower one (a calf). */
  shape?: { upper: LimbProfile; lower: LimbProfile; back?: number };
}> = ({ pose, at, upper, lower, r, upperColor, lowerColor, kind, end, band, cover, lowerTop, map, rings, shape }) => {
  const ru = (t: number) => (shape ? limbRadius(shape.upper, t) : r);
  const rl = (t: number) => (shape ? limbRadius(shape.lower, t) : r * 0.88);
  const ring = (radius: number, y: number) => <Toon key={y} geometry={geo.cyl(Math.round(radius * 1035) / 1000, Math.round(radius * 1035) / 1000, 0.045, 24, true)} color={rings!} position={[0, y, 0]} outline={0} />;
  const bandR = cover && shape ? ru(0.3) + 0.011 : cover ? r * 1.26 : ru(0.45) * 1.12;
  return (
    <group position={at} rotation={rot(pose.root)}>
      {shape ? (
        <Toon geometry={limbGeo(shape.upper, upper)} color={map ? "#FFFFFF" : upperColor} map={map} />
      ) : (
        <Toon geometry={geo.capsule(r, upper - r)} color={map ? "#FFFFFF" : upperColor} map={map} position={[0, -upper / 2, 0]} />
      )}
      {rings ? [0.3, 0.62].map((k) => ring(ru(k), -upper * k)) : null}
      {cover}
      {band ? <Toon geometry={geo.cyl(bandR, bandR * (cover ? 1.03 : 1), cover ? 0.055 : 0.06, 24)} color={band} position={[0, -upper * (cover ? 0.3 : 0.45), 0]} outline={0.006} /> : null}
      <group position={[0, -upper, 0]} rotation={[(kind === "leg" ? pose.mid : -pose.mid) * D, 0, 0]}>
        {shape ? (
          <Toon geometry={limbGeo(shape.lower, lower, { back: shape.back })} color={map ? "#FFFFFF" : lowerColor} map={map} />
        ) : (
          <Toon geometry={geo.capsule(r * 0.88, lower - r)} color={map ? "#FFFFFF" : lowerColor} map={map} position={[0, -lower / 2, 0]} />
        )}
        {rings ? [0.22, 0.6].map((k) => ring(rl(k), -lower * k)) : null}
        {lowerTop}
        <group position={[0, -lower, 0]}>{end}</group>
      </group>
    </group>
  );
};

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

/** Per-frame face: `mouth` 0..1 opens a shout instead of the smile; `brow` degrees tilts the brows in (anger). */
export type Expression = { mouth?: number; brow?: number };

const ShortHair: React.FC<{ color: string }> = ({ color }) => (
  <Toon geometry={geo.sphere(HEAD_R * 1.04)} color={color} position={[0, HEAD_R + 0.03, -0.035]} scale={[1, 0.92, 1]} outline={0.012} />
);

const Face: React.FC<{ spec: HumanoidSpec; expr?: Expression }> = ({ spec, expr = {} }) => {
  const mouth = expr.mouth ?? 0;
  const brow = expr.brow ?? 0;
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
          <Toon geometry={geo.capsule(0.009, 0.04)} color={spec.hairStyle === "slick" ? spec.hair : INK} outline={0} position={[0, 0.05, 0.012]} rotation={[0, 0, Math.PI / 2 + sx * 0.12 + sx * brow * D]} />
          {spec.glasses ? <Toon geometry={geo.torus(0.042, 0.007)} color={spec.glasses} outline={0} position={[0, 0, 0.03]} /> : null}
        </group>
      ))}
      {spec.glasses ? <Toon geometry={geo.capsule(0.006, 0.02)} color={spec.glasses} outline={0} position={[0, eyeY + 0.005, z + 0.03]} rotation={[0, 0, Math.PI / 2]} /> : null}
      {/* nose */}
      <Toon geometry={geo.sphere(0.024, 12)} color={spec.skin} outline={0.006} position={[0, HEAD_R * 0.86, HEAD_R * 0.98]} scale={[0.9, 1, 1]} />
      {mouth > 0.05 ? (
        // shout: a dark open oval with a tongue
        <group position={[0, HEAD_R * 0.6, HEAD_R * (spec.beard ? 1.1 : 0.9)]} rotation={[0.25, 0, 0]}>
          <Toon geometry={geo.sphere(0.04, 16)} color="#4A1620" outline={0.006} scale={[1.15, 0.35 + 0.9 * mouth, 0.5]} />
          <Toon geometry={geo.sphere(0.022, 12)} color="#D9606A" outline={0} position={[0, -0.018 * mouth, 0.012]} scale={[1.2, 0.6, 0.6]} />
        </group>
      ) : (
        // smile: a short arc
        <Toon geometry={geo.torus(0.04, 0.007, Math.PI * 0.7)} color="#7A2E2E" outline={0} position={[0, HEAD_R * 0.64, HEAD_R * (spec.beard ? 1.1 : 0.9)]} rotation={[0.25, 0, Math.PI + Math.PI * 0.15]} />
      )}
      {spec.beard ? <Toon geometry={geo.sphere(HEAD_R * 0.9, 20)} color={spec.beard} outline={0.01} position={[0, HEAD_R * 0.6, HEAD_R * 0.18]} scale={[1.02, 0.7, 0.95]} /> : null}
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
  expr?: Expression;
  /** Hero proportions only: per-hand finger pose and wrist twist. */
  hands?: Partial<Record<"L" | "R", HandSet>>;
}> = ({ spec, pose = REST, position = [0, 0, 0], yaw = 0, slots = {}, expr, hands = {} }) => {
  const s = spec.scale ?? 1;
  const b = spec.build ?? 1;
  const hero = spec.proportions === "hero";
  const shorts = hero && !!spec.socks;
  const sleeve = (k: string) => (hero && spec.shortSleeves ? <Sleeve key={k} length={UPPER} color={top} trim={spec.trim} /> : undefined);
  const armShape = hero ? { upper: HERO_LIMBS.armUpper, lower: HERO_LIMBS.armLower } : undefined;
  const legShape = hero ? { upper: HERO_LIMBS.legUpper, lower: HERO_LIMBS.legLower, back: 0.3 } : undefined;
  const headScale = hero ? 0.74 : 1;
  const top = spec.coat?.color ?? spec.shirt;
  const shirtMap = spec.stripe ? stripes(spec.shirt, spec.stripe, 7) : undefined;
  const legMap = spec.pantsStripe ? stripes(spec.pants, spec.pantsStripe, 7, true) : undefined;
  const rings = hero && spec.stripe && !spec.shortSleeves ? spec.stripe : undefined;
  const hipW = 0.085 * b;
  const shW = 0.2 * b;
  const raincoat = spec.coat?.style === "raincoat";
  const coatLen = raincoat ? 0.8 : 0.66;
  const gap = raincoat ? 0.55 : 0.75; // radians of open front
  // hero: a boot that stands on the floor (the ankle is 3 cm above it), the toe a little lower than the heel
  const foot = hero ? (
    <group>
      <Toon geometry={geo.rbox(0.094, 0.082, 0.14, 0.038)} color={spec.shoes} position={[0, 0.011, -0.01]} />
      <Toon geometry={geo.rbox(0.098, 0.06, 0.16, 0.029)} color={spec.shoes} position={[0, 0, 0.105]} />
    </group>
  ) : (
    <Toon geometry={geo.rbox(0.1, 0.075, 0.23, 0.035)} color={spec.shoes} position={[0, -0.035, 0.045]} />
  );
  const hand = (slot: React.ReactNode, side: "left" | "right") => (
    <group>
      {hero && !spec.gloves ? (
        // fingers down the arm, back of the hand outward, thumb forward
        <group rotation={[0, ((side === "left" ? 90 : -90) + (hands[side === "left" ? "L" : "R"]?.twist ?? 0)) * D, 0]}>
          <Hand side={side} pose={hands[side === "left" ? "L" : "R"]?.pose ?? HAND_POSES.relaxed} skin={spec.skin} rotation={[hands[side === "left" ? "L" : "R"]?.bend ?? 0, 0, 180]} scale={0.95} line={0.01} />
        </group>
      ) : (
        <Toon geometry={geo.sphere(spec.gloves ? 0.06 : 0.05, 16)} color={spec.gloves ?? spec.skin} position={[0, -0.03, 0]} scale={[0.85, 1.1, 0.95]} outline={0.01} />
      )}
      {slot}
    </group>
  );

  return (
    <group position={position} rotation={[0, yaw * D, 0]} scale={s}>
      <group position={[0, LEG + pose.hipsY, 0]} rotation={rot(pose.hips)}>
        {/* pelvis */}
        {shorts ? (
          <HeroShorts b={b} color={spec.pants} />
        ) : (
          <Toon geometry={geo.capsule(0.13 * b, 0.05)} color={legMap ? "#FFFFFF" : spec.pants} map={spec.pantsStripe ? stripes(spec.pants, spec.pantsStripe, 14, true) : undefined} position={[0, legMap ? -0.015 : 0.02, 0]} scale={[1.05, 0.9, legMap ? 0.7 : 0.8]} />
        )}
        {([["L", 1], ["R", -1]] as const).map(([k, sx]) => (
          <Limb
            key={k}
            kind="leg"
            pose={k === "L" ? pose.legL : pose.legR}
            at={[sx * hipW, 0, 0]}
            upper={THIGH}
            lower={SHIN}
            r={hero ? 0.074 : 0.068}
            upperColor={shorts ? spec.skin : spec.pants}
            lowerColor={spec.socks ?? spec.pants}
            end={foot}
            cover={shorts ? <group position={[sx * 0.008, 0.03, 0]}><Cuff r={0.08} length={THIGH * 0.5} color={spec.pants} flare={1.2} fold={false} /></group> : undefined}
            lowerTop={
              <>
                {shorts ? <Toon geometry={geo.cyl(0.064, 0.066, 0.045, 24)} color={spec.socks!} position={[0, -0.05, -0.004]} outline={0.006} /> : null}
                {k === "L" ? slots.shinL : slots.shinR}
              </>
            }
            map={shorts ? undefined : legMap}
            shape={legShape}
          />
        ))}

        <group position={[0, 0.06, 0]} rotation={rot(pose.spine)}>
          {/* torso: shirt shows in the coat's open front */}
          {hero ? (
            <>
              <HeroTorso b={b} shirt={spec.shirt} trim={spec.trim} neckR={0.066} neckY={NECK_Y} folds={!spec.plainShirt} />
              {spec.stripe ? <HeroStripes b={b} color={spec.stripe} /> : null}
            </>
          ) : (
            <Toon geometry={geo.capsule(0.135 * b, 0.27)} color={spec.shirt} map={shirtMap} position={[0, 0.24, 0]} scale={[1, 1, 0.82]} />
          )}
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
          ) : hero ? null : (
            <Toon geometry={geo.capsule(0.1 * b, 0.2 * b)} color={spec.shirt} map={shirtMap} position={[0, SHOULDER_Y, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.8]} />
          )}
          {spec.bowtie
            ? [-1, 1].map((sx) => (
                <Toon key={sx} geometry={geo.cone(0.035, 0.06, 12)} color={spec.bowtie!} outline={0.006} position={[sx * 0.028, NECK_Y - 0.02, 0.12]} rotation={[0, 0, (sx * Math.PI) / 2]} />
              ))
            : null}
          <Limb kind="arm" pose={pose.armL} at={[shW, SHOULDER_Y, 0]} upper={UPPER} lower={FORE} r={hero ? 0.062 : 0.055} upperColor={hero && spec.shortSleeves ? spec.skin : top} lowerColor={spec.shortSleeves ? spec.skin : top} end={hand(slots.handL, "left")} band={spec.armband} cover={sleeve("L")} rings={rings} shape={armShape} />
          <Limb kind="arm" pose={pose.armR} at={[-shW, SHOULDER_Y, 0]} upper={UPPER} lower={FORE} r={hero ? 0.062 : 0.055} upperColor={hero && spec.shortSleeves ? spec.skin : top} lowerColor={spec.shortSleeves ? spec.skin : top} end={hand(slots.handR, "right")} cover={sleeve("R")} rings={rings} shape={armShape} />
          {slots.spine}
          {/* neck + head */}
          {hero ? (
            <Toon geometry={neckGeo()} color={spec.skin} position={[0, NECK_Y, -0.004]} scale={[1, 1, 0.92]} outline={0.01} />
          ) : (
            <Toon geometry={geo.cyl(0.05, 0.055, 0.1, 16)} color={spec.skin} position={[0, NECK_Y + 0.02, 0]} outline={0.01} />
          )}
          <group position={[0, NECK_Y + (hero ? 0.048 : 0.05), 0]} rotation={rot(pose.head)} scale={headScale}>
            {hero ? (
              <HeroHead R={HEAD_R} skin={spec.skin} hair={spec.hair} beard={spec.beard} mouth={expr?.mouth} brow={expr?.brow} hairStyle={spec.hairStyle} seed={spec.seed ?? 5} />
            ) : (
              <>
                <Toon geometry={geo.sphere(HEAD_R)} color={spec.skin} position={[0, HEAD_R, 0]} scale={[0.96, 1.08, 1]} />
                <Face spec={spec} expr={expr} />
                {spec.hairStyle === "curly" ? <CurlyHair color={spec.hair} seed={spec.seed ?? 7} /> : spec.hairStyle === "short" ? <ShortHair color={spec.hair} /> : <SlickHair color={spec.hair} />}
              </>
            )}
            {slots.head}
          </group>
        </group>
      </group>
    </group>
  );
};

/**
 * Where a hand's grip is (the middle of a closed fist), in the space the humanoid stands in before its
 * position and yaw: for planting a stick, a crutch or a rail in somebody's hand.
 */
export function gripAt(spec: HumanoidSpec, pose: Pose, side: "L" | "R"): Vec3 {
  const sx = side === "L" ? 1 : -1;
  const arm = side === "L" ? pose.armL : pose.armR;
  const turn = (v: THREE.Vector3, r: Rot) => v.applyEuler(new THREE.Euler(...rot(r)));
  const v = new THREE.Vector3(-sx * 0.028, -FORE - 0.07, 0); // the palm faces the body
  turn(v, [-arm.mid, 0, 0]).add(new THREE.Vector3(0, -UPPER, 0));
  turn(v, arm.root).add(new THREE.Vector3(sx * 0.2 * (spec.build ?? 1), SHOULDER_Y, 0));
  turn(v, pose.spine).add(new THREE.Vector3(...([0, 0.06, 0] as Vec3)));
  turn(v, pose.hips).add(new THREE.Vector3(0, LEG + pose.hipsY, 0));
  return v.multiplyScalar(spec.scale ?? 1).toArray() as Vec3;
}

/** Rest proportions in metres at scale 1, for placing held props and cameras. */
export const PROPORTIONS = { LEG, THIGH, SHIN, UPPER, FORE, SHOULDER_Y, NECK_Y, HEAD_R };
