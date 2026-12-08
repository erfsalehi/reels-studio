import React from "react";
import { CameraAttached } from "./stadium";
import { Hand, HAND_POSES } from "./Hand";
import { Flat, geo, Toon } from "./toon";
import type { Vec3 } from "./motion";

/**
 * قاضی تویی's courtroom: a generic room seen from the judge's bench (no state emblem), the gavel and the
 * giant scales. People stand at the origin facing +Z; the judge's eye is around [0, 2.05, 3.6].
 */

const D = Math.PI / 180;
export const WOOD = { dark: "#6B3B22", mid: "#94552F", light: "#B8713F" };
const BRASS = "#E5B23A";

/** Balance scales on a post. `tilt` in degrees: + lowers the left pan (+X is its right). Pans stay level; put things in them with `left`/`right`. */
export const Scales: React.FC<{ tilt?: number; height?: number; arm?: number; drop?: number; pan?: number; left?: React.ReactNode; right?: React.ReactNode; position?: Vec3; scale?: number; line?: number }> = ({
  tilt = 0,
  height = 3.15,
  arm = 1.16,
  drop = 2.25,
  pan = 0.56,
  left,
  right,
  position = [0, 0, 0],
  scale = 1,
  line = 1,
}) => {
  const c = Math.cos(tilt * D);
  const s = Math.sin(tilt * D);
  const o = 0.014 * line;
  return (
    <group position={position} scale={scale}>
      <Toon geometry={geo.cyl(0.5, 0.62, 0.16, 48)} color={WOOD.mid} position={[0, 0.08, -0.25]} outline={o} />
      <Toon geometry={geo.cyl(0.3, 0.42, 0.12, 48)} color={BRASS} position={[0, 0.22, -0.25]} outline={o} />
      <Toon geometry={geo.cyl(0.045, 0.07, height - 0.25, 24)} color={BRASS} position={[0, 0.25 + (height - 0.25) / 2, -0.25]} outline={o} />
      <Toon geometry={geo.sphere(0.11, 24)} color={BRASS} position={[0, height + 0.02, -0.25]} outline={o} />
      <group position={[0, height, -0.12]} rotation={[0, 0, tilt * D]}>
        {/* the beam: thick at the pivot, thin at the ends */}
        {[-1, 1].map((k) => (
          <Toon key={k} geometry={geo.cyl(0.03, 0.055, arm, 20)} color={BRASS} position={[(k * arm) / 2, 0, 0]} rotation={[0, 0, (-k * Math.PI) / 2]} outline={o} />
        ))}
        {[-1, 1].map((k) => (
          <Toon key={`e${k}`} geometry={geo.sphere(0.06, 20)} color={BRASS} position={[k * arm, 0, 0]} outline={o} />
        ))}
        {/* pointer */}
        <Toon geometry={geo.cone(0.035, 0.3, 12)} color="#E8452F" position={[0, -0.2, 0.06]} rotation={[0, 0, Math.PI]} outline={o * 0.7} />
      </group>
      {([[-1, left], [1, right]] as const).map(([k, node]) => {
        const x = k * arm * c;
        const y = height + k * arm * s;
        const lean = Math.atan2(pan * 0.94, drop);
        const len = Math.hypot(pan * 0.94, drop);
        return (
          <group key={k} position={[x, y, -0.12]}>
            {/* the strings run behind whoever stands in the pan */}
            {[30, 90, 150].map((a) => (
              <group key={a} rotation={[0, a * D, 0]}>
                <Toon geometry={geo.cyl(0.01, 0.01, len, 8)} color={BRASS} position={[(pan * 0.94) / 2, -drop / 2, 0]} rotation={[0, 0, lean]} outline={o * 0.5} />
              </group>
            ))}
            <group position={[0, -drop, 0]}>
              <Toon geometry={geo.cyl(pan, pan * 0.72, 0.13, 48)} color={BRASS} position={[0, -0.065, 0]} outline={o} />
              <Toon geometry={geo.cyl(pan * 1.04, pan * 1.04, 0.035, 48)} color="#F6D06A" position={[0, 0.0, 0]} outline={o * 0.7} />
              <group position={[0, 0.02, 0]}>{node}</group>
            </group>
          </group>
        );
      })}
    </group>
  );
};

