// What only riddle #001 needs: the phone, its case, the students' caps and the sums' bracket and arrow.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Flat, geo, Humanoid, idlePose, PROPORTIONS, Toon, type HumanoidSpec, type Pose, type Vec3 } from "../../../src/three";
import { outlineMat } from "../../../src/three/toon";
import { Face, type FaceState } from "../../../src/three/riddle";

const D = Math.PI / 180;
const CORAL = "#FF6B5A";
const CORAL_IN = "#E04E45";

type Slab = { position?: Vec3; yaw?: number; lean?: number; tip?: number; squash?: number; scale?: number; face: FaceState; line?: number };
/** Squash about the bottom edge, which rests on y = 0. */
const Stand: React.FC<Omit<Slab, "face"> & { children: React.ReactNode }> = ({ position = [0, 0, 0], yaw = 0, lean = 0, tip = 0, squash = 0, scale = 1, children }) => (
  <group position={position} rotation={[tip * D, yaw * D, -lean * D]} scale={scale}>
    <group scale={[1 + squash * 0.6, 1 - squash, 1 + squash * 0.6]}>{children}</group>
  </group>
);

/** 0.78 x 1.55, no brand: a bright screen with a face on it. */
export const Phone: React.FC<Slab> = ({ face, line = 1, ...p }) => (
  <Stand {...p}>
    <Toon geometry={geo.rbox(0.8, 1.56, 0.13, 0.06)} color="#2A2A3C" position={[0, 0.78, 0]} outline={0.018 * line} />
    <Toon geometry={geo.rbox(0.015, 0.2, 0.05, 0.006)} color="#8F93A8" position={[0.404, 1.05, 0]} outline={0.006 * line} />
    <Flat geometry={geo.rbox(0.7, 1.45, 0.012, 0.005)} color="#1FB6C9" position={[0, 0.78, 0.066]} />
    <Flat geometry={geo.rbox(0.7, 0.5, 0.012, 0.005)} color="#49D6DE" position={[0, 1.255, 0.067]} />
    <Flat geometry={geo.capsule(0.022, 0.09)} color="#14101A" position={[0, 1.425, 0.074]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.1]} />
    {[-1.5, -0.5, 0.5, 1.5].map((k, i) => (
      <Flat key={k} geometry={geo.rbox(0.115, 0.115, 0.01, 0.004)} color={["#FFD23F", "#FF6B5A", "#FFFFFF", "#7C5CF0"][i]} position={[k * 0.155, 0.17, 0.073]} />
    ))}
    <group position={[0, 0.98, 0.075]}>
      <Face state={face} size={0.125} skin="#1FB6C9" mouthY={-2.1} line={0.011 * line} />
    </group>
  </Stand>
);

const rrect = (w: number, h: number, r: number, cx = 0, cy = 0, path: THREE.Path = new THREE.Shape()) => {
  const x = cx - w / 2;
  const y = cy - h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r);
  path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h);
  path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
};
/** The same shape with welded, smooth normals: an outline hull without gaps at the edges. */
const hullOf = (g: THREE.BufferGeometry) => {
  const h = new THREE.BufferGeometry().setAttribute("position", g.getAttribute("position"));
  const m = mergeVertices(h, 1e-4);
  m.computeVertexNormals();
  return m;
};
let shell: { back: THREE.BufferGeometry; rim: THREE.BufferGeometry; hull: THREE.BufferGeometry } | undefined;
const caseShell = () => {
  if (shell) return shell;
  const opts = { curveSegments: 12, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 };
  const back = rrect(0.86, 1.62, 0.13) as THREE.Shape;
  back.holes.push(rrect(0.25, 0.34, 0.07, 0.22, 0.53, new THREE.Path()));
  const rim = rrect(0.88, 1.64, 0.14) as THREE.Shape;
  rim.holes.push(rrect(0.77, 1.53, 0.09, 0, 0, new THREE.Path()));
  const rimGeo = new THREE.ExtrudeGeometry(rim, { ...opts, depth: 0.15 });
  return (shell = { back: new THREE.ExtrudeGeometry(back, { ...opts, depth: 0.03 }), rim: rimGeo, hull: hullOf(rimGeo) });
};
/** An empty phone case seen from its open side: raised rim, camera cut-out. */
export const PhoneCase: React.FC<Slab> = ({ face, line = 1, ...p }) => {
  const g = caseShell();
  return (
    <Stand {...p}>
      <group position={[0, 0.83, -0.08]}>
        <Toon geometry={g.back} color={CORAL_IN} outline={0.014 * line} />
        <Toon geometry={g.rim} color={CORAL} outline={0} />
        <mesh geometry={g.hull} material={outlineMat(0.018 * line, undefined, true)} />
        <group position={[-0.03, 0.02, 0.06]}>
          <Face state={face} size={0.115} skin={CORAL_IN} mouthY={-2.1} line={0.011 * line} />
        </group>
      </group>
    </Stand>
  );
};

