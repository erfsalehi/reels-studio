import React, { useMemo } from "react";
import { Flat, geo, INK, Toon } from "./toon";
import { rng, type Vec3 } from "./motion";

/**
 * Toon set dressing for suburban scenes: ground, sidewalks, houses, trees, fences, mailboxes,
 * lamps, a car, luggage and a briefcase of cash. Everything sits on y = 0, units are metres, and
 * every prop takes `position` and a `yaw` in degrees (0 = its front faces +Z).
 */

const D = Math.PI / 180;
type Placed = { position?: Vec3; yaw?: number };
const place = ({ position = [0, 0, 0], yaw = 0 }: Placed) => ({ position, rotation: [0, yaw * D, 0] as Vec3 });

/** Flat ground plane (lawn). Receives shadows, no outline. */
export const Ground: React.FC<{ color: string; size?: number; position?: Vec3 }> = ({ color, size = 400, position = [0, 0, 0] }) => (
  <Toon geometry={geo.plane(size, size)} color={color} outline={0} rotation={[-Math.PI / 2, 0, 0]} position={position} castShadow={false} />
);

/** A paved strip along Z: sidewalk or walkway, with expansion joints every `slab` metres. */
export const Path: React.FC<Placed & { width: number; length: number; color?: string; joint?: string; slab?: number; height?: number }> = ({
  width,
  length,
  color = "#D9D3CC",
  joint = "#A9A29B",
  slab = 1.4,
  height = 0.04,
  ...p
}) => {
  const n = Math.floor(length / slab);
  return (
    <group {...place(p)}>
      <Toon geometry={geo.rbox(width, height, length, 0.01)} color={color} outline={0} position={[0, height / 2, 0]} castShadow={false} />
      {Array.from({ length: n }, (_, i) => (
        <Toon key={i} geometry={geo.rbox(width * 0.98, 0.004, 0.025, 0.001)} color={joint} outline={0} position={[0, height + 0.002, -length / 2 + (i + 0.5) * slab]} castShadow={false} />
      ))}
    </group>
  );
};

/** Road along Z with a kerb on both sides and a dashed centre line. */
export const Road: React.FC<Placed & { width: number; length: number }> = ({ width, length, ...p }) => (
  <group {...place(p)}>
    <Toon geometry={geo.plane(width, length)} color="#6E6A86" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} castShadow={false} />
    {[-1, 1].map((s) => (
      <Toon key={s} geometry={geo.rbox(0.18, 0.12, length, 0.03)} color="#CFC8C0" outline={0} position={[(s * width) / 2, 0.06, 0]} castShadow={false} />
    ))}
    {Array.from({ length: Math.floor(length / 4) }, (_, i) => (
      <Toon key={i} geometry={geo.plane(0.14, 1.8)} color="#EDE3C8" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -length / 2 + i * 4 + 2]} castShadow={false} />
    ))}
  </group>
);

export const Tree: React.FC<Placed & { height?: number; green?: string; seed?: number }> = ({ height = 5.5, green = "#5FA845", seed = 1, ...p }) => {
  const blobs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 7 }, () => ({
      p: [(r() - 0.5) * 2.2, height * 0.68 + (r() - 0.3) * 1.6, (r() - 0.5) * 2.2] as Vec3,
      s: 0.9 + r() * 0.7,
    }));
  }, [seed, height]);
  return (
    <group {...place(p)}>
      <Toon geometry={geo.cyl(0.16, 0.24, height * 0.62, 12)} color="#7A5236" position={[0, height * 0.31, 0]} />
      {blobs.map((b, i) => (
        <Toon key={i} geometry={geo.sphere(Math.round(b.s * 100) / 100, 20)} color={green} position={b.p} outline={0.035} />
      ))}
    </group>
  );
};