/** Gavel: the head along Z at the origin, the handle toward +X (0.34 m). */
export const Gavel: React.FC<{ position?: Vec3; rotation?: Vec3; scale?: number }> = ({ position, rotation, scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Toon geometry={geo.cyl(0.052, 0.052, 0.13, 32)} color={WOOD.light} rotation={[Math.PI / 2, 0, 0]} outline={0.012} />
    {[-1, 1].map((s) => (
      <group key={s}>
        <Toon geometry={geo.cyl(0.058, 0.058, 0.03, 32)} color={WOOD.mid} position={[0, 0, s * 0.072]} rotation={[Math.PI / 2, 0, 0]} outline={0.012} />
        <Toon geometry={geo.cyl(0.0545, 0.0545, 0.014, 32)} color={BRASS} position={[0, 0, s * 0.042]} rotation={[Math.PI / 2, 0, 0]} outline={0} />
      </group>
    ))}
    <Toon geometry={geo.cyl(0.0155, 0.0125, 0.3, 16)} color={WOOD.light} position={[0.19, 0, 0]} rotation={[0, 0, Math.PI / 2]} outline={0.01} />
    <Toon geometry={geo.sphere(0.021, 16)} color={WOOD.mid} position={[0.345, 0, 0]} outline={0.01} />
  </group>
);

/** The judge's own right hand bringing the gavel down on its block. `up` 0 = on the block, 1 = raised. Block top at y = 0.05. */
export const GavelHand: React.FC<{ up: number; yaw?: number; skin?: string; sleeve?: string }> = ({ up, yaw = 20, skin = "#D39B74", sleeve = "#211D33" }) => (
  <>
    <Toon geometry={geo.cyl(0.12, 0.135, 0.05, 48)} color={WOOD.mid} position={[0, 0.025, 0]} outline={0.014} />
    <Toon geometry={geo.cyl(0.1, 0.1, 0.012, 48)} color={WOOD.light} position={[0, 0.054, 0]} outline={0.006} />
    <group position={[0.3, 0.12, 0]} rotation={[0, 0, -up * 62 * D]}>
      <Gavel position={[-0.3, 0, 0]} />
      {/* the fist turned a little so its thumb side shows, the robe's sleeve running back to the judge (the camera) */}
      <group position={[-0.06, 0, 0]} rotation={[0, yaw * D, 0]} scale={1.15}>
        <Hand side="right" pose={HAND_POSES.grip} skin={skin} position={[0, 0.02, 0.078]} rotation={[-82, 0, 0]} line={0.013} />
        <group position={[0, 0.02, 0.078]} rotation={[-82 * D, 0, 0]}>
          <Flat geometry={geo.cyl(0.056, 0.085, 1.1, 28)} color={sleeve} position={[0, -0.64, 0]} />
          <Toon geometry={geo.cyl(0.05, 0.053, 0.04, 28)} color="#FFFFFF" position={[0, -0.075, 0]} scale={[1.1, 1, 0.85]} outline={0.01} />
        </group>
      </group>
    </group>
  </>
);

const Bench: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0, z]}>
    <Toon geometry={geo.rbox(6.4, 0.5, 0.08, 0.03)} color={WOOD.mid} position={[0, 0.78, -0.2]} outline={0.01} />
    <Toon geometry={geo.rbox(6.4, 0.07, 0.42, 0.02)} color={WOOD.light} position={[0, 0.45, 0]} outline={0.01} />
    <Toon geometry={geo.rbox(6.4, 0.4, 0.06, 0.02)} color={WOOD.dark} position={[0, 0.22, 0.12]} outline={0.008} />
  </group>
);