/** Curly bracket over the two, opening downward: `open` 0..1 grows it from the middle. Width `w`, tip at y = 0. */
export const Bracket: React.FC<{ w: number; open: number; position: Vec3; color?: string }> = ({ w, open, position, color = "#FFFFFF" }) => {
  const g = useMemo(() => {
    const h = w / 2;
    const half = [[0, 0], [0.06, -0.12], [0.18, -0.19], [h * 0.5, -0.21], [h - 0.16, -0.22], [h - 0.03, -0.3], [h, -0.46]];
    const pts = [...half.slice(1).reverse().map(([x, y]) => [-x, y]), ...half].map(([x, y]) => new THREE.Vector3(x, y, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.4), 120, 0.036, 12);
  }, [w]);
  return open < 0.02 ? null : (
    <group position={position} scale={[open, Math.min(1.15, 0.4 + 0.6 * open), 1]}>
      <Toon geometry={g} color={color} />
      <Toon geometry={geo.sphere(0.052, 18)} color={color} position={[0, -0.005, 0]} />
      {[-1, 1].map((s) => (
        <Toon key={s} geometry={geo.sphere(0.036, 14)} color={color} position={[(s * w) / 2, -0.46, 0]} outline={0.01} />
      ))}
    </group>
  );
};

/** Vertical double arrow from y = 0 up to h. */
export const GapArrow: React.FC<{ h: number; position: Vec3; color?: string }> = ({ h, position, color = "#FFFFFF" }) =>
  h < 0.5 ? null : (
    <group position={position}>
      <Toon geometry={geo.cyl(1, 1, 1, 20)} color={color} position={[0, h / 2, 0]} scale={[0.04, h - 0.36, 0.04]} />
      <Toon geometry={geo.cone(0.13, 0.22, 24)} color={color} position={[0, h - 0.11, 0]} />
      <Toon geometry={geo.cone(0.13, 0.22, 24)} color={color} position={[0, 0.11, 0]} rotation={[Math.PI, 0, 0]} />
    </group>
  );

// ---------------------------------------------------------------- students
const R = PROPORTIONS.HEAD_R;
/** Square graduation cap; `lift` 0..1 pops it off the head. */
const Cap: React.FC<{ lift?: number; swing?: number }> = ({ lift = 0, swing = 0 }) => (
  <group position={[0, R * (1.74 + lift * 1.6), -0.012]} rotation={[-0.1 - lift * 0.3, 0.12, lift * 0.25]} scale={1.12}>
    <Toon geometry={geo.cyl(R * 0.95, R * 1.06, R * 0.8, 32)} color="#0C6F68" position={[0, -R * 0.06, 0]} scale={[1, 1, 1.16]} />
    <Toon geometry={geo.rbox(R * 2.9, 0.022, R * 2.9, 0.008)} color="#118479" position={[0, R * 0.36, 0]} rotation={[0, Math.PI / 4, 0]} />
    <Toon geometry={geo.sphere(0.018, 12)} color="#FFD23F" position={[0, R * 0.46, 0]} outline={0.006} />
    <group position={[R * 1.35, R * 0.42, R * 0.5]} rotation={[0, 0, swing]}>
      <Toon geometry={geo.capsule(0.009, 0.13)} color="#FFD23F" position={[0, -0.07, 0]} outline={0.006} />
      <Toon geometry={geo.cone(0.028, 0.07, 12)} color="#FFD23F" position={[0, -0.16, 0]} outline={0.006} />
    </group>
  </group>
);

