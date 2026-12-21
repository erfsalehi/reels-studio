import React from "react";
import * as THREE from "three";
import { getFont } from "../compositor/fonts";
import { CameraAttached } from "./stadium";
import { Hand, HAND_POSES } from "./Hand";
import { surface } from "./heroHead";
import { Moustache } from "./heroWear";
import { Humanoid, PROPORTIONS, type Expression, type HandSet, type HumanoidSpec } from "./Humanoid";
import { Flat, geo, INK, Toon } from "./toon";
import { WOOD } from "./court";
import type { Pose, Vec3 } from "./motion";

/**
 * Shared 3D comic-toon kit for مدیر ساختمون تویی («ساختمون یاس»):
 * - Four recurring neighbours (حاج‌آقا واحد ۱، آرش واحد ۳، خانم شریفی واحد ۴، مهندس واحد ۵)
 * - Yas Building 5-floor facade, apartment lobby + POV manager desk, elevator hallway
 * - Manager stamp hand, floating Telegram group phone, comic document props & recap board.
 *
 * Shots that render Persian canvas text (plaque, Telegram phone, documents, elevator sign)
 * should wrap the shot in `useFontsReady(["Vazirmatn"])`.
 */

const D = Math.PI / 180;
const R = PROPORTIONS.HEAD_R;

export const BUILDING_COLORS = {
  emerald: "#1D6A63",
  emeraldLight: "#2B8A80",
  emeraldDark: "#124944",
  stone: "#E8C69A",
  stoneDark: "#C99F70",
  cream: "#F7F1E4",
  coral: "#E84A3C",
  yellow: "#FFD23F",
  telegram: "#2AA4E2",
  steel: "#BCC7D8",
  steelDark: "#7D8B9F",
  ink: "#14101A",
} as const;

// ---------------------------------------------------------------- canvas texture cache
const matCache = new Map<string, THREE.MeshBasicMaterial>();
function canvasMat(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, transparent = false): THREE.MeshBasicMaterial {
  const hit = matCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent, side: THREE.FrontSide });
  matCache.set(key, m);
  return m;
}

const vazir = (px: number) => {
  const f = getFont("Vazirmatn");
  return `${f.weight} ${px}px ${f.family}`;
};

// ---------------------------------------------------------------- comic sunburst rays
export const ComicRays: React.FC<{ f: number; at: Vec3; a: string; b: string; n?: number; speed?: number }> = ({ f, at, a, b, n = 14, speed = 0.01 }) => (
  <group position={at} rotation={[0, 0, f * speed]}>
    <Flat geometry={geo.plane(120, 120)} color={a} position={[0, 0, -0.3]} />
    {Array.from({ length: n }, (_, i) => (
      <group key={i} rotation={[0, 0, (i / n) * Math.PI * 2]}>
        <Flat geometry={geo.cone(6.4, 60, 3)} color={b} position={[0, -30, 0]} scale={[1, 1, 0.001]} />
      </group>
    ))}
  </group>
);

// ---------------------------------------------------------------- hero accessories
/** Round comic spectacles sitting cleanly ahead of the hero head surface. */
export const Spectacles: React.FC<{ color?: string }> = ({ color = "#241E2B" }) => {
  const eyeY = R * 1.06;
  const eyeX = R * 0.35;
  const z = surface(R, eyeX, eyeY) + 0.018;
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * eyeX, eyeY, z]} rotation={[0, sx * 0.16, 0]}>
          <Toon geometry={geo.torus(0.036, 0.0055)} color={color} outline={0} />
          <Flat geometry={geo.cyl(0.032, 0.032, 0.002, 20)} color="#DDF4FF" opacity={0.28} rotation={[Math.PI / 2, 0, 0]} />
          {/* temple arm toward the ear */}
          <Toon geometry={geo.capsule(0.004, 0.12)} color={color} outline={0} position={[sx * 0.034, 0.004, -0.06]} rotation={[Math.PI / 2, 0, sx * 0.12]} />
        </group>
      ))}
      <Toon geometry={geo.capsule(0.0045, 0.022)} color={color} outline={0} position={[0, eyeY + 0.006, z + 0.006]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
};

/** Shoulder-length hair with a side-swept fringe, worn over the head's own hairline. */
export const LongHair: React.FC<{ color?: string }> = ({ color = "#36251F" }) => (
  <group>
    {/* crown and back of the head, set back so the face stays clear */}
    <Toon geometry={geo.sphere(R * 1.1, 32)} color={color} position={[0, R * 1.1, -R * 0.3]} scale={[1.03, 1.02, 0.98]} outline={0.01} />
    {/* the fall down the back to the shoulders */}
    <Toon geometry={geo.rbox(R * 2.05, R * 2.3, R * 0.8, R * 0.38)} color={color} position={[0, R * 0.15, -R * 0.62]} outline={0.01} />
    {/* locks framing the face on both sides */}
    {[-1, 1].map((sx) => (
      <Toon key={sx} geometry={geo.capsule(R * 0.24, R * 1.5)} color={color} position={[sx * R * 0.93, R * 0.55, -R * 0.02]} rotation={[0.06, 0, sx * 0.07]} outline={0.008} />
    ))}
    {/* side-swept fringe */}
    <Toon geometry={geo.sphere(R * 0.62, 24)} color={color} position={[R * 0.22, R * 1.78, R * 0.5]} rotation={[0, 0, -0.35]} scale={[1.35, 0.42, 0.7]} outline={0.008} />
    <Toon geometry={geo.sphere(R * 0.4, 20)} color={color} position={[-R * 0.52, R * 1.7, R * 0.52]} rotation={[0, 0, 0.5]} scale={[1.1, 0.45, 0.7]} outline={0.008} />
  </group>
);

/** Rolled-up building charge bill held in a fist (along -Y). */
export const RolledBill: React.FC<{ position?: Vec3; rotation?: Vec3 }> = ({ position = [0.02, -0.05, 0.02], rotation = [0.25, 0, 0.2] }) => (
  <group position={position} rotation={rotation}>
    <Toon geometry={geo.cyl(0.024, 0.028, 0.34, 18)} color="#FBF7EC" outline={0.009} />
    <Toon geometry={geo.cyl(0.029, 0.029, 0.028, 18)} color={BUILDING_COLORS.coral} outline={0.005} />
    <Toon geometry={geo.cyl(0.019, 0.019, 0.005, 16)} color="#D8CFC0" position={[0, 0.17, 0]} outline={0} />
  </group>
);