export const Bush: React.FC<Placed & { size?: number; green?: string; flowers?: string; seed?: number }> = ({ size = 0.7, green = "#4E9A3E", flowers, seed = 3, ...p }) => {
  const r = rng(seed);
  const dots = flowers ? Array.from({ length: 6 }, () => [(r() - 0.5) * size * 1.4, size * (0.5 + r() * 0.5), size * 0.75] as Vec3) : [];
  return (
    <group {...place(p)}>
      <Toon geometry={geo.sphere(size, 20)} color={green} position={[0, size * 0.55, 0]} scale={[1.3, 0.85, 1]} outline={0.025} />
      <Toon geometry={geo.sphere(size * 0.7, 16)} color={green} position={[size * 0.75, size * 0.4, 0.05]} outline={0.025} />
      {dots.map((d, i) => (
        <Toon key={i} geometry={geo.sphere(0.06, 8)} color={flowers!} position={d} outline={0} />
      ))}
    </group>
  );
};

/** White picket fence along X, `length` metres, starting at its position. */
export const Fence: React.FC<Placed & { length: number; color?: string }> = ({ length, color = "#F4F0E8", ...p }) => {
  const n = Math.floor(length / 0.22);
  return (
    <group {...place(p)}>
      {[0.25, 0.6].map((y) => (
        <Toon key={y} geometry={geo.rbox(length, 0.07, 0.03, 0.01)} color={color} outline={0.01} position={[length / 2, y, -0.03]} />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <Toon key={i} geometry={geo.rbox(0.09, 0.85, 0.03, 0.02)} color={color} outline={0.01} position={[i * 0.22 + 0.1, 0.43, 0]} />
      ))}
    </group>
  );
};

/** Classic rounded-top mailbox on a wooden post; the front faces +Z. */
export const Mailbox: React.FC<Placed & { color?: string; flagUp?: boolean }> = ({ color = "#D8402F", flagUp = true, ...p }) => (
  <group {...place(p)}>
    <Toon geometry={geo.rbox(0.11, 1.0, 0.11, 0.02)} color="#8A5A3B" position={[0, 0.5, 0]} />
    <group position={[0, 1.08, 0]}>
      <Toon geometry={geo.rbox(0.26, 0.2, 0.5, 0.03)} color={color} position={[0, 0, 0]} />
      <Toon geometry={geo.cyl(0.13, 0.13, 0.5, 24)} color={color} position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* door with a slot */}
      <Toon geometry={geo.rbox(0.2, 0.26, 0.02, 0.01)} color="#B8332A" position={[0, 0.05, 0.26]} outline={0.006} />
      <Toon geometry={geo.rbox(0.09, 0.02, 0.01, 0.004)} color="#F2EDE4" position={[0, 0.12, 0.275]} outline={0} />
      {/* flag */}
      <group position={[0.14, 0, -0.05]} rotation={[flagUp ? 0 : Math.PI / 2, 0, 0]}>
        <Toon geometry={geo.rbox(0.02, 0.28, 0.03, 0.005)} color="#F2C14E" position={[0, 0.12, 0]} outline={0.006} />
        <Toon geometry={geo.rbox(0.02, 0.09, 0.11, 0.005)} color="#F2C14E" position={[0, 0.22, 0.06]} outline={0.006} />
      </group>
    </group>
  </group>
);

export const Lamp: React.FC<Placed & { height?: number; lit?: boolean }> = ({ height = 3.6, lit = true, ...p }) => (
  <group {...place(p)}>
    <Toon geometry={geo.cyl(0.05, 0.07, height, 12)} color="#2E2B3A" position={[0, height / 2, 0]} />
    <Toon geometry={geo.cone(0.2, 0.18, 8)} color="#2E2B3A" position={[0, height + 0.26, 0]} />
    <Flat geometry={geo.sphere(0.14, 16)} color={lit ? "#FFD27A" : "#CCCCCC"} position={[0, height + 0.08, 0]} />
    {lit ? <Flat geometry={geo.sphere(0.32, 16)} color="#FFC46B" opacity={0.25} position={[0, height + 0.08, 0]} /> : null}
  </group>
);

export type HouseSpec = { width?: number; depth?: number; height?: number; wall: string; roof: string; door: string; trim?: string; porch?: boolean; seed?: number };

