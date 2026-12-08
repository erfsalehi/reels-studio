// قاضی تویی ep 1: the courtyard at night. The wall runs along X at z = 0 with the yard on +Z; its electric wire
// comes down to a socket on the same wall, which is the owner's homemade job (exhibit 2).
import React from "react";
import * as THREE from "three";
import { Arc, DuskLights, Flat, geo, Glow, rng, Sky, Spark, Toon, Tree, type Vec3 } from "../../../src/three";

export const WALL = { top: 2.62, wires: [0.3, 0.55, 0.8] } as const;
const WIRE_Z = 0.1;
const STEEL = "#C9D3E6";

let brickTexture: THREE.Texture | null = null;
function bricks(): THREE.Texture {
  if (brickTexture) return brickTexture;
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7A3A2E";
  ctx.fillRect(0, 0, W, H);
  const r = rng(4);
  const tones = ["#C96A43", "#C96A43", "#C0623D", "#D2774D", "#B85A3A"];
  const bh = 32;
  const bw = 128;
  for (let row = 0; row < H / bh; row++)
    for (let k = -1; k < W / bw + 1; k++) {
      ctx.fillStyle = tones[Math.floor(r() * tones.length)];
      ctx.fillRect(k * bw + (row % 2) * 64 + 3, row * bh + 3, bw - 5, bh - 5);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return (brickTexture = t);
}

/** Night: `zap` turns the sky electric while somebody is being shocked. */
export const NightLight: React.FC<{ focus?: Vec3; radius?: number; zap?: boolean }> = ({ focus = [0, 1.5, 1], radius = 7, zap }) => (
  <>
    <Sky top={zap ? "#2FB8E8" : "#0D1238"} horizon={zap ? "#8CF0FF" : "#39418F"} sunDir={[0, -1, 0]} sunSize={0.001} />
    <DuskLights sunDir={[-0.5, 0.9, 0.75]} sunColor="#EAF0FF" sunIntensity={2.4} sky="#9AA6FF" groundColor="#55508A" fill={1.1} focus={focus} radius={radius} />
  </>
);

const BLOCKS = [
  { x: -9, w: 6, h: 8.5, z: -22 },
  { x: -3.6, w: 4, h: 6.2, z: -24 },
  { x: 3.2, w: 5.4, h: 9.2, z: -25 },
  { x: 8.6, w: 4.6, h: 7, z: -22 },
];
/** Apartment blocks with a few lit windows beyond the wall, stars and the moon. */
export const Skyline: React.FC<{ moon?: Vec3; moonSize?: number }> = ({ moon = [-2.2, 12.5, -40], moonSize = 4.3 }) => {
  const r = rng(12);
  return (
    <>
      <Flat geometry={geo.cyl(1, 1, 0.01, 64)} color="#FFF1C4" position={moon} rotation={[Math.PI / 2, 0, 0]} scale={moonSize} />
      {([[-0.3, 0.25, 0.2], [0.28, -0.1, 0.14], [-0.1, -0.42, 0.11]] as const).map(([x, y, s], i) => (
        <Flat key={i} geometry={geo.cyl(1, 1, 0.01, 32)} color="#EFDCA2" position={[moon[0] + x * moonSize, moon[1] + y * moonSize, moon[2] + 0.1]} rotation={[Math.PI / 2, 0, 0]} scale={s * moonSize} />
      ))}
      {Array.from({ length: 46 }, (_, i) => (
        <Flat key={`s${i}`} geometry={geo.sphere(1, 8)} color="#FFFFFF" position={[(r() - 0.5) * 70, 8 + r() * 45, -60]} scale={0.07 + r() * 0.12} />
      ))}
      {BLOCKS.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <Flat geometry={geo.rbox(b.w, b.h, 2, 0.02)} color="#232A68" position={[0, b.h / 2, 0]} />
          <Flat geometry={geo.rbox(0.9, 0.8, 0.9, 0.04)} color="#232A68" position={[b.w * 0.2, b.h + 0.4, 0]} />
          {Array.from({ length: Math.floor(b.h / 1.7) }, (_, f) =>
            Array.from({ length: Math.floor(b.w / 1.3) }, (_, c) => (
              <Flat key={`${f}:${c}`} geometry={geo.plane(0.6, 0.8)} color={r() > 0.62 ? "#FFD27A" : "#323B86"} position={[-b.w / 2 + 0.75 + c * 1.3, b.h - 1 - f * 1.7, 1.02]} />
            )),
          )}
        </group>
      ))}
    </>
  );
};