/** Chunky smartphone held in hand (screen faces +Z). */
export const PhoneProp: React.FC<{ position?: Vec3; rotation?: Vec3; screen?: string }> = ({ position = [0.01, -0.04, 0.03], rotation = [0.1, 0.2, 0], screen = "#6AD0FF" }) => (
  <group position={position} rotation={rotation}>
    <Toon geometry={geo.rbox(0.095, 0.175, 0.016, 0.008)} color="#201C2B" outline={0.008} />
    <Flat geometry={geo.plane(0.08, 0.15)} color={screen} position={[0, 0, 0.009]} />
    <Flat geometry={geo.plane(0.055, 0.018)} color="#FFFFFF" position={[0.008, 0.035, 0.01]} />
    <Flat geometry={geo.plane(0.055, 0.018)} color="#DDF8C6" position={[-0.008, 0.005, 0.01]} />
  </group>
);

// ---------------------------------------------------------------- recurring neighbours («ساختمون یاس»)
export const HAJ_AGHA: HumanoidSpec = {
  skin: "#DFAA86",
  hair: "#C2BFC7",
  hairStyle: "curly",
  shirt: "#C89B67",
  pants: "#3E3D4C",
  shoes: "#5C3D2E",
  plainShirt: true,
  trim: "#F7F4EC",
  proportions: "hero",
  build: 1.02,
  scale: 0.98,
  seed: 11,
};

export const MOHANDES: HumanoidSpec = {
  skin: "#DDA37E",
  hair: "#231C19",
  hairStyle: "short",
  beard: "#2A221E",
  shirt: "#24375E",
  pants: "#23293A",
  shoes: "#1C1A24",
  plainShirt: true,
  trim: "#8CC8F5",
  proportions: "hero",
  build: 1.0,
  scale: 1.02,
  seed: 19,
};

export const ARASH: HumanoidSpec = {
  skin: "#E2AE8B",
  hair: "#1E1815",
  hairStyle: "slick",
  shirt: "#1E928A",
  pants: "#314266",
  shoes: "#F5F2EB",
  plainShirt: true,
  trim: "#F7F2E6",
  proportions: "hero",
  build: 0.94,
  scale: 1.0,
  seed: 23,
};

export const SHARIFI: HumanoidSpec = {
  skin: "#E6B494",
  hair: "#36251F",
  hairStyle: "slick",
  shirt: "#762E5D",
  pants: "#282334",
  shoes: "#3A2230",
  plainShirt: true,
  trim: "#F2E4D4",
  proportions: "hero",
  build: 0.9,
  scale: 0.95,
  seed: 31,
};

type Who = { pose?: Pose; position?: Vec3; yaw?: number; expr?: Expression; hands?: Partial<Record<"L" | "R", HandSet>> };

/** حاج‌آقا جلالی · واحد ۱ (طبقه اول) */
export const HajAgha: React.FC<Who & { bill?: boolean }> = ({ bill, hands, ...who }) => (
  <Humanoid
    spec={HAJ_AGHA}
    {...who}
    hands={bill ? { ...hands, R: { ...hands?.R, pose: HAND_POSES.grip } } : hands}
    slots={{
      head: (
        <>
          <Moustache color="#C2BFC7" />
          <Spectacles color="#2B2430" />
        </>
      ),
      handR: bill ? <RolledBill /> : null,
    }}
  />
);

/** مهندس فرهادی · واحد ۵ (طبقه پنجم) */
export const Mohandes: React.FC<Who & { propR?: React.ReactNode }> = ({ propR, ...who }) => (
  <Humanoid
    spec={MOHANDES}
    {...who}
    slots={{
      spine: (
        // crisp sky-blue shirt V-neck & red comic tie sitting cleanly on the front of the navy blazer torso
        <group position={[0, 0.36, 0.145]}>
          <Toon geometry={geo.cone(0.068, 0.17, 3)} color="#8CC8F5" position={[0, 0.06, 0]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.18]} outline={0.005} />
          <Toon geometry={geo.rbox(0.036, 0.24, 0.015, 0.006)} color="#E84A3C" position={[0, -0.02, 0.012]} outline={0.005} />
          <Toon geometry={geo.cone(0.026, 0.045, 4)} color="#E84A3C" position={[0, -0.15, 0.012]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.35]} outline={0.005} />
        </group>
      ),
      handR: propR ?? null,
    }}
  />
);

/** آرش · واحد ۳ (طبقه سوم) */
export const Arash: React.FC<Who & { phone?: boolean; propR?: React.ReactNode }> = ({ phone, propR, hands, ...who }) => (
  <Humanoid
    spec={ARASH}
    {...who}
    hands={phone ? { ...hands, R: { ...hands?.R, pose: HAND_POSES.grip } } : hands}
    slots={{ handR: propR ?? (phone ? <PhoneProp /> : null) }}
  />
);

/** خانم شریفی · واحد ۴ (طبقه چهارم) */
export const KhanomSharifi: React.FC<Who & { phone?: boolean }> = ({ phone, hands, ...who }) => (
  <Humanoid
    spec={SHARIFI}
    {...who}
    hands={phone ? { ...hands, R: { ...hands?.R, pose: HAND_POSES.grip } } : hands}
    slots={{
      head: (
        <>
          <LongHair color={SHARIFI.hair} />
          <Spectacles color="#4A213A" />
        </>
      ),
      handR: phone ? <PhoneProp /> : null,
    }}
  />
);

// ---------------------------------------------------------------- Yas Building 5-floor facade
const plaqueMat = () =>
  canvasMat("yas-plaque", 512, 160, (ctx, w, h) => {
    ctx.fillStyle = "#143D39";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#FFD23F";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFD23F";
    ctx.font = vazir(72);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ساختمون یاس", w / 2, h / 2 + 4);
  });