/** The room behind whoever stands at the origin. */
export const Courtroom: React.FC<{ wall?: string; floor?: string }> = ({ wall = "#2C7D86", floor = "#C99A62" }) => (
  <>
    <Toon geometry={geo.plane(30, 30)} color={floor} outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
    {Array.from({ length: 15 }, (_, i) => (
      <Flat key={i} geometry={geo.plane(0.025, 14)} color="#A97A48" rotation={[-Math.PI / 2, 0, 0]} position={[(i - 7) * 0.62, 0.004, 0]} />
    ))}
    {/* a runner up to the bench */}
    <Toon geometry={geo.plane(1.9, 12)} color="#A8322F" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} castShadow={false} />
    {[-1, 1].map((s) => (
      <Flat key={s} geometry={geo.plane(0.06, 12)} color="#E5B23A" rotation={[-Math.PI / 2, 0, 0]} position={[s * 0.84, 0.012, 0]} />
    ))}
    <Toon geometry={geo.plane(30, 12)} color={wall} outline={0} position={[0, 6, -5.2]} castShadow={false} />
    {/* wainscot panels and a cornice */}
    {Array.from({ length: 9 }, (_, i) => (
      <group key={i} position={[(i - 4) * 1.3, 0.95, -5.12]}>
        <Toon geometry={geo.rbox(1.3, 1.9, 0.12, 0.01)} color={WOOD.mid} outline={0.008} />
        <Toon geometry={geo.rbox(0.95, 1.4, 0.06, 0.02)} color={WOOD.light} position={[0, 0.02, 0.07]} outline={0.006} />
      </group>
    ))}
    <Toon geometry={geo.rbox(12, 0.14, 0.24, 0.03)} color={WOOD.dark} position={[0, 1.95, -5.08]} outline={0.01} />
    {/* tall windows either side of brass scales */}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 2.05, 3.65, -5.12]}>
        <Toon geometry={geo.rbox(1.15, 2.5, 0.12, 0.03)} color={WOOD.dark} outline={0.01} />
        <Flat geometry={geo.plane(0.92, 2.26)} color="#BFE9F2" position={[0, 0, 0.07]} />
        <Toon geometry={geo.rbox(0.06, 2.26, 0.06, 0.01)} color={WOOD.dark} position={[0, 0, 0.08]} outline={0} />
        <Toon geometry={geo.rbox(0.92, 0.06, 0.06, 0.01)} color={WOOD.dark} position={[0, 0.3, 0.08]} outline={0} />
      </group>
    ))}
    <group position={[0, 2.5, -4.95]} scale={0.48}>
      <Scales tilt={0} drop={1.1} pan={0.5} height={2.4} line={0.7} />
    </group>
    {/* the public benches and the bar in front of them */}
    <Bench z={-3.7} />
    <Bench z={-2.7} />
    <Toon geometry={geo.rbox(7, 0.1, 0.16, 0.03)} color={WOOD.dark} position={[0, 1.02, -1.75]} outline={0.01} />
    {Array.from({ length: 23 }, (_, i) => (
      <Toon key={i} geometry={geo.cyl(0.032, 0.032, 0.95, 10)} color={WOOD.light} position={[(i - 11) * 0.3, 0.5, -1.75]} outline={0.008} />
    ))}
  </>
);

/** The edge of your own bench with the gavel lying on it, at the bottom of a judge's-eye shot. Give it the camera's own position and target. */
export const BenchEdge: React.FC<{ position: Vec3; target: Vec3; fov: number }> = ({ position, target, fov }) => {
  const h = Math.tan((fov * D) / 2); // half the frame height one metre away
  return (
    <CameraAttached position={position} target={target}>
      <group position={[0, -h * 0.98, -1.0]}>
        <Toon geometry={geo.rbox(1.6, 0.06, 0.5, 0.015)} color={WOOD.mid} position={[0, 0.02, 0.05]} outline={0.012} />
        <Toon geometry={geo.rbox(1.6, 0.03, 0.03, 0.01)} color={WOOD.light} position={[0, 0.055, -0.2]} outline={0.01} />
        <Gavel position={[-0.06, 0.085, -0.03]} rotation={[0, 0.5, 0]} scale={0.6} />
      </group>
    </CameraAttached>
  );
};