/** One-storey house with a gable roof; the front (door) faces +Z. Lit windows for dusk. */
export const House: React.FC<Placed & HouseSpec> = ({ width = 8, depth = 7, height = 3.2, wall, roof, door, trim = "#F4F0E8", porch = true, ...p }) => {
  const winY = height * 0.52;
  const fz = depth / 2;
  const win = (x: number, key: string) => (
    <group key={key} position={[x, winY, fz + 0.03]}>
      <Toon geometry={geo.rbox(1.25, 1.25, 0.08, 0.02)} color={trim} outline={0.012} />
      <Flat geometry={geo.plane(1.05, 1.05)} color="#FFC36A" position={[0, 0, 0.045]} />
      <Toon geometry={geo.rbox(0.06, 1.05, 0.05, 0.01)} color={trim} outline={0} position={[0, 0, 0.06]} />
      <Toon geometry={geo.rbox(1.05, 0.06, 0.05, 0.01)} color={trim} outline={0} position={[0, 0, 0.06]} />
    </group>
  );
  return (
    <group {...place(p)}>
      <Toon geometry={geo.rbox(width, height, depth, 0.05)} color={wall} position={[0, height / 2, 0]} outline={0.03} />
      <Toon geometry={geo.gable(width + 0.6, height * 0.6, depth + 0.8)} color={roof} position={[0, height, 0]} outline={0.03} />
      <Toon geometry={geo.rbox(0.6, 1.2, 0.6, 0.04)} color="#8E5A4A" position={[width * 0.28, height + height * 0.45, -depth * 0.1]} outline={0.02} />
      {/* door */}
      <group position={[0, 0, fz + 0.03]}>
        <Toon geometry={geo.rbox(1.25, 2.3, 0.1, 0.02)} color={trim} position={[0, 1.15, 0]} outline={0.012} />
        <Toon geometry={geo.rbox(1.0, 2.1, 0.1, 0.02)} color={door} position={[0, 1.05, 0.04]} outline={0.008} />
        <Toon geometry={geo.sphere(0.05, 10)} color="#F2C14E" position={[0.35, 1.05, 0.12]} outline={0} />
      </group>
      {win(-width * 0.3, "l")}
      {win(width * 0.3, "r")}
      {porch ? (
        <group position={[0, 0, fz]}>
          <Toon geometry={geo.rbox(3.4, 0.3, 1.6, 0.03)} color="#CFC8C0" position={[0, 0.15, 0.8]} outline={0.015} />
          <Toon geometry={geo.rbox(1.4, 0.15, 0.4, 0.02)} color="#CFC8C0" position={[0, 0.075, 1.8]} outline={0.012} />
          {[-1.55, 1.55].map((x) => (
            <Toon key={x} geometry={geo.cyl(0.09, 0.09, height - 0.3, 12)} color={trim} position={[x, 0.3 + (height - 0.3) / 2, 1.45]} />
          ))}
          <Toon geometry={geo.rbox(3.8, 0.18, 1.9, 0.03)} color={roof} position={[0, height - 0.05, 0.85]} rotation={[0.12, 0, 0]} outline={0.02} />
          <Flat geometry={geo.sphere(0.09, 10)} color="#FFD27A" position={[0.85, 2.05, 0.12]} />
        </group>
      ) : null}
    </group>
  );
};

/** Boxy toon car; front faces +Z. */
export const Car: React.FC<Placed & { color?: string }> = ({ color = "#F2EEE6", ...p }) => (
  <group {...place(p)}>
    <Toon geometry={geo.rbox(1.8, 0.7, 4.2, 0.2)} color={color} position={[0, 0.65, 0]} outline={0.025} />
    <Toon geometry={geo.rbox(1.6, 0.6, 2.2, 0.2)} color={color} position={[0, 1.2, -0.3]} outline={0.025} />
    <Toon geometry={geo.rbox(1.62, 0.42, 2.0, 0.12)} color="#5C6B8A" position={[0, 1.22, -0.3]} outline={0} />
    {[-0.85, 0.85].flatMap((x) =>
      [-1.35, 1.35].map((z) => <Toon key={`${x}${z}`} geometry={geo.cyl(0.33, 0.33, 0.25, 20)} color={INK} position={[x, 0.33, z]} rotation={[0, 0, Math.PI / 2]} outline={0} />),
    )}
    {[-0.6, 0.6].map((x) => (
      <Flat key={x} geometry={geo.sphere(0.1, 10)} color="#FFF2C0" position={[x, 0.72, 2.1]} />
    ))}
  </group>
);

