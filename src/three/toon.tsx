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

export function toonMat(color: string, opts: { map?: THREE.Texture; side?: THREE.Side; bands?: number } = {}): THREE.MeshToonMaterial {
  const key = `toon:${color}:${opts.map?.uuid ?? ""}:${opts.side ?? 0}:${opts.bands ?? 3}`;
  return cached(key, () => new THREE.MeshToonMaterial({ color, gradientMap: toonRamp(opts.bands), map: opts.map ?? null, side: opts.side ?? THREE.FrontSide }));
}

/** Unlit colour: lit windows, lamp bulbs, glows. */
export function flatMat(color: string, opacity = 1): THREE.MeshBasicMaterial {
  return cached(`flat:${color}:${opacity}`, () => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: true }));
}

/** Inverted hull: back faces pushed out along the normal, drawn in ink. Width in metres. */
export function outlineMat(width = OUTLINE, color = INK): THREE.ShaderMaterial {
  return cached(`outline:${width}:${color}`, () => {
    const m = new THREE.ShaderMaterial({
      uniforms: { width: { value: width }, color: { value: new THREE.Color(color) } },
      vertexShader: /* glsl */ `
        uniform float width;
        void main() {
          // extrude in world units regardless of the object's scale
          vec3 n = normalize(normal);
          vec4 world = modelMatrix * vec4(position, 1.0);
          vec3 wn = normalize(mat3(modelMatrix) * n);
          world.xyz += wn * width;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 color;
        void main() {
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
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

/** Canvas stripes (shirts, awnings). Horizontal bands, `count` repeats over the texture height. */
export function stripes(a: string, b: string, count = 8): THREE.Texture {
  return cached(`stripes:${a}:${b}:${count}`, () => {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = count * 16;
    const ctx = c.getContext("2d")!;
    for (let i = 0; i < count * 2; i++) {
      ctx.fillStyle = i % 2 ? b : a;
      ctx.fillRect(0, i * 8, 4, 8);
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
    {outline > 0 ? <mesh geometry={geometry} material={outlineMat(outline, ink)} /> : null}
  </group>
);

/** Unlit mesh (no outline): windows, bulbs, sky glows. */
export const Flat: React.FC<MeshProps & { geometry: THREE.BufferGeometry; color: string; opacity?: number }> = ({ geometry, color, opacity = 1, ...rest }) => (
  <mesh geometry={geometry} material={flatMat(color, opacity)} {...rest} />
);
