/** The referee ("you"): all-black kit, whistle and signal poses. Shared by the shots and the look-dev stills. */
import React from "react";
import { HAND_POSES, Humanoid, idlePose, layerPose, mixHand, Whistle, type HumanoidSpec, type Pose, type Vec3 } from "../../../src/three";

export const REFEREE: HumanoidSpec = { skin: "#C98E68", hair: "#241812", hairStyle: "short", shirt: "#16161D", pants: "#16161D", socks: "#16161D", shoes: "#1B1B22", shortSleeves: true, scale: 1.0, build: 1.0, proportions: "hero", trim: "#FFD23F" };
/** Wrist twist for the whistle hand (degrees). */
const WHISTLE_TWIST = 0;
/** Hero: the whistle sits between the lips (head frame) and the hand pinches just under it. */
const WHISTLE_IN_MOUTH: Vec3 = [0, 0.069, 0.215];
const whistleUpHero = (t: number): Partial<Pose> => ({ armR: { root: [-62 * t, 52 * t, -10 * t], mid: 96 * t } });
export const REF_SPOT: Vec3 = [0, 0, -30];
/** Right hand up at the mouth holding the whistle. */
const whistleUp = (t: number): Partial<Pose> => ({ armR: { root: [-72 * t, 48 * t, -12 * t], mid: 114 * t } });
/** Left arm straight up (the stop / attention signal). */
const armUp = (t: number): Partial<Pose> => ({ armL: { root: [-168 * t, 0, 8 + 4 * t], mid: 6 } });
/** Right hand cupped to the ear (listening to the VAR). */
const handToEar = (t: number): Partial<Pose> => ({ armR: { root: [-93 * t, 15 * t, -57 * t], mid: 126 * t }, head: [0, 0, -6 * t] });
export const Referee: React.FC<{ frame: number; whistle?: number; arm?: number; ear?: number; blow?: number; yaw?: number; position?: Vec3; spec?: HumanoidSpec }> = ({
  frame,
  whistle = 0,
  arm = 0,
  ear = 0,
  blow = 0,
  yaw = 0,
  position = REF_SPOT,
  spec = REFEREE,
}) => {
  let pose = idlePose(frame, 46);
  const hero = spec.proportions === "hero";
  if (whistle) pose = layerPose(pose, (hero ? whistleUpHero : whistleUp)(whistle));
  if (arm) pose = layerPose(pose, armUp(arm));
  if (ear) pose = layerPose(pose, handToEar(ear));
  return (
    <Humanoid
      spec={spec}
      position={position}
      yaw={yaw}
      pose={pose}
      expr={{ mouth: blow ? 0.25 : 0, brow: 12 + 10 * blow }}
      hands={{
        // raised hand flat with the palm to the pitch; whistle pinched; cupped at the ear
        L: { pose: mixHand(HAND_POSES.relaxed, HAND_POSES.flat, arm), twist: -90 * arm },
        R: { pose: ear > whistle ? mixHand(HAND_POSES.relaxed, HAND_POSES.cup, ear) : mixHand(HAND_POSES.relaxed, HAND_POSES.pinch, whistle), twist: WHISTLE_TWIST * whistle },
      }}
      slots={
        whistle > 0.05
          ? hero
            ? { head: <Whistle position={WHISTLE_IN_MOUTH} rotation={[0, 90, 0]} size={0.75} lanyard={false} /> }
            : { handR: <Whistle position={[0.02, 0.02, 0.07]} rotation={[0, -90, 0]} size={1.5} lanyard={false} /> }
          : {}
      }
    />
  );
};