/**
 * Rolling suitcase standing on its wheels at the origin, tilted back by `tilt` degrees about its wheel
 * axle (X). The handle top is at `handleTop()` in the suitcase's own space.
 */
export const Suitcase: React.FC<Placed & { tilt?: number; color?: string; stickers?: string[] }> = ({
  tilt = 0,
  color = "#2E8C83",
  stickers = ["#F2C14E", "#E86A5C", "#8E86D8", "#7CC04B"],
  ...p
}) => (
  <group {...place(p)}>
    <group rotation={[-tilt * D, 0, 0]}>
      <Toon geometry={geo.rbox(0.42, 0.62, 0.26, 0.06)} color={color} position={[0, 0.37, 0]} />
      {[-0.12, 0, 0.12].map((x) => (
        <Toon key={x} geometry={geo.rbox(0.025, 0.56, 0.27, 0.01)} color="#256F68" outline={0} position={[x, 0.37, 0]} />
      ))}
      {stickers.map((c, i) => (
        <Toon key={i} geometry={geo.rbox(0.1, 0.09, 0.01, 0.02)} color={c} outline={0.004} position={[i % 2 ? 0.1 : -0.09, 0.22 + i * 0.1, 0.135]} rotation={[0, 0, (i - 1.5) * 0.25]} />
      ))}
      {[-0.15, 0.15].map((x) => (
        <Toon key={x} geometry={geo.sphere(0.04, 10)} color={INK} outline={0} position={[x, 0.04, -0.09]} />
      ))}
      {/* telescopic handle */}
      {[-0.08, 0.08].map((x) => (
        <Toon key={x} geometry={geo.cyl(0.012, 0.012, 0.5, 8)} color="#9A9AA8" outline={0.005} position={[x, 0.93, -0.08]} />
      ))}
      <Toon geometry={geo.capsule(0.025, 0.14)} color={INK} outline={0} position={[0, 1.18, -0.08]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  </group>
);
export const SUITCASE_HANDLE: Vec3 = [0, 1.18, -0.08];

/** Open silver briefcase full of banded cash, held level; origin at the case's bottom centre. */
export const CashCase: React.FC<Placed & { open?: number }> = ({ open = 1, ...p }) => {
  // 3 x 2 chunky bundles: big flat shapes read as money at phone size, fine stripes don't
  const stacks: Vec3[] = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) stacks.push([-0.18 + i * 0.18, 0.1, -0.065 + j * 0.135]);
  return (
    <group {...place(p)}>
      <Toon geometry={geo.rbox(0.62, 0.12, 0.36, 0.03)} color="#A86A3A" position={[0, 0.06, 0]} outline={0.012} />
      <Toon geometry={geo.rbox(0.56, 0.02, 0.3, 0.008)} color="#E8C878" position={[0, 0.115, 0]} outline={0} />
      {stacks.map((s, i) => (
        <group key={i} position={s}>
          <Toon geometry={geo.rbox(0.16, 0.1, 0.12, 0.012)} color="#3FA34D" outline={0.008} />
          <Toon geometry={geo.rbox(0.045, 0.104, 0.124, 0.006)} color="#FBF7EC" outline={0} />
        </group>
      ))}
      {/* lid hinged at the back edge; its red lining faces the viewer when open */}
      <group position={[0, 0.12, -0.18]} rotation={[-(open * 100) * D, 0, 0]}>
        <Toon geometry={geo.rbox(0.62, 0.05, 0.36, 0.025)} color="#A86A3A" position={[0, 0.025, 0.18]} outline={0.012} />
        <Toon geometry={geo.rbox(0.55, 0.012, 0.29, 0.006)} color="#E8C878" position={[0, -0.002, 0.18]} outline={0} />
      </group>
      {/* brass clasps on the front face */}
      {[-0.17, 0.17].map((x) => (
        <Toon key={x} geometry={geo.rbox(0.06, 0.05, 0.02, 0.008)} color="#E0B23C" position={[x, 0.08, 0.185]} outline={0.006} />
      ))}
    </group>
  );
};