/**
 * Five-floor Tehran sandstone apartment block («ساختمون یاس»), centred at origin, standing on y = 0, facing +Z.
 * `alertFloors` (1..5) flashes those units' windows in warm/coral comic alert; `glassFloor` encloses a balcony in neon blue glass.
 */
export const YasFacade: React.FC<{ f?: number; alertFloors?: number[]; highlightFloor?: number; glassFloor?: number; position?: Vec3 }> = ({
  f = 0,
  alertFloors = [],
  highlightFloor,
  glassFloor,
  position = [0, 0, 0],
}) => {
  const W = 5.4;
  const FLOOR_H = 1.65;
  const BASE_H = 2.05;
  const TOTAL_H = BASE_H + 5 * FLOOR_H + 0.55;
  const D_DEPTH = 3.4;
  const fz = D_DEPTH / 2;
  const pulse = 0.5 + 0.5 * Math.sin(f * 0.45);
  return (
    <group position={position}>
      {/* main travertine sandstone tower */}
      <Toon geometry={geo.rbox(W, TOTAL_H, D_DEPTH, 0.08)} color={BUILDING_COLORS.stone} position={[0, TOTAL_H / 2, 0]} outline={0.03} />
      {/* vertical emerald accent pilaster strip on left */}
      <Toon geometry={geo.rbox(0.55, TOTAL_H - 0.3, 0.14, 0.03)} color={BUILDING_COLORS.emerald} position={[-W / 2 + 0.5, TOTAL_H / 2, fz + 0.04]} outline={0.015} />
      {/* rooftop parapet, elevator machine room, water tank */}
      <Toon geometry={geo.rbox(W + 0.25, 0.28, D_DEPTH + 0.25, 0.05)} color={BUILDING_COLORS.stoneDark} position={[0, TOTAL_H + 0.1, 0]} outline={0.025} />
      <Toon geometry={geo.rbox(1.5, 1.05, 1.4, 0.05)} color={BUILDING_COLORS.stoneDark} position={[-1.4, TOTAL_H + 0.65, -0.2]} outline={0.022} />
      <Toon geometry={geo.cyl(0.45, 0.45, 0.9, 20)} color="#DCE5F2" position={[1.35, TOTAL_H + 0.55, -0.3]} outline={0.018} />

      {/* ground floor entrance + brass plaque */}
      <Toon geometry={geo.rbox(W + 0.08, BASE_H, 0.12, 0.03)} color="#454E61" position={[0, BASE_H / 2, fz + 0.02]} outline={0.016} />
      <Toon geometry={geo.rbox(1.85, 1.7, 0.16, 0.04)} color="#1E2332" position={[0, 0.9, fz + 0.06]} outline={0.016} />
      <Flat geometry={geo.plane(1.55, 1.48)} color="#FFE29A" position={[0, 0.92, fz + 0.15]} />
      <Toon geometry={geo.rbox(0.08, 1.5, 0.06, 0.01)} color="#2A3145" position={[0, 0.92, fz + 0.16]} outline={0} />
      {/* «ساختمون یاس» sign plaque */}
      <group position={[0, 1.98, fz + 0.15]}>
        <Toon geometry={geo.rbox(1.72, 0.52, 0.08, 0.02)} color="#143D39" outline={0.012} />
        <mesh geometry={geo.plane(1.62, 0.44)} material={plaqueMat()} position={[0, 0, 0.045]} />
      </group>

      {/* five apartment floors */}
      {[1, 2, 3, 4, 5].map((fl) => {
        const y = BASE_H + (fl - 1) * FLOOR_H + FLOOR_H * 0.52;
        const isAlert = alertFloors.includes(fl);
        const isHi = highlightFloor === fl;
        const winCol = isAlert ? (pulse > 0.5 ? "#FF5B4D" : "#FFD23F") : isHi ? "#FFD23F" : fl % 2 === 0 ? "#FFE5A3" : "#445480";
        return (
          <group key={fl} position={[0, y, fz]}>
            {/* stone floor divider cornice */}
            <Toon geometry={geo.rbox(W + 0.16, 0.12, 0.24, 0.02)} color={BUILDING_COLORS.stoneDark} position={[0, -FLOOR_H * 0.48, 0.04]} outline={0.012} />
            {/* wide balcony on the right half */}
            <group position={[0.75, -0.05, 0.24]}>
              <Toon geometry={geo.rbox(2.85, 0.12, 0.62, 0.02)} color={BUILDING_COLORS.stoneDark} position={[0, -0.58, 0.05]} outline={0.012} />
              <Toon geometry={geo.rbox(2.75, 0.52, 0.08, 0.02)} color={BUILDING_COLORS.emeraldDark} position={[0, -0.3, 0.34]} outline={0.01} />
              {glassFloor === fl ? (
                <Toon geometry={geo.rbox(2.78, 1.32, 0.52, 0.02)} color="#38C4FF" position={[0, 0.08, 0.08]} outline={0.014} />
              ) : (
                <>
                  <Toon geometry={geo.rbox(2.4, 1.05, 0.1, 0.02)} color="#2A3145" position={[0, 0.12, -0.2]} outline={0.01} />
                  <Flat geometry={geo.plane(2.18, 0.88)} color={winCol} position={[0, 0.12, -0.14]} />
                  <Toon geometry={geo.rbox(0.07, 0.9, 0.05, 0.01)} color="#2A3145" position={[0, 0.12, -0.12]} outline={0} />
                </>
              )}
            </group>
            {/* left-side bedroom window */}
            <group position={[-1.45, 0.06, 0.06]}>
              <Toon geometry={geo.rbox(1.1, 0.95, 0.1, 0.02)} color="#2A3145" outline={0.01} />
              <Flat geometry={geo.plane(0.92, 0.78)} color={winCol} position={[0, 0, 0.055]} />
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- Lobby & manager's desk POV
const boardMat = () =>
  canvasMat("lobby-board", 512, 340, (ctx, w, h) => {
    ctx.fillStyle = "#195852";
    ctx.fillRect(0, 0, w, h);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFD23F";
    ctx.font = vazir(42);
    ctx.textAlign = "center";
    ctx.fillText("تابلو اعلانات یاس", w / 2, 54);
    // pinned colourful notes
    const notes: [number, number, number, number, string][] = [
      [40, 96, 130, 100, "#FFF6CC"],
      [195, 102, 135, 115, "#FFD7D0"],
      [352, 92, 120, 105, "#D9F4FF"],
      [85, 220, 170, 90, "#E3FAD8"],
      [282, 224, 155, 86, "#FFF6CC"],
    ];
    for (const [x, y, nw, nh, col] of notes) {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, nw, nh);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, nw, nh);
      ctx.fillStyle = "#E84A3C";
      ctx.beginPath();
      ctx.arc(x + nw / 2, y + 12, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

const mailboxDigitMat = (d: string) =>
  canvasMat(`mbox:${d}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#D6A33A";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = INK;
    ctx.font = vazir(82);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(d, w / 2, h / 2 + 4);
  });

/** Tehran apartment lobby behind the arguing neighbours (who stand around origin facing +Z). */
export const Lobby: React.FC = () => (
  <>
    {/* marble tile floor + emerald border runner */}
    <Toon geometry={geo.plane(28, 28)} color="#EFE6D5" outline={0} rotation={[-Math.PI / 2, 0, 0]} castShadow={false} />
    {Array.from({ length: 15 }, (_, i) => (
      <Flat key={`fx${i}`} geometry={geo.plane(0.025, 14)} color="#D5C8B2" rotation={[-Math.PI / 2, 0, 0]} position={[(i - 7) * 0.75, 0.004, 0]} />
    ))}
    {Array.from({ length: 15 }, (_, i) => (
      <Flat key={`fz${i}`} geometry={geo.plane(14, 0.025)} color="#D5C8B2" rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, (i - 7) * 0.75]} />
    ))}
    <Toon geometry={geo.plane(2.0, 12)} color={BUILDING_COLORS.emerald} outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} castShadow={false} />
    {[-1, 1].map((s) => (
      <Flat key={s} geometry={geo.plane(0.06, 12)} color={BUILDING_COLORS.yellow} rotation={[-Math.PI / 2, 0, 0]} position={[s * 0.9, 0.012, 0]} />
    ))}

    {/* back wall: cream plaster + emerald wainscoting */}
    <Toon geometry={geo.plane(28, 12)} color="#F2E4CC" outline={0} position={[0, 6, -4.6]} castShadow={false} />
    <Toon geometry={geo.rbox(14, 1.55, 0.14, 0.02)} color={BUILDING_COLORS.emerald} position={[0, 0.78, -4.52]} outline={0.01} />
    <Toon geometry={geo.rbox(14, 0.12, 0.2, 0.02)} color={WOOD.mid} position={[0, 1.58, -4.48]} outline={0.01} />

    {/* framed notice board centred behind the neighbours */}
    <group position={[0, 2.75, -4.44]}>
      <Toon geometry={geo.rbox(2.55, 1.72, 0.12, 0.03)} color={WOOD.mid} outline={0.014} />
      <mesh geometry={geo.plane(2.35, 1.54)} material={boardMat()} position={[0, 0, 0.068]} />
    </group>

    {/* 5 brass mailboxes on the right wall section */}
    <group position={[2.25, 2.35, -4.38]}>
      <Toon geometry={geo.rbox(1.55, 1.1, 0.24, 0.03)} color={WOOD.dark} outline={0.012} />
      {["۱", "۲", "۳", "۴", "۵"].map((d, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const x = (col - 1) * 0.47;
        const y = (0.5 - row) * 0.46 - 0.02;
        return (
          <group key={d} position={[x, y, 0.13]}>
            <Toon geometry={geo.rbox(0.4, 0.38, 0.05, 0.01)} color="#D6A33A" outline={0.008} />
            <mesh geometry={geo.plane(0.22, 0.22)} material={mailboxDigitMat(d)} position={[0, -0.04, 0.03]} />
            <Flat geometry={geo.plane(0.28, 0.035)} color={INK} position={[0, 0.11, 0.03]} />
          </group>
        );
      })}
    </group>

    {/* glass lobby entrance door on the left */}
    <group position={[-2.4, 1.6, -4.42]}>
      <Toon geometry={geo.rbox(1.5, 3.1, 0.14, 0.03)} color={BUILDING_COLORS.emeraldDark} outline={0.014} />
      <Flat geometry={geo.plane(1.22, 2.72)} color="#BEEAF5" position={[0, 0.04, 0.08]} />
      <Toon geometry={geo.rbox(0.06, 2.72, 0.06, 0.01)} color={BUILDING_COLORS.emeraldDark} position={[0, 0.04, 0.09]} outline={0} />
      <Toon geometry={geo.rbox(1.22, 0.06, 0.06, 0.01)} color={BUILDING_COLORS.emeraldDark} position={[0, 0.2, 0.09]} outline={0} />
    </group>

    {/* two lush potted lobby plants flanking the notice board */}
    {[-1.55, 1.55].map((x) => (
      <group key={x} position={[x, 0, -3.7]}>
        <Toon geometry={geo.cyl(0.24, 0.18, 0.46, 24)} color="#D4693E" position={[0, 0.23, 0]} outline={0.014} />
        <Toon geometry={geo.cyl(0.27, 0.27, 0.08, 24)} color="#E37E52" position={[0, 0.46, 0]} outline={0.012} />
        <Toon geometry={geo.sphere(0.32, 20)} color="#2E8E53" position={[0, 0.85, 0]} scale={[1.1, 1.25, 1]} outline={0.016} />
        <Toon geometry={geo.sphere(0.22, 16)} color="#40AB68" position={[0.16, 1.05, 0.1]} outline={0.012} />
      </group>
    ))}
  </>
);

/** Chunky wooden-handled green rubber stamp (sits on y = 0). */
export const ManagerStamp: React.FC<{ position?: Vec3; rotation?: Vec3; scale?: number }> = ({ position, rotation, scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {/* green rubber base */}
    <Toon geometry={geo.rbox(0.2, 0.032, 0.12, 0.01)} color={BUILDING_COLORS.emeraldLight} position={[0, 0.016, 0]} outline={0.01} />
    {/* wooden mounting block */}
    <Toon geometry={geo.rbox(0.21, 0.036, 0.13, 0.012)} color={WOOD.light} position={[0, 0.048, 0]} outline={0.01} />
    {/* stem + round knob handle */}
    <Toon geometry={geo.cyl(0.022, 0.03, 0.09, 20)} color={WOOD.mid} position={[0, 0.105, 0]} outline={0.01} />
    <Toon geometry={geo.sphere(0.046, 24)} color={WOOD.light} position={[0, 0.165, 0]} scale={[1, 0.88, 1]} outline={0.012} />
  </group>
);

/** Manager's desk rim + clipboard & stamp along the bottom edge of POV shots. */
export const LobbyDeskEdge: React.FC<{ position: Vec3; target: Vec3; fov: number }> = ({ position, target, fov }) => {
  const h = Math.tan((fov * D) / 2);
  return (
    <CameraAttached position={position} target={target}>
      <group position={[0, -h * 0.98, -1.0]}>
        <Toon geometry={geo.rbox(1.65, 0.06, 0.5, 0.015)} color={WOOD.mid} position={[0, 0.02, 0.05]} outline={0.012} />
        <Toon geometry={geo.rbox(1.65, 0.03, 0.03, 0.01)} color={WOOD.light} position={[0, 0.055, -0.2]} outline={0.01} />
        {/* small green building stamp resting on the corner */}
        <ManagerStamp position={[0.24, 0.052, -0.02]} rotation={[0, -0.35, 0]} scale={0.55} />
        {/* clipboard edge */}
        <Toon geometry={geo.rbox(0.24, 0.014, 0.3, 0.005)} color="#B87A45" position={[-0.14, 0.056, -0.02]} rotation={[0, 0.18, 0]} outline={0.008} />
        <Flat geometry={geo.plane(0.2, 0.25)} color="#FAF7EE" position={[-0.14, 0.065, -0.02]} rotation={[-Math.PI / 2, 0, 0.18]} />
      </group>
    </CameraAttached>
  );
};

// ---------------------------------------------------------------- Title stamp hand slam
const stampedPaperMat = (stamped: boolean) =>
  canvasMat(`stamp-paper:${stamped ? 1 : 0}`, 512, 640, (ctx, w, h) => {
    ctx.fillStyle = "#FBF8F0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1D6A63";
    ctx.fillRect(0, 0, w, 78);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFD23F";
    ctx.font = vazir(40);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("پرونده‌ی ساختمان یاس", w / 2, 42);
    // neat horizontal ledger lines
    ctx.fillStyle = "#D4CBB8";
    for (let i = 0; i < 6; i++) ctx.fillRect(52, 128 + i * 54, w - 104, 12);
    if (stamped) {
      ctx.save();
      ctx.translate(w / 2, 415);
      ctx.rotate(-0.14);
      ctx.strokeStyle = "#1D8A6B";
      ctx.lineWidth = 14;
      ctx.strokeRect(-170, -76, 340, 152);
      ctx.fillStyle = "rgba(29, 138, 107, 0.14)";
      ctx.fillRect(-170, -76, 340, 152);
      ctx.fillStyle = "#1D8A6B";
      ctx.font = vazir(64);
      ctx.fillText("حکم مدیر!", 0, 8);
      ctx.restore();
    }
  });

/**
 * Your right hand slamming the green «مدیر ساختمون» stamp down onto the clipboard sheet on the lobby desk.
 * `up`: 0 = slammed onto the paper, 1 = raised high. `stamped`: reveals the bold green seal on the paper.
 */
export const ManagerStampHand: React.FC<{ up: number; stamped?: boolean; skin?: string; sleeve?: string }> = ({
  up,
  stamped = false,
  skin = "#D8A17A",
  sleeve = "#1D4A5E",
}) => (
  <group>
    {/* wooden clipboard + sheet lying on the desk */}
    <Toon geometry={geo.rbox(0.56, 0.025, 0.72, 0.012)} color={WOOD.light} position={[0, 0.012, 0.04]} outline={0.012} />
    <Toon geometry={geo.rbox(0.24, 0.038, 0.075, 0.01)} color={BUILDING_COLORS.steel} position={[0, 0.036, -0.27]} outline={0.01} />
    <mesh geometry={geo.plane(0.48, 0.6)} material={stampedPaperMat(stamped)} position={[0, 0.028, 0.06]} rotation={[-Math.PI / 2, 0, 0]} />
    {/* ink pad beside the clipboard */}
    <Toon geometry={geo.rbox(0.26, 0.03, 0.18, 0.01)} color="#201C2B" position={[-0.46, 0.015, 0.02]} outline={0.01} />
    <Flat geometry={geo.plane(0.22, 0.14)} color="#1E9E7A" position={[-0.46, 0.033, 0.02]} rotation={[-Math.PI / 2, 0, 0]} />
    {/* stamp + gripping hand dropping straight onto the paper */}
    <group position={[0, 0.03 + up * 0.42, 0.1]} rotation={[up * 12 * D, 0, -up * 16 * D]}>
      <ManagerStamp scale={1.18} />
      <group position={[0.04, 0.21, 0.04]} rotation={[0, 24 * D, 0]} scale={1.15}>
        <Hand side="right" pose={HAND_POSES.grip} skin={skin} position={[0, 0.02, 0.06]} rotation={[-78, 0, 0]} line={0.013} />
        <group position={[0, 0.02, 0.06]} rotation={[-78 * D, 0, 0]}>
          <Flat geometry={geo.cyl(0.056, 0.085, 1.1, 28)} color={sleeve} position={[0, -0.64, 0]} />
          <Toon geometry={geo.cyl(0.052, 0.055, 0.04, 28)} color="#F6F4EC" position={[0, -0.075, 0]} scale={[1.1, 1, 0.85]} outline={0.01} />
        </group>
      </group>
    </group>
  </group>
);

// ---------------------------------------------------------------- Elevator hallway
const elevDisplayMat = (label: string, alert: boolean) =>
  canvasMat(`elev-disp:${label}:${alert ? 1 : 0}`, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#14101A";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = alert ? "#FF4B3E" : "#FFD23F";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.direction = "rtl";
    ctx.fillStyle = alert ? "#FF5247" : "#FFD23F";
    ctx.font = vazir(64);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, w / 2, h / 2 + 4);
  });

const outOfOrderMat = () =>
  canvasMat("out-of-order", 384, 256, (ctx, w, h) => {
    ctx.fillStyle = "#FFD23F";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#E84A3C";
    ctx.fillRect(0, 0, w, 66);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = vazir(42);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("توجه!", w / 2, 36);
    ctx.fillStyle = INK;
    ctx.font = vazir(70);
    ctx.fillText("خراب است!", w / 2, 165);
  });

const stairsSignMat = () =>
  canvasMat("stairs-sign", 256, 128, (ctx, w, h) => {
    ctx.fillStyle = "#1D6A63";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#FBF8F0";
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = vazir(58);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("پله‌ها", w / 2, h / 2 + 4);
  });

/**
 * Apartment floor hallway with twin brushed-steel elevator doors, indicator display, call-button panel,
 * optional animated red X tape (`tapeX` 0..1) over the call button, «خراب است» sign, and stairs door.
 * Wall lies at z = 0; hallway floor extends toward +Z.
 */
export const ElevatorHallway: React.FC<{ display?: string; alert?: boolean; outOfOrder?: boolean; tapeX?: number; spark?: number }> = ({
  display = "خراب",
  alert = true,
  outOfOrder = true,
  tapeX = 0,
}) => (
  <group>
    {/* floor & hallway walls */}
    <Toon geometry={geo.plane(24, 20)} color="#E6D9C3" outline={0} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 8]} castShadow={false} />
    {Array.from({ length: 15 }, (_, i) => (
      <Flat key={`hx${i}`} geometry={geo.plane(0.025, 10)} color="#C8B9A0" rotation={[-Math.PI / 2, 0, 0]} position={[(i - 7) * 0.7, 0.004, 4]} />
    ))}
    <Toon geometry={geo.rbox(16, 4.6, 0.3, 0.01)} color="#F2E4CC" position={[0, 2.3, -0.15]} outline={0} castShadow={false} />
    <Toon geometry={geo.rbox(16, 1.15, 0.34, 0.01)} color={BUILDING_COLORS.emerald} position={[0, 0.58, -0.14]} outline={0.01} />

    {/* elevator frame & twin steel doors centred at x = -0.35 */}
    <group position={[-0.35, 0, 0]}>
      <Toon geometry={geo.rbox(1.96, 2.55, 0.16, 0.03)} color={BUILDING_COLORS.emeraldDark} position={[0, 1.28, 0.04]} outline={0.016} />
      {[-0.42, 0.42].map((dx, i) => (
        <Toon key={i} geometry={geo.rbox(0.8, 2.36, 0.06, 0.015)} color={BUILDING_COLORS.steel} position={[dx, 1.18, 0.11]} outline={0.012} />
      ))}
      {/* centre door seam */}
      <Flat geometry={geo.plane(0.025, 2.36)} color={INK} position={[0, 1.18, 0.145]} />
      {/* indicator display above the doors */}
      <group position={[0, 2.72, 0.08]}>
        <Toon geometry={geo.rbox(0.84, 0.42, 0.09, 0.02)} color="#201C2B" outline={0.012} />
        <mesh geometry={geo.plane(0.76, 0.34)} material={elevDisplayMat(display, alert)} position={[0, 0, 0.05]} />
      </group>
      {/* hanging «خراب است!» card */}
      {outOfOrder ? (
        <group position={[0, 1.56, 0.18]} rotation={[0, 0, -0.05]}>
          <Toon geometry={geo.rbox(0.86, 0.58, 0.03, 0.01)} color={BUILDING_COLORS.yellow} outline={0.012} />
          <mesh geometry={geo.plane(0.82, 0.54)} material={outOfOrderMat()} position={[0, 0, 0.018]} />
        </group>
      ) : null}
    </group>

    {/* elevator call button panel at x = 0.92, y = 1.25 */}
    <group position={[0.92, 1.25, 0.05]}>
      <Toon geometry={geo.rbox(0.28, 0.48, 0.05, 0.015)} color={BUILDING_COLORS.steel} outline={0.012} />
      <Toon geometry={geo.cyl(0.055, 0.055, 0.03, 24)} color={alert ? "#FF5247" : "#FFD23F"} position={[0, 0.08, 0.03]} rotation={[Math.PI / 2, 0, 0]} outline={0.008} />
      <Toon geometry={geo.cyl(0.055, 0.055, 0.03, 24)} color="#D5DFEE" position={[0, -0.09, 0.03]} rotation={[Math.PI / 2, 0, 0]} outline={0.008} />
      {/* animated red X tape slapped over the button */}
      {tapeX > 0.01 ? (
        <group position={[0, 0.01, 0.068]}>
          <Toon geometry={geo.rbox(0.46, 0.075, 0.014, 0.005)} color="#E84A3C" rotation={[0, 0, Math.PI / 4]} scale={[Math.min(1, tapeX * 2), 1, 1]} outline={0.008} />
          {tapeX > 0.45 ? (
            <Toon
              geometry={geo.rbox(0.46, 0.075, 0.014, 0.005)}
              color="#FF3B30"
              position={[0, 0, 0.015]}
              rotation={[0, 0, -Math.PI / 4]}
              scale={[Math.min(1, (tapeX - 0.45) / 0.55), 1, 1]}
              outline={0.008}
            />
          ) : null}
        </group>
      ) : null}
    </group>

    {/* adjacent stairs door on the far right */}
    <group position={[2.25, 0, 0]}>
      <Toon geometry={geo.rbox(1.15, 2.35, 0.12, 0.02)} color={WOOD.mid} position={[0, 1.18, 0.03]} outline={0.014} />
      <Toon geometry={geo.sphere(0.05, 12)} color="#FFD23F" position={[-0.36, 1.08, 0.12]} outline={0.006} />
      <group position={[0, 1.82, 0.11]}>
        <mesh geometry={geo.plane(0.56, 0.28)} material={stairsSignMat()} />
      </group>
    </group>
  </group>
);

// ---------------------------------------------------------------- Floating Telegram Group 3D phone
export type ChatBubble = { sender: string; text: string; color: string; side?: "left" | "right" };

function telegramMat(key: string, title: string, messages: ChatBubble[], shown: number): THREE.MeshBasicMaterial {
  return canvasMat(`tg:${key}:${shown}`, 560, 960, (ctx, w, h) => {
    // chat wallpaper
    ctx.fillStyle = "#D8EAF4";
    ctx.fillRect(0, 0, w, h);
    // subtle pattern dots
    ctx.fillStyle = "rgba(42, 164, 226, 0.12)";
    for (let y = 140; y < h; y += 64) for (let x = 36; x < w; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Telegram blue header bar
    ctx.fillStyle = "#2AA4E2";
    ctx.fillRect(0, 0, w, 132);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = vazir(42);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(title, w - 36, 56);
    ctx.fillStyle = "#DDF5FF";
    ctx.font = vazir(26);
    ctx.fillText("۵ عضو · ۲ نفر در حال تایپ…", w - 36, 102);

    // visible bubbles
    let y = 166;
    messages.slice(0, shown).forEach((m) => {
      const right = m.side !== "left";
      const bw = 440;
      const bh = 166;
      const bx = right ? w - bw - 26 : 26;
      ctx.fillStyle = right ? "#E6FFCE" : "#FFFFFF";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(bx, y, bw, bh, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.font = vazir(28);
      ctx.textAlign = "right";
      ctx.fillText(m.sender, bx + bw - 22, y + 36);

      ctx.fillStyle = INK;
      ctx.font = vazir(34);
      const lines = m.text.split("\n");
      lines.forEach((ln, idx) => ctx.fillText(ln, bx + bw - 22, y + 86 + idx * 44));
      y += bh + 26;
    });
  });
}

/** Giant comic 3D smartphone displaying the Yas Building Telegram group chat with animated message count `shown`. */
export const TelegramPhone: React.FC<{
  id: string;
  title?: string;
  messages: ChatBubble[];
  shown: number;
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
}> = ({ id, title = "گروه ساختمون یاس", messages, shown, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Toon geometry={geo.rbox(1.18, 2.02, 0.12, 0.08)} color="#1E1A2B" outline={0.018} />
    <Toon geometry={geo.rbox(0.28, 0.04, 0.02, 0.01)} color="#36324A" position={[0, 0.92, 0.062]} outline={0} />
    <mesh geometry={geo.plane(1.04, 1.78)} material={telegramMat(id, title, messages, shown)} position={[0, -0.02, 0.066]} />
  </group>
);

// ---------------------------------------------------------------- Comic 3D document card (invoices, deeds, minutes)
function docMat(key: string, header: string, headerColor: string, lines: string[], badge?: { text: string; color: string }): THREE.MeshBasicMaterial {
  return canvasMat(`doc:${key}`, 512, 640, (ctx, w, h) => {
    ctx.fillStyle = "#FBF8F0";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = headerColor;
    ctx.fillRect(0, 0, w, 118);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = vazir(48);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(header, w / 2, 62);

    ctx.fillStyle = INK;
    ctx.font = vazir(42);
    lines.forEach((ln, i) => {
      ctx.fillText(ln, w / 2, 200 + i * 82);
    });

    if (badge) {
      ctx.save();
      ctx.translate(w / 2, 500);
      ctx.rotate(-0.1);
      ctx.fillStyle = badge.color;
      ctx.fillRect(-185, -52, 370, 104);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 8;
      ctx.strokeRect(-185, -52, 370, 104);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = vazir(46);
      ctx.fillText(badge.text, 0, 6);
      ctx.restore();
    }
  });
}

/** Upright or tilted 3D paper document / invoice / deed prop with bold readable Farsi graphics. */
export const DocumentProp: React.FC<{
  id: string;
  header: string;
  headerColor?: string;
  lines: string[];
  badge?: { text: string; color: string };
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
}> = ({ id, header, headerColor = BUILDING_COLORS.emerald, lines, badge, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Toon geometry={geo.rbox(1.12, 1.4, 0.04, 0.015)} color="#FBF8F0" outline={0.016} />
    <mesh geometry={geo.plane(1.06, 1.34)} material={docMat(id, header, headerColor, lines, badge)} position={[0, 0, 0.025]} />
  </group>
);

// ---------------------------------------------------------------- Recap Notice Board (for Episodes 2-10!)
const recapBoardMat = (key: string, title: string, answerText: string, stamped: boolean) =>
  canvasMat(`recap:${key}:${stamped ? 1 : 0}`, 640, 480, (ctx, w, h) => {
    ctx.fillStyle = "#175750";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#FFD23F";
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.direction = "rtl";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = vazir(44);
    ctx.textAlign = "center";
    ctx.fillText(title, w / 2, 105);
    // pinned paper sheet
    ctx.fillStyle = "#FBF8F0";
    ctx.fillRect(72, 155, w - 144, 245);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.strokeRect(72, 155, w - 144, 245);
    ctx.fillStyle = INK;
    ctx.font = vazir(52);
    ctx.fillText(answerText, w / 2, 268);
    if (stamped) {
      ctx.save();
      ctx.translate(w / 2, 345);
      ctx.rotate(-0.08);
      ctx.fillStyle = "#1D8A6B";
      ctx.fillRect(-130, -34, 260, 68);
      ctx.fillStyle = "#FFD23F";
      ctx.font = vazir(38);
      ctx.fillText("تایید قانون ✓", 0, 6);
      ctx.restore();
    }
  });

/** Reusable lobby notice board for Episode 2-10 opening recap shots. */
export const RecapBoard: React.FC<{ id: string; title: string; answerText: string; stamped: boolean; position?: Vec3; scale?: number }> = ({
  id,
  title,
  answerText,
  stamped,
  position = [0, 1.5, 0],
  scale = 1,
}) => (
  <group position={position} scale={scale}>
    <Toon geometry={geo.rbox(2.35, 1.8, 0.14, 0.04)} color={WOOD.mid} outline={0.018} />
    <mesh geometry={geo.plane(2.14, 1.6)} material={recapBoardMat(id, title, answerText, stamped)} position={[0, 0, 0.075]} />
  </group>
);

// ---------------------------------------------------------------- Lobby mailboxes, charge envelopes, electric meter, shaft model
const labelMat = (text: string, bg: string, fg: string, w = 256, h = 160) =>
  canvasMat(`label:${text}:${bg}:${fg}:${w}x${h}`, w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.direction = "rtl";
    ctx.fillStyle = fg;
    ctx.font = vazir(Math.round(h * 0.62));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 4);
  });

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
/** Where the door of mailbox `unit` (1..5) sits on a `MailboxWall` at the origin. */
export const mailboxAt = (unit: number): Vec3 => [((unit - 1) % 3) * 0.6 - (unit > 3 ? 0.3 : 0.6), unit > 3 ? 1.02 : 1.56, 0.16];

/**
 * The lobby's wall of five numbered mailboxes, centred on x = 0 and facing +Z. The door of `open` swings out by
 * `swing` (0 shut, 1 wide open) and `rattle` (radians) shakes it before it gives way.
 */
export const MailboxWall: React.FC<{ open?: number; swing?: number; rattle?: number; position?: Vec3 }> = ({ open, swing = 0, rattle = 0, position = [0, 0, 0] }) => (
  <group position={position}>
    <Toon geometry={geo.rbox(2.1, 1.36, 0.3, 0.03)} color={BUILDING_COLORS.emeraldDark} position={[0, 1.3, 0]} outline={0.02} />
    <Toon geometry={geo.rbox(1.5, 0.2, 0.05, 0.02)} color={BUILDING_COLORS.yellow} position={[0, 2.12, 0.05]} outline={0.014} />
    <mesh geometry={geo.plane(1.4, 0.15)} material={labelMat("صندوق پست · ساختمون یاس", BUILDING_COLORS.yellow, INK, 1024, 110)} position={[0, 2.12, 0.08]} />
    {[1, 2, 3, 4, 5].map((u) => {
      const [x, y, z] = mailboxAt(u);
      const isOpen = u === open;
      return (
        <group key={u} position={[x, y, z]}>
          <Flat geometry={geo.plane(0.5, 0.44)} color="#0B2422" position={[0, 0, -0.005]} />
          {/* hinged on its left edge */}
          <group position={[-0.25, 0, 0]} rotation={[0, isOpen ? -swing * 112 * D + rattle : 0, 0]}>
            <Toon geometry={geo.rbox(0.5, 0.44, 0.035, 0.012)} color={isOpen ? BUILDING_COLORS.coral : BUILDING_COLORS.steel} position={[0.25, 0, 0.02]} outline={0.014} />
            <mesh geometry={geo.plane(0.2, 0.2)} material={labelMat(FA_DIGITS[u], "#FBF8F0", INK, 128, 128)} position={[0.25, 0.06, 0.04]} />
            <Flat geometry={geo.rbox(0.26, 0.03, 0.01, 0.004)} color={INK} position={[0.25, -0.13, 0.04]} />
          </group>
        </group>
      );
    })}
  </group>
);

/** A monthly charge bill in its envelope. */
export const ChargeEnvelope: React.FC<{ position?: Vec3; rotation?: Vec3; scale?: number; color?: string }> = ({ position, rotation, scale = 1, color = "#FBF8F0" }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Toon geometry={geo.rbox(0.36, 0.24, 0.02, 0.008)} color={color} outline={0.012} />
    <Flat geometry={geo.cone(0.17, 0.12, 3)} color="#E3DCCB" position={[0, 0.05, 0.012]} rotation={[0, 0, Math.PI]} scale={[1, 1, 0.02]} />
    <Flat geometry={geo.rbox(0.13, 0.055, 0.004, 0.004)} color={BUILDING_COLORS.coral} position={[-0.08, -0.07, 0.012]} />
  </group>
);

/** A unit's electricity meter; `reading` is drawn on its counter and the disc turns with `spin` (radians). */
export const ElectricMeter: React.FC<{ reading?: string; spin?: number; position?: Vec3; rotation?: Vec3; scale?: number }> = ({ reading = "۰۰۰۰", spin = 0, position, rotation, scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Toon geometry={geo.rbox(0.62, 0.8, 0.22, 0.05)} color={BUILDING_COLORS.steel} outline={0.016} />
    <Toon geometry={geo.rbox(0.5, 0.2, 0.03, 0.012)} color={INK} position={[0, 0.2, 0.11]} outline={0} />
    <mesh geometry={geo.plane(0.46, 0.16)} material={labelMat(reading, "#101820", "#7CFFB2", 384, 128)} position={[0, 0.2, 0.128]} />
    <Toon geometry={geo.cyl(0.17, 0.17, 0.03, 28)} color="#F7F1E4" position={[0, -0.14, 0.11]} rotation={[Math.PI / 2, 0, 0]} outline={0.012} />
    <group position={[0, -0.14, 0.13]} rotation={[0, 0, spin]}>
      <Flat geometry={geo.rbox(0.03, 0.15, 0.006, 0.004)} color={BUILDING_COLORS.coral} position={[0, 0.06, 0]} />
    </group>
  </group>
);

/** A table model of the building with its shared elevator shaft lit through all five floors. */
export const MiniShaft: React.FC<{ f: number; position?: Vec3 }> = ({ f, position = [0.68, 0, 0.1] }) => (
  <group position={position} rotation={[0, -0.35 + 0.12 * Math.sin(f * 0.08), 0]}>
    <Toon geometry={geo.rbox(0.54, 1.38, 0.44, 0.03)} color={BUILDING_COLORS.stone} position={[0, 0.69, 0]} outline={0.014} />
    <Flat geometry={geo.plane(0.2, 1.24)} color="#2AD6A8" position={[0, 0.69, 0.226]} />
    {[0, 1, 2, 3, 4].map((fl) => (
      <Flat key={fl} geometry={geo.plane(0.46, 0.02)} color={INK} position={[0, 0.14 + fl * 0.26, 0.228]} />
    ))}
    <Toon geometry={geo.rbox(0.16, 0.2, 0.06, 0.01)} color={BUILDING_COLORS.yellow} position={[0, 0.25 + 0.85 * (0.5 + 0.5 * Math.sin(f * 0.11)), 0.24]} outline={0.008} />
  </group>
);
