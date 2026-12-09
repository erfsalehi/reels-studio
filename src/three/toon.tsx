import React from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { ThreeElements } from "@react-three/fiber";

/**
 * Toon look for three.js shots: cel-banded MeshToonMaterial + inverted-hull outlines, matching the
 * cartoon style pack (3 bands, even dark outline on every character and prop).
 * Geometries and materials are cached by their parameters: a shot re-renders every frame and must
 * not rebuild GPU resources each time.
 */

export const INK = "#1B1320";
export const OUTLINE = 0.018; // metres of hull; ~4-6 px on a character a third of the frame tall

const cache = new Map<string, unknown>();
function cached<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/** Stepped light ramp: shadow, mid, lit. Nearest filtering keeps the band edges hard. */
export function toonRamp(bands = 3): THREE.DataTexture {
  return cached(`ramp:${bands}`, () => {
    const levels = bands === 2 ? [110, 255] : bands === 4 ? [90, 150, 205, 255] : [105, 175, 255];
    const tex = new THREE.DataTexture(new Uint8Array(levels), levels.length, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  });
}

/**
 * How Toon meshes are shaded, for trying other looks on the same scene (look-dev stills).
 * toon: cel bands (the house look); soft: smooth diffuse, like modern 3D animation; clay: rough with a
 * fingerprint bump; flat: unlit fills; comic: two hard tones where the lit side is the exact
 * colour picked and the shadow side a cool painted tint, a floodlight rim, and ink lines that vary in
 * weight. `outline` scales every hull (0 hides them); `ink` "tint" draws each part's outline in a dark
 * shade of its own fill (80s cel) instead of one ink.
 */
export type ToonLook = { shading: "toon" | "soft" | "clay" | "flat" | "comic"; bands: number; outline: number; ink: string };
export const DEFAULT_LOOK: ToonLook = { shading: "toon", bands: 3, outline: 1, ink: INK };
let look: ToonLook = DEFAULT_LOOK;
/** Set before the scene renders (e.g. at the top of a composition component). */
export function setToonLook(l: Partial<ToonLook> = {}): void {
  look = { ...DEFAULT_LOOK, ...l };
}
export const toonLook = (): ToonLook => look;

/** Soft value noise for the clay bump (thumbprints and lumps). */
function clayBump(): THREE.Texture {
  return cached("claybump", () => {
    const n = 256;
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, n, n);
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
      const x = r() * n, y = r() * n, rad = 3 + r() * 14, v = Math.round(100 + r() * 56);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${v},${v},${v},0.35)`);
      g.addColorStop(1, "rgba(128,128,128,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    return t;
  });
}

export function toonMat(color: string, opts: { map?: THREE.Texture; side?: THREE.Side; bands?: number } = {}): THREE.Material {
  const bands = opts.bands ?? look.bands;
  const key = `${look.shading}:${color}:${opts.map?.uuid ?? ""}:${opts.side ?? 0}:${bands}`;
  const base = { color, map: opts.map ?? null, side: opts.side ?? THREE.FrontSide };
  return cached(key, () => {
    switch (look.shading) {
      case "soft":
        return new THREE.MeshLambertMaterial(base);
      case "clay":
        return new THREE.MeshStandardMaterial({ ...base, roughness: 0.78, metalness: 0, bumpMap: clayBump(), bumpScale: 6 });
      case "flat":
        return new THREE.MeshBasicMaterial(base);
      case "comic":
        return comicMat(base);
      default:
        return new THREE.MeshToonMaterial({ ...base, gradientMap: toonRamp(bands) });
    }
  });
}

/**
 * The comic look's mood: how a scene's light colours the two tones. The material paints the lit side as
 * fill x `lit` and the shadow side as fill x `shadow` (multipliers, linear RGB), then adds a hard band
 * of `rim` light along edges that face up and sideways. `gradient` 0..1 brings back a soft top-lit
 * shading on the lit side (off: curved things such as hair and shoulders stay in two flat tones).
 */
export type ComicMood = { shadow: [number, number, number]; lit: [number, number, number]; rim: [number, number, number]; rimAmount: number; gradient: number };
export const MOODS = {
  /** Daylight: colours as picked, cool violet shadows, a warm rim. */
  day: { shadow: [0.5, 0.47, 0.68], lit: [1, 1, 1], rim: [1.0, 0.93, 0.8], rimAmount: 0.32, gradient: 0 },
  /** Low sun: warm light, plum shadows, an orange rim. */
  dusk: { shadow: [0.5, 0.38, 0.58], lit: [1.0, 0.93, 0.84], rim: [1.0, 0.7, 0.42], rimAmount: 0.42, gradient: 0 },
  /** Night under lamps or floodlights: cool light, deep blue shadows, a strong blue-white rim. */
  night: { shadow: [0.28, 0.32, 0.58], lit: [0.86, 0.91, 1.0], rim: [0.72, 0.86, 1.0], rimAmount: 0.5, gradient: 0 },
  /** Indoors: soft neutral shadows and next to no rim. */
  indoor: { shadow: [0.6, 0.55, 0.62], lit: [1.0, 0.98, 0.95], rim: [1.0, 0.95, 0.85], rimAmount: 0.14, gradient: 0 },
} satisfies Record<string, ComicMood>;

// one set of uniforms shared by every comic material, so a mood set while a shot renders reaches them all
const comicUniforms = {
  cShadow: { value: new THREE.Color(...MOODS.day.shadow) },
  cLit: { value: new THREE.Color(...MOODS.day.lit) },
  cRim: { value: new THREE.Color(...MOODS.day.rim) },
  cRimAmt: { value: MOODS.day.rimAmount },
  cGrad: { value: MOODS.day.gradient },
  cLitAt: { value: 0.62 },
};
/** Set the mood for the shot being rendered (see `Mood` in Stage.tsx); with no argument, back to daylight. */
export function setComicMood(m: Partial<ComicMood> = {}): void {
  const mood = { ...MOODS.day, ...m };
  comicUniforms.cShadow.value.setRGB(...mood.shadow);
  comicUniforms.cLit.value.setRGB(...mood.lit);
  comicUniforms.cRim.value.setRGB(...mood.rim);
  comicUniforms.cRimAmt.value = mood.rimAmount;
  comicUniforms.cGrad.value = mood.gradient;
}

/**
 * MeshToonMaterial (so lights and cast shadows still work) whose result is repainted: where the light
 * reaching the surface is above cLitAt the fill shows in the mood's lit colour, below it in the shadow
 * colour, both flat, with a hard-edged rim of light on edges facing up and sideways.
 */
function comicMat(base: { color: string; map: THREE.Texture | null; side: THREE.Side }): THREE.MeshToonMaterial {
  const m = new THREE.MeshToonMaterial({ ...base, gradientMap: toonRamp(2) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, comicUniforms);
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "uniform vec3 cShadow; uniform vec3 cLit; uniform vec3 cRim; uniform float cRimAmt; uniform float cLitAt; uniform float cGrad;\nvoid main() {")
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `{
          vec3 fill = diffuseColor.rgb;
          float lev = dot(outgoingLight, vec3(.299, .587, .114)) / max(dot(fill, vec3(.299, .587, .114)), 1e-4);
          float w = fwidth(lev) * 1.5 + 1e-4;
          float lit = smoothstep(cLitAt - w, cLitAt + w, lev);
          vec3 nv = normalize(normal);
          vec3 vd = normalize(vViewPosition);
          float grad = mix(1., mix(.9, 1.06, clamp(nv.y * .5 + .5, 0., 1.)), cGrad);
          vec3 col = mix(fill * cShadow, fill * cLit * grad, lit);
          // the rim is a band with a hard edge (one pixel of anti-aliasing), like the shadow line
          float edge = 1. - abs(dot(nv, vd));
          float we = fwidth(edge) * 1.2 + 1e-4;
          float wy = fwidth(nv.y) * 1.2 + 1e-4;
          // only where the surface curves away: flat ground and walls seen at a low angle are not an edge
          vec3 dn = fwidth(nv);
          float rim = smoothstep(.74 - we, .74 + we, edge) * smoothstep(.05 - wy, .05 + wy, nv.y) * step(1e-5, dn.x + dn.y + dn.z);
          col += cRim * rim * cRimAmt * (.35 + .65 * lit);
          outgoingLight = col;
        }
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => "comic";
  return m;
}

/** Outline colour for a fill under the current look. */
function inkFor(fill: string, ink: string): string {
  if (ink !== INK) return ink; // a part that asked for its own ink keeps it
  if (look.ink !== "tint") return look.ink;
  const c = new THREE.Color(fill);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + 0.1), Math.min(0.22, hsl.l * 0.4)).getHexString()}`;
}

/** Unlit colour: lit windows, lamp bulbs, glows. */
export function flatMat(color: string, opacity = 1): THREE.MeshBasicMaterial {
  return cached(`flat:${color}:${opacity}`, () => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: true }));
}

/** Unlit colour brighter than white by `gain`: a lamp that the post chain's bloom picks up (see PostOptions.bloom) and nothing else does. */
export function lampMat(color: string, gain = 3): THREE.MeshBasicMaterial {
  return cached(`lamp:${color}:${gain}`, () => {
    const m = new THREE.MeshBasicMaterial({ fog: false, toneMapped: false });
    m.color.set(color).multiplyScalar(gain);
    return m;
  });
}

/** Inverted hull: back faces pushed out along the normal, drawn in ink. Width in metres. Takes the scene's fog, so far lines fade with their fills. */
export function outlineMat(width = OUTLINE, color = INK, varied = false): THREE.ShaderMaterial {
  return cached(`outline:${width}:${color}:${varied}`, () => {
    const m = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { width: { value: width }, color: { value: new THREE.Color(color) }, varied: { value: varied ? 1 : 0 } }]),
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        uniform float width; uniform float varied;
        void main() {
          // extrude in world units regardless of the object's scale
          vec3 n = normalize(normal);
          #ifdef USE_INSTANCING
            vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vec3 wn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * n);
          #else
            vec4 world = modelMatrix * vec4(position, 1.0);
            vec3 wn = normalize(mat3(modelMatrix) * n);
          #endif
          // comic: a brush line, thicker on the side away from the key light and swelling along its length
          float vary = 1. + varied * (.55 * max(0., -dot(wn, normalize(vec3(.35, 1., .5)))) + .35 * sin(dot(world.xyz, vec3(9.1, 7.3, 8.7))) - .15);
          // comic: the width is a brush size on screen (OUTLINE ~ 6.5 px of a 1920 px frame), not metres,
          // so a hand at 40 cm and a player at 20 m get the same weight of line
          float metresPerPx = 2. * -(viewMatrix * world).z / (projectionMatrix[1][1] * 1920.);
          float w = varied > .5 ? (width / ${OUTLINE.toFixed(4)}) * 6.5 * metresPerPx : width;
          world.xyz += wn * w * vary;
          vec4 mvPosition = viewMatrix * world;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform vec3 color;
        void main() {
          gl_FragColor = vec4(color, 1.0);
          // same order as three's own materials, so a line fades exactly like the fill beside it
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
      side: THREE.BackSide,
      fog: true,
    });
    return m;
  });
}

/** Cached geometry factories. Smooth normals everywhere so the hull has no cracks. */
export const geo = {
  sphere: (r: number, seg = 32) => cached(`sph:${r}:${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75))),
  /** Capsule along Y, total height = length + 2r, centred on the origin. */
  capsule: (r: number, length: number) => cached(`cap:${r}:${length}`, () => new THREE.CapsuleGeometry(r, length, 8, 24)),
  rbox: (w: number, h: number, d: number, r = 0.02) =>
    cached(`rbox:${w}:${h}:${d}:${r}`, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4))),
  cyl: (rTop: number, rBottom: number, h: number, seg = 24, open = false, thetaStart = 0, thetaLength = Math.PI * 2) =>
    cached(`cyl:${rTop}:${rBottom}:${h}:${seg}:${open}:${thetaStart}:${thetaLength}`, () => new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open, thetaStart, thetaLength)),
  cone: (r: number, h: number, seg = 4) => cached(`cone:${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  torus: (r: number, tube: number, arc = Math.PI * 2) => cached(`tor:${r}:${tube}:${arc}`, () => new THREE.TorusGeometry(r, tube, 10, 32, arc)),
  plane: (w: number, h: number) => cached(`pl:${w}:${h}`, () => new THREE.PlaneGeometry(w, h)),
  /** A gable roof: triangular prism along X. */
  gable: (w: number, h: number, d: number) =>
    cached(`gable:${w}:${h}:${d}`, () => {
      const s = new THREE.Shape();
      s.moveTo(-d / 2, 0);
      s.lineTo(d / 2, 0);
      s.lineTo(0, h);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
      g.translate(0, 0, -w / 2);
      g.rotateY(Math.PI / 2);
      g.computeVertexNormals();
      return g;
    }),
};

/** Canvas stripes (shirts, awnings). `count` repeats: horizontal bands over the texture height, or around it when `vertical`. */
export function stripes(a: string, b: string, count = 8, vertical = false): THREE.Texture {
  return cached(`stripes:${a}:${b}:${count}:${vertical}`, () => {
    const c = document.createElement("canvas");
    c.width = vertical ? count * 16 : 4;
    c.height = vertical ? 4 : count * 16;
    const ctx = c.getContext("2d")!;
    for (let i = 0; i < count * 2; i++) {
      ctx.fillStyle = i % 2 ? b : a;
      if (vertical) ctx.fillRect(i * 8, 0, 8, 4);
      else ctx.fillRect(0, i * 8, 4, 8);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
  });
}

type MeshProps = Omit<ThreeElements["mesh"], "geometry" | "material" | "children">;

/** A toon mesh with its outline. `outline={0}` for parts too small or flat to outline. */
export const Toon: React.FC<
  MeshProps & { geometry: THREE.BufferGeometry; color: string; outline?: number; map?: THREE.Texture; side?: THREE.Side; ink?: string }
> = ({ geometry, color, outline = OUTLINE, map, side, ink = INK, castShadow = true, receiveShadow = true, ...rest }) => (
  <group {...(rest as ThreeElements["group"])}>
    <mesh geometry={geometry} material={toonMat(color, { map, side })} castShadow={castShadow} receiveShadow={receiveShadow} />
    {outline > 0 && look.outline > 0 ? <mesh geometry={geometry} material={outlineMat(outline * look.outline, inkFor(color, ink), look.shading === "comic")} /> : null}
  </group>
);

/** Unlit mesh (no outline): windows, bulbs, sky glows. */
export const Flat: React.FC<MeshProps & { geometry: THREE.BufferGeometry; color: string; opacity?: number }> = ({ geometry, color, opacity = 1, ...rest }) => (
  <mesh geometry={geometry} material={flatMat(color, opacity)} {...rest} />
);