const GOWN = "#149C8E";
/** The skirt of the gown and a gold stole, in the spine's frame. */
const Gown: React.FC<{ /** Spine pitch in degrees: the skirt hangs straight whatever the back does. */ pitch: number }> = ({ pitch }) => (
  <group>
    <group rotation={[-pitch * D, 0, 0]}>
      <Toon geometry={geo.cyl(0.168, 0.275, 0.86, 36)} color={GOWN} position={[0, -0.28, 0]} scale={[1, 1, 0.78]} />
    </group>
    {[-1, 1].map((s) => (
      <group key={s}>
        <Toon geometry={geo.rbox(0.062, 0.4, 0.02, 0.008)} color="#FFD23F" position={[s * 0.068, 0.27, 0.142]} rotation={[0.02, 0, s * 0.1]} outline={0.006} />
        <Toon geometry={geo.rbox(0.062, 0.26, 0.02, 0.008)} color="#FFD23F" position={[s * 0.088, -0.04, 0.153]} rotation={[-0.09, 0, 0]} outline={0.006} />
      </group>
    ))}
  </group>
);
const SKINS = ["#D39B74", "#F0C39C", "#8A5A3C", "#E3AE86", "#B97F58"];
const HAIRS = ["#1E1612", "#5A3420", "#2A1C16", "#B5783A", "#120F14"];
const spec = (i: number): HumanoidSpec => ({
  skin: SKINS[(i * 3) % 5],
  hair: HAIRS[(i * 2 + 1) % 5],
  hairStyle: "short",
  shirt: GOWN,
  trim: "#FFFFFF",
  pants: "#1F3A5F",
  shoes: "#14101A",
  proportions: "hero",
  scale: [1, 0.95, 1.03, 0.98][i % 4],
  seed: i + 3,
});

export const Student: React.FC<{ i: number; f: number; position: Vec3; pose?: (p: Pose) => Pose; mouth?: number; brow?: number; lift?: number; hop?: number; yaw?: number }> = ({ i, f, position, pose = (p) => p, mouth = 0, brow = 0, lift = 0, hop = 0, yaw = 0 }) => {
  const p = pose(idlePose(f + i * 17, 56 + i));
  return (
  <Humanoid
    spec={spec(i)}
    position={[position[0], position[1] + hop, position[2]]}
    yaw={yaw}
    pose={p}
    expr={{ mouth, brow }}
    slots={{ spine: <Gown pitch={p.spine[0]} />, head: <Cap lift={lift} swing={0.25 * Math.sin(f * 0.2 + i)} /> }}
  />
  );
};

/** Speech bubble with typing dots, tail at the bottom right, centred on the origin. */
export const CommentBubble: React.FC<{ f: number; position: Vec3; scale: number; lean?: number }> = ({ f, position, scale, lean = 0 }) =>
  scale < 0.02 ? null : (
    <group position={position} scale={scale} rotation={[0, 0, lean * D]}>
      <Toon geometry={geo.cone(0.17, 0.4, 3)} color="#FFFFFF" position={[0.36, -0.46, 0]} rotation={[0, 0, Math.PI + 0.45]} scale={[1, 1, 0.3]} />
      <Toon geometry={geo.rbox(1.35, 0.85, 0.16, 0.079)} color="#FFFFFF" />
      {[-1, 0, 1].map((k) => (
        <Flat key={k} geometry={geo.sphere(0.1, 24)} color="#5B3FD6" position={[k * 0.34, 0.11 * Math.max(0, Math.sin(f * 0.3 - (k + 1) * 0.9)), 0.1]} scale={[1, 1, 0.3]} />
      ))}
    </group>
  );
