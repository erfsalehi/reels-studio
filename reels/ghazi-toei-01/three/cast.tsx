// The two men of قاضی تویی ep 1, with what they wear and hold.
import React from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Beanie, EyeMask, geo, HAND_POSES, Humanoid, Moustache, Toon, type Expression, type HandSet, type HumanoidSpec, type Pose, type Vec3 } from "../../../src/three";

export const THIEF: HumanoidSpec = {
  skin: "#D9A27E",
  hair: "#1E1612",
  hairStyle: "slick",
  shirt: "#27305F",
  stripe: "#F4F1E8",
  pants: "#34303F",
  shoes: "#F4F1E8",
  trim: "#27305F",
  plainShirt: true,
  proportions: "hero",
  build: 0.9,
  scale: 0.98,
};
/** After the shock: sooty. */
export const THIEF_BURNT: HumanoidSpec = { ...THIEF, skin: "#A39C9B", stripe: "#B9B2AE", shirt: "#1E2342", shoes: "#8F8A88" };
export const OWNER: HumanoidSpec = {
  skin: "#E0A581",
  hair: "#B9B6BE",
  hairStyle: "curly",
  shirt: "#F4F7FD",
  pants: "#5FA8DC",
  pantsStripe: "#F6F4EC",
  shoes: "#8A5230",
  shortSleeves: true,
  plainShirt: true,
  trim: "#D8DCE6",
  proportions: "hero",
  build: 1.16,
  scale: 0.99,
};

type Who = { pose?: Pose; position?: Vec3; yaw?: number; expr?: Expression; hands?: Partial<Record<"L" | "R", HandSet>> };
const D = Math.PI / 180;

const Sack: React.FC = () => (
  <group position={[0.02, 0.2, -0.27]} rotation={[0, 0, 0.12]}>
    <Toon geometry={geo.sphere(0.2, 24)} color="#C79A5B" scale={[1.05, 1.15, 0.85]} />
    <Toon geometry={geo.cone(0.09, 0.16, 16)} color="#C79A5B" position={[0.02, 0.27, 0]} rotation={[Math.PI, 0, 0]} outline={0.012} />
    <Toon geometry={geo.torus(0.05, 0.014)} color="#7A4B26" position={[0.02, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} outline={0.006} />
  </group>
);

/** Plaster from the knee to the foot. */
const Plaster: React.FC = () => (
  <group>
    <Toon geometry={geo.cyl(0.092, 0.084, 0.33, 28)} color="#FFFFFF" position={[0, -0.2, 0]} />
    <Toon geometry={geo.rbox(0.15, 0.1, 0.2, 0.045)} color="#FFFFFF" position={[0, -0.38, 0.035]} />
    {[-0.09, -0.19, -0.29].map((y) => (
      <Toon key={y} geometry={geo.torus(0.089, 0.005)} color="#AEB4C6" position={[0, y, 0]} rotation={[Math.PI / 2 + 0.2, 0, 0]} outline={0} />
    ))}
  </group>
);

export const Thief: React.FC<Who & { burnt?: boolean; sack?: boolean; lift?: number; plaster?: boolean }> = ({ burnt, sack, lift = 0, plaster, ...who }) => (
  <Humanoid
    spec={burnt ? THIEF_BURNT : THIEF}
    {...who}
    slots={{
      head: (
        <>
          <EyeMask />
          <Beanie lift={lift} />
        </>
      ),
      spine: sack ? <Sack /> : null,
      shinR: plaster ? <Plaster /> : null,
      handR: plaster ? <CrutchCuff /> : null,
    }}
  />
);

const METAL = "#D5DEEE";
/** The lower part of an elbow crutch, from its foot on the floor up to the hand grip `h` metres along; `lean` degrees toward +X at the top. */
export const Crutch: React.FC<{ position?: Vec3; lean?: number; pitch?: number; h: number }> = ({ position, lean = 0, pitch = 0, h }) => (
  <group position={position} rotation={[pitch * D, 0, -lean * D]}>
    <Toon geometry={geo.cyl(0.021, 0.021, h, 14)} color={METAL} position={[0, h / 2, 0]} outline={0.011} />
    <Toon geometry={geo.cyl(0.027, 0.027, 0.05, 14)} color="#8A93AC" position={[0, h * 0.45, 0]} outline={0.008} />
    <Toon geometry={geo.cyl(0.028, 0.034, 0.06, 14)} color="#23202E" position={[0, 0.03, 0]} outline={0.009} />
  </group>
);
/** Its upper part, in the wrist's frame: the grip across the palm, the post behind the forearm and the cuff round it. */
const CrutchCuff: React.FC = () => (
  <group>
    <Toon geometry={geo.capsule(0.018, 0.13)} color="#23202E" position={[0.03, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} outline={0.009} />
    <Toon geometry={geo.cyl(0.018, 0.018, 0.29, 12)} color={METAL} position={[0.01, 0.06, -0.085]} outline={0.01} />
    <Toon geometry={geo.cyl(0.082, 0.078, 0.055, 28)} color="#8A93AC" position={[0, 0.18, 0]} outline={0.011} />
  </group>
);

const soleGeo = (() => {
  // a foot's outline, heel at the origin, toe toward -Y
  const p: [number, number][] = [[0, 0.01], [0.042, -0.01], [0.048, -0.06], [0.04, -0.13], [0.056, -0.2], [0.058, -0.26], [0.034, -0.315], [-0.006, -0.325], [-0.044, -0.295], [-0.056, -0.24], [-0.046, -0.17], [-0.038, -0.12], [-0.046, -0.05], [-0.036, -0.005]];
  const shape = new THREE.Shape(new THREE.SplineCurve([...p, p[0]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 });
  g.translate(0, 0, -0.007);
  // shared corners, or the outline hull splits open along the edge
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  const closed = mergeVertices(g, 1e-4);
  closed.computeVertexNormals();
  return closed;
})();
/** The plastic slipper every Iranian child knows: heel at the origin, toe toward -Y, the strap on +Z. */
export const Slipper: React.FC = () => (
  <group scale={1.12}>
    <Toon geometry={soleGeo} color="#E8452F" outline={0.01} />
    <Toon geometry={geo.cyl(0.06, 0.056, 0.1, 28, true, -Math.PI / 2, Math.PI)} color="#FFE23F" side={THREE.DoubleSide} position={[0, -0.2, 0.008]} scale={[1, 1, 1.15]} outline={0.012} />
  </group>
);

/** The wrist turned so the slipper's strap faces forward; the sole stays flat on the palm. */
const SLIPPER_TURN = 55;
export const Owner: React.FC<Who & { slipper?: boolean }> = ({ slipper, hands, ...who }) => (
  <Humanoid spec={OWNER} {...who} hands={slipper ? { ...hands, R: { ...hands?.R, pose: HAND_POSES.grip, twist: SLIPPER_TURN } } : hands} slots={{ head: <Moustache />, handR: slipper ? <group position={[0.01, -0.045, -0.0145]} rotation={[0, (90 + SLIPPER_TURN) * D, 0]}><Slipper /></group> : null }} />
);