const CABLE: Vec3[] = [[2.0, WALL.top + 0.8, 0.14], [2.04, WALL.top + 0.2, 0.2], [2.1, WALL.top - 0.15, 0.27], [1.94, 2.1, 0.2], [2.12, 1.75, 0.2], [1.96, 1.45, 0.2], [2.06, 1.24, 0.28]];
const cableCurve = new THREE.CatmullRomCurve3(CABLE.map((p) => new THREE.Vector3(...p)));
const cableGeo = new THREE.TubeGeometry(cableCurve, 90, 0.018, 10, false);
export const SOCKET: Vec3 = [2.06, 1.12, 0.19];

/** The wall, its wire, the tiled yard. `live` 0..1 sparks along the wire; `pulse` sends current up the cable. */
export const Yard: React.FC<{ f: number; live?: number; pulse?: boolean; pool?: boolean }> = ({ f, live = 0.4, pulse, pool = true }) => {
  const r = rng(Math.floor(f / 3) * 31 + 5);
  const sparks = live > 0 ? Array.from({ length: Math.round(2 + live * 5) }, () => ({ x: (r() - 0.5) * 5.4, w: Math.floor(r() * 3), s: 0.1 + r() * 0.15, a: r() * 3 })) : [];
  const wallH = WALL.top - 0.1;
  return (
    <>
      {/* wall: 4 m panels of one brick texture, then the coping */}
      {[-6, -2, 2, 6].map((x) => (
        <Toon key={x} geometry={geo.plane(4, wallH)} color="#FFFFFF" map={bricks()} position={[x, wallH / 2, 0.178]} outline={0} castShadow={false} />
      ))}
      <Toon geometry={geo.rbox(16, wallH, 0.34, 0.005)} color="#B85A3A" position={[0, wallH / 2, 0]} outline={0.012} />
      {Array.from({ length: 14 }, (_, i) => (
        <Toon key={i} geometry={geo.rbox(1.13, 0.12, 0.5, 0.025)} color="#E3D3C2" position={[(i - 6.5) * 1.15, WALL.top - 0.06, 0]} outline={0.012} />
      ))}
      {/* steel posts with insulators, three bare wires */}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[(i - 4) * 1.5 + 0.5, WALL.top, WIRE_Z - 0.04]}>
          <Toon geometry={geo.rbox(0.05, 0.9, 0.03, 0.008)} color="#6C7590" position={[0, 0.45, 0]} outline={0.01} />
          {WALL.wires.map((y) => (
            <Toon key={y} geometry={geo.cyl(0.03, 0.03, 0.05, 14)} color="#F2F5FA" position={[0, y, 0.035]} rotation={[Math.PI / 2, 0, 0]} outline={0.008} />
          ))}
        </group>
      ))}
      {WALL.wires.map((y) => (
        <Toon key={y} geometry={geo.cyl(0.013, 0.013, 14, 10)} color={live > 0.75 ? "#FFFFFF" : STEEL} position={[0, WALL.top + y, WIRE_Z + 0.02]} rotation={[0, 0, Math.PI / 2]} outline={0.006} />
      ))}
      {sparks.map((s, i) => (
        <Spark key={i} position={[s.x, WALL.top + WALL.wires[s.w], WIRE_Z + 0.06]} size={s.s} spin={s.a} />
      ))}
      {/* the homemade cable: stapled down the bricks to a socket */}
      <Toon geometry={cableGeo} color="#E8452F" outline={0.01} />
      {[0.42, 0.58, 0.74, 0.88].map((t) => {
        const p = cableCurve.getPoint(t);
        return <Toon key={t} geometry={geo.rbox(0.075, 0.025, 0.05, 0.008)} color={STEEL} position={[p.x, p.y, p.z]} outline={0.006} />;
      })}
      <group position={SOCKET}>
        <Toon geometry={geo.rbox(0.34, 0.34, 0.05, 0.04)} color="#F4F1E8" outline={0.012} />
        <Toon geometry={geo.cyl(0.12, 0.12, 0.02, 32)} color="#DAD5C8" position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} outline={0.006} />
        {/* a black plug with the cable coming out of its top */}
        <Toon geometry={geo.rbox(0.15, 0.17, 0.11, 0.035)} color="#23202E" position={[0, 0.01, 0.085]} outline={0.014} />
        <Toon geometry={geo.cyl(0.028, 0.036, 0.07, 16)} color="#3A3650" position={[0, 0.125, 0.09]} outline={0.01} />
      </group>
      {pulse
        ? [0, 0.25, 0.5, 0.75].map((o) => {
            const p = cableCurve.getPoint(0.86 * (1 - ((f / 40 + o) % 1))); // stops short of the plug
            return (
              <group key={o} position={[p.x, p.y, p.z + 0.05]}>
                <Glow size={0.34} strength={0.4} color="#7FEBFF" />
                <Spark position={[0, 0, 0.02]} size={0.08} spin={f * 0.4 + o * 9} />
              </group>
            );
          })
        : null}
      {/* yard floor: big tiles */}
      <Toon geometry={geo.plane(40, 30)} color="#8C86B5" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 15]} castShadow={false} />
      {Array.from({ length: 21 }, (_, i) => (
        <Flat key={`x${i}`} geometry={geo.plane(0.03, 12)} color="#6E689B" rotation={[-Math.PI / 2, 0, 0]} position={[(i - 10) * 0.7, 0.004, 6.1]} />
      ))}
      {Array.from({ length: 17 }, (_, i) => (
        <Flat key={`z${i}`} geometry={geo.plane(15, 0.03)} color="#6E689B" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.35 + i * 0.7]} />
      ))}
      {/* geranium pots along the wall, the small blue pool, a tree in the corner */}
      {(pool ? [-2.9, -2.25, 3.0, 3.6] : [3.0, 3.6]).map((x, i) => (
        <group key={x} position={[x, 0, 0.55]}>
          <Toon geometry={geo.cyl(0.19, 0.13, 0.3, 24)} color="#D8673B" position={[0, 0.15, 0]} outline={0.012} />
          <Toon geometry={geo.cyl(0.21, 0.21, 0.07, 24)} color="#E57C4E" position={[0, 0.3, 0]} outline={0.01} />
          <Toon geometry={geo.sphere(0.2, 18)} color="#3F9A5B" position={[0, 0.47, 0]} scale={[1.15, 0.85, 1]} outline={0.014} />
          {[[-0.12, 0.6], [0.02, 0.66], [0.15, 0.57], [0.05, 0.5]].map(([a, b], k) => (
            <Toon key={k} geometry={geo.sphere(0.055, 12)} color={i % 2 ? "#FF5C8A" : "#FF4B3E"} position={[a, b, 0.13]} outline={0.007} />
          ))}
        </group>
      ))}
      {pool ? (
        <group position={[-2.55, 0, 2.5]}>
          <Toon geometry={geo.rbox(1.7, 0.3, 1.7, 0.04)} color="#E3D3C2" position={[0, 0.15, 0]} outline={0.014} />
          <Flat geometry={geo.plane(1.35, 1.35)} color="#2FA7D8" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.306, 0]} />
        </group>
      ) : null}
      <group position={[4.6, 0, 1.5]} scale={0.7}>
        <Tree height={6.2} green="#2F7F57" seed={3} />
      </group>
    </>
  );
};

/** Arcs leaping off somebody at `at`: `n` of them, redrawn every 2 frames. */
export const Arcs: React.FC<{ f: number; at: Vec3; n?: number; reach?: number; inner?: number; width?: number }> = ({ f, at, n = 7, reach = 1.5, inner = 0.45, width = 0.03 }) => {
  const k = Math.floor(f / 2);
  const r = rng(k * 101 + 3);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = ((i + r() * 0.7) / n) * Math.PI * 2;
        const d = reach * (0.7 + r() * 0.5);
        return (
          <Arc
            key={i}
            seed={k * 13 + i}
            width={width}
            from={[at[0] + Math.cos(a) * inner, at[1] + Math.sin(a) * inner * 1.5, at[2]]}
            to={[at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d * 1.15, at[2]]}
          />
        );
      })}
    </>
  );
};
