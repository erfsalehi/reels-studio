/**
 * Look-dev stills: the referee close-up from shot_03 in several styles, one frame each, to pick the
 * channel's look. Render one with
 *   npx remotion still reels/davar-toei-01/three/lookdev.tsx look-<id> out.png --gl=angle
 * Style cues for anime-80s, midcentury, risograph, pop-art, crayon and pixel come from the Lemo-Opuscar
 * style library (github.com/lemomo-ai/lemo-opuscar, CC BY-NC 4.0 docs, followed to make our own film).
 * Line-detecting looks draw outlines in key magenta and repaint them in the screen pass.
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { Composition, registerRoot } from "remotion";
import {
  CameraAttached,
  CameraRig,
  DuskLights,
  Hand,
  HAND_POSES,
  Humanoid,
  idlePose,
  layerPose,
  Rain,
  setToonLook,
  ShotCanvas,
  Sky,
  Stadium,
  type HumanoidSpec,
  type PostOptions,
  type ToonLook,
  type Vec3,
} from "../../../src/three";
import { HEIGHT, WIDTH } from "../../../src/schema/constants";
import { Referee, REFEREE } from "./referee";

const KEY = "#FF00FF";

const COMMON = /* glsl */ `
  varying vec2 vUv; uniform sampler2D tColor; uniform vec2 res;
  vec3 toS(vec3 c){ return pow(max(c, 0.), vec3(1. / 2.2)); }
  vec3 src(vec2 uv){ return toS(texture2D(tColor, uv).rgb); }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p *= 2.03; a *= .5; } return s; }
  float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
  float keyAmt(vec3 c){ float m = max(max(c.r, c.b), .04); return smoothstep(.13, .3, (min(c.r, c.b) - c.g) / m) * smoothstep(.03, .12, m); }   // key-magenta outline, also where blended into dark fills
  float vig(float a){ return 1. - a * smoothstep(.35, .9, length((vUv - .5) * vec2(1., 1.35))); }
  /** fill colour near uv, stepping away from outline pixels */
  vec3 fillAt(vec2 uv, vec2 dir){ vec3 c = src(uv); for (int i = 1; i < 12; i++){ if (keyAmt(c) < .01) return c; c = src(uv + dir * float(i)); } c = src(uv - dir); return keyAmt(c) < .01 ? c : vec3(.5); }
`;

const hex3 = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

// ---------------------------------------------------------------- risograph plates
const PAPER = hex3("#F3EDE0");
const INKS = ["#FF665E", "#0078BF", "#FFE800"].map(hex3);
/** Ink absorptions per channel (columns = inks); its inverse turns a colour's absorption into plate densities. */
const rinv = (() => {
  const a = (v: number) => -Math.log(Math.max(v, 0.03));
  const m = new THREE.Matrix3().set(
    a(INKS[0].x), a(INKS[1].x), a(INKS[2].x),
    a(INKS[0].y), a(INKS[1].y), a(INKS[2].y),
    a(INKS[0].z), a(INKS[1].z), a(INKS[2].z),
  );
  return m.invert();
})();

// ---------------------------------------------------------------- pixel palette (ENDESGA 32, free)
const ENDESGA = "be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569"
  .split(" ")
  .map((h) => hex3(`#${h}`));

type Style = { id: string; name: string; look: Partial<ToonLook>; frag?: string; uniforms?: () => Record<string, THREE.IUniform> };

const STYLES: Style[] = [
  { id: "toon", name: "House toon (current)", look: {} },
  {
    id: "anime80s",
    name: "80s anime cel",
    look: { bands: 2, ink: "tint", outline: 1.25 },
    frag: /* glsl */ `void main(){
      vec2 px = 1. / res;
      vec3 c = src(vUv);
      vec3 cb = (src(vUv + vec2(-2., 0.) * px) + src(vUv + vec2(3., 0.) * px) + src(vUv + vec2(7., 0.) * px)) / 3.;
      vec3 col = cb - lum(cb) + lum(c);                         // sharp luma, smeared chroma (tape)
      vec3 glow = vec3(0.);
      for (int i = 0; i < 24; i++){ float a = float(i) * 2.39996; float r = 5. + float(i) * 2.4;
        glow += max(src(vUv + vec2(cos(a), sin(a)) * r * px) - .72, 0.); }
      col += glow / 24. * vec3(1., .5, .32) * 2.2;                // halation
      col *= .9 + .1 * sin(gl_FragCoord.y * 3.14159 / 1.5);      // scanlines
      col *= vig(.4);
      col += (hash(gl_FragCoord.xy) - .5) * .035;
      gl_FragColor = vec4(col, 1.);
    }`,
  },
  { id: "soft3d", name: "Soft 3D (no outlines)", look: { shading: "soft", outline: 0 } },
  { id: "clay", name: "Clay / stop-motion", look: { shading: "clay", outline: 0 } },
  {
    id: "midcentury",
    name: "1950s flat toon",
    look: { bands: 2, outline: 1.6, ink: KEY },
    frag: /* glsl */ `void main(){
      vec2 px = 1. / res;
      float ink = keyAmt(src(vUv));
      vec2 jit = vec2(4., -3.) * px;                               // fill printed off its line
      vec3 f = fillAt(vUv - jit, -jit);
      f = mix(f, f * vec3(1.04, 1., .84), .55);
      f = floor(f * 7. + .5) / 7.;
      vec3 paper = vec3(.95, .91, .83);
      vec3 col = mix(f, paper, .14) * (.92 + .12 * fbm(gl_FragCoord.xy * .35));
      col = mix(col, vec3(.16, .12, .10), clamp(ink * 1.4, 0., 1.) * (.85 + .15 * vnoise(gl_FragCoord.xy * .05)));
      col *= vig(.28);
      gl_FragColor = vec4(col, 1.);
    }`,
  },
  {
    id: "riso",
    name: "Risograph print",
    look: { bands: 3, outline: 0 },
    uniforms: () => ({ minv: { value: rinv }, paper: { value: PAPER }, ink0: { value: INKS[0] }, ink1: { value: INKS[1] }, ink2: { value: INKS[2] } }),
    frag: /* glsl */ `uniform mat3 minv; uniform vec3 paper, ink0, ink1, ink2;
      vec3 dens(vec2 uv){ vec3 c = src(uv); vec3 A = -log(max(c / paper, vec3(.03))); return clamp(minv * A, 0., 1.); }
      float plate(float d, float ang, float k){
        if (d > .9) return 1. - step(.985, hash(floor(gl_FragCoord.xy / 2.) + k));   // solid with pinholes
        float s = sin(ang), co = cos(ang);
        vec2 q = mat2(co, -s, s, co) * gl_FragCoord.xy / 9.;
        float v = .5 + .25 * (cos(6.2832 * q.x) + cos(6.2832 * q.y));
        float g = (vnoise(gl_FragCoord.xy * .7 + k * 9.) - .5) * .12;
        return smoothstep(1. - d - .07, 1. - d + .07, v + g);
      }
      void main(){
        vec2 px = 1. / res;
        float d0 = dens(vUv + vec2(3., -2.) * px).x;
        float d1 = dens(vUv).y;
        float d2 = dens(vUv + vec2(-2., 3.) * px).z;
        float streak = .88 + .12 * vnoise(vec2(gl_FragCoord.x * .02, gl_FragCoord.y * .002));
        vec3 col = paper * (.97 + .03 * fbm(gl_FragCoord.xy * .5));
        col *= mix(vec3(1.), ink0, plate(d0, .26, 1.) * streak);
        col *= mix(vec3(1.), ink1, plate(d1, .79, 2.) * streak);
        col *= mix(vec3(1.), ink2, plate(d2, 1.31, 3.) * streak);
        gl_FragColor = vec4(col, 1.);
      }`,
  },
  {
    id: "popart",
    name: "Pop-art / comic dots",
    look: { bands: 3, outline: 1.7, ink: KEY },
    frag: /* glsl */ `
      vec3 PAL[9];
      vec3 nearest(vec3 c){ vec3 b = PAL[0]; float bd = 9.; for (int i = 0; i < 9; i++){ float d = distance(c, PAL[i]); if (d < bd){ bd = d; b = PAL[i]; } } return b; }
      void main(){
        PAL[0] = vec3(.98, .95, .89); PAL[1] = vec3(.89, .14, .10); PAL[2] = vec3(1., .83, 0.); PAL[3] = vec3(0., .34, .72);
        PAL[4] = vec3(.07, .07, .09); PAL[5] = vec3(.96, .74, .60); PAL[6] = vec3(.10, .63, .29); PAL[7] = vec3(.55, .30, .20); PAL[8] = vec3(.20, .22, .42);
        vec2 px = 1. / res;
        float ink = keyAmt(src(vUv));
        vec2 jit = vec2(3., 2.) * px;
        vec3 c = fillAt(vUv + jit, jit);
        vec3 lit = c * 1.55;                                        // the lit band's colour, roughly
        vec3 P = nearest(clamp(mix(vec3(lum(lit)), lit, 1.35), 0., 1.));
        float shade = clamp(1.6 * (lum(P) - lum(c * 1.45)) / max(lum(P), .1), 0., 1.);
        vec2 q = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / 10.;
        float dotv = length(fract(q) - .5);
        float dots = 1. - smoothstep(.5 * sqrt(shade) - .04, .5 * sqrt(shade) + .04, dotv);
        vec3 col = mix(P, P * .35, dots * step(.08, shade));
        col *= .97 + .03 * fbm(gl_FragCoord.xy * .4);
        col = mix(col, vec3(.06, .05, .07), ink);
        gl_FragColor = vec4(col, 1.);
      }`,
  },
  {
    id: "crayon",
    name: "Crayon drawing",
    look: { bands: 2, outline: 1.15, ink: KEY },
    frag: /* glsl */ `void main(){
      vec2 px = 1. / res;
      vec2 wob = (vec2(vnoise(gl_FragCoord.xy / 40.), vnoise(gl_FragCoord.xy / 40. + 17.)) - .5) * 5. * px;
      vec2 uv = vUv + wob;
      float ink = keyAmt(src(uv));
      vec3 f = fillAt(uv, vec2(2., 1.) * px);
      vec3 paper = vec3(.97, .95, .90);
      float tooth = fbm(gl_FragCoord.xy * .55);
      vec2 dir = normalize(vec2(.8, .6));
      float h = dot(gl_FragCoord.xy, dir) + 9. * vnoise(gl_FragCoord.xy * .012);
      float stroke = .5 + .5 * sin(h * 6.2832 / 6.);
      float pressure = mix(.45, 1., 1. - lum(f)) * (lum(f) > .86 ? .35 : 1.);
      float cov = smoothstep(1. - pressure, 1.25 - pressure, tooth * .65 + stroke * .45);
      vec3 col = mix(paper, f * 1.08, cov);
      col = mix(col, vec3(.17, .14, .31), ink * smoothstep(.25, .55, tooth + .2));
      col *= .96 + .06 * fbm(gl_FragCoord.xy * .08);
      gl_FragColor = vec4(col, 1.);
    }`,
  },
  {
    id: "pixel",
    name: "16-bit pixel art",
    look: { bands: 3, outline: 1.0, ink: KEY },
    uniforms: () => ({ pal: { value: ENDESGA } }),
    frag: /* glsl */ `uniform vec3 pal[32];
      float bayer(vec2 p){ int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.)); int i = x + y * 4;
        int m[16]; m[0]=0; m[1]=8; m[2]=2; m[3]=10; m[4]=12; m[5]=4; m[6]=14; m[7]=6; m[8]=3; m[9]=11; m[10]=1; m[11]=9; m[12]=15; m[13]=7; m[14]=13; m[15]=5;
        for (int k = 0; k < 16; k++) if (k == i) return float(m[k]) / 16.; return 0.; }
      void main(){
        vec2 low = res / 4.;
        vec2 cell = floor(vUv * low);
        vec3 c = src((cell + .5) / low);
        if (keyAmt(c) > .3) { gl_FragColor = vec4(pal[25], 1.); return; }
        c += (bayer(cell) - .5) * .09;
        vec3 b = pal[0]; float bd = 9.;
        for (int i = 0; i < 32; i++){ float d = distance(c, pal[i]); if (d < bd){ bd = d; b = pal[i]; } }
        gl_FragColor = vec4(b, 1.);
      }`,
  },
];

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Renders the scene into a target, then the style's fragment shader to the canvas. */
const Screen: React.FC<{ frag: string; uniforms?: Record<string, THREE.IUniform> }> = ({ frag, uniforms = {} }) => {
  const { gl, scene, camera, size } = useThree();
  const r = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, { samples: 4, type: THREE.HalfFloatType });
    const quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { tColor: { value: rt.texture }, res: { value: new THREE.Vector2(size.width, size.height) }, ...uniforms },
        vertexShader: VERT,
        fragmentShader: COMMON + frag,
      }),
    );
    return { rt, quad };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, frag]);
  useEffect(() => () => { r.rt.dispose(); r.quad.dispose(); }, [r]);
  useFrame(() => {
    gl.setRenderTarget(r.rt);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    r.quad.render(gl);
  }, 1);
  return null;
};

const Still: React.FC<{ s: Style }> = ({ s }) => {
  setToonLook(s.look);
  return (
    <ShotCanvas>
      <CameraRig position={[0.5, 1.62, -27.75]} target={[0, 1.45, -30]} fov={42} />
      <Sky top="#0A0F2C" horizon="#33407F" ground="#0A0F2C" sunDir={[0, -1, 0]} sunSize={0.001} />
      <DuskLights sunDir={[0.35, 1, 0.5]} sunColor="#FFFFFF" sunIntensity={2.3} sky="#B4C4FF" groundColor="#3C7A3C" fill={1.15} focus={[0, 0, -30]} radius={10} />
      <Stadium frame={410} excite={1} />
      <Referee frame={110} whistle={1} arm={1} blow={1} />
      {s.frag ? <Screen frag={s.frag} uniforms={s.uniforms?.()} /> : null}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- comic (the sample reel's look, in code)
// Comic shading + brush-weight ink, first-person hands, rain, floodlight bokeh, background-only blur.
const COMIC_LOOK: Partial<ToonLook> = { shading: "comic", outline: 1, ink: "#0E0B10" };
const COMIC_POST: PostOptions = {
  ssaa: 1,
  ao: false,
  dof: { aperture: 14, maxBlur: 9, foreground: false },
  bloom: false,
  grade: { vignette: 0.5, saturation: 1.12, contrast: 0.1 },
};
const CAPTAIN: HumanoidSpec = {
  skin: "#B7835F",
  hair: "#1E1612",
  hairStyle: "short",
  shirt: "#D62828",
  pants: "#FFFFFF",
  socks: "#D62828",
  shoes: "#1B1B22",
  shortSleeves: true,
  beard: "#2A1C14",
  armband: "#FFD23F",
  trim: "#FFFFFF",
  build: 1.12,
  proportions: "hero",
};
const MATE: HumanoidSpec = { ...CAPTAIN, beard: undefined, armband: undefined, skin: "#8E5E3F", build: 1.05 };

const NightLights: React.FC<{ focus: Vec3 }> = ({ focus }) => (
  <>
    <Sky top="#070A1E" horizon="#26306A" ground="#070A1E" sunDir={[0, -1, 0]} sunSize={0.001} />
    <DuskLights sunDir={[0.45, 1, 0.75]} sunColor="#FFF6E8" sunIntensity={2.4} sky="#9FB2FF" groundColor="#2F6B3A" fill={1.1} focus={focus} radius={9} />
  </>
);

/** The captain's spread arms end in open hands, palms out. */
const SHOUT_HANDS = { L: { pose: HAND_POSES.open, twist: -70, bend: -35 }, R: { pose: HAND_POSES.open, twist: 70, bend: -35 } };
const SHOUT_POSE = layerPose(idlePose(110, 44), {
  armL: { root: [-38, -10, 50], mid: 78 },
  armR: { root: [-38, 10, -50], mid: 78 },
  spine: [8, 0, 0],
  head: [6, 0, 0],
});

/** Hands check: the referee signalling, and the captain shouting, framed on the hands. */
const HandsStill: React.FC<{ who: "ref" | "cap" }> = ({ who }) => {
  setToonLook(COMIC_LOOK);
  return (
    <ShotCanvas post={{ ...COMIC_POST, dof: { aperture: 10, maxBlur: 8, foreground: false } }}>
      {who === "ref" ? <CameraRig position={[0.75, 1.75, -27.9]} target={[0.05, 1.8, -30]} fov={40} /> : <CameraRig position={[0, 1.4, -26.2]} target={[0, 1.3, -30]} fov={46} />}
      <NightLights focus={[0, 0, -30]} />
      <Stadium frame={410} excite={1} rows={24} />
      {who === "ref" ? (
        <Referee frame={110} whistle={1} arm={1} blow={1} spec={{ ...REFEREE, proportions: "hero", trim: "#FFD23F" }} />
      ) : (
        <Humanoid spec={CAPTAIN} position={[0, 0, -30]} pose={SHOUT_POSE} expr={{ mouth: 1, brow: 28 }} hands={SHOUT_HANDS} />
      )}
    </ShotCanvas>
  );
};

/** POV: your hands up, palms out, the red captain in your face; rain and floodlights. */
const ComicPov: React.FC = () => {
  setToonLook(COMIC_LOOK);
  const eye: Vec3 = [0, 1.7, -25.2];
  const look: Vec3 = [0, 1.5, -27.6];
  return (
    <ShotCanvas post={COMIC_POST}>
      <CameraRig position={eye} target={look} fov={60} />
      <NightLights focus={[0, 0, -27]} />
      <Stadium frame={410} excite={1} rows={24} />
      <Humanoid spec={CAPTAIN} position={[0.05, 0, -27.05]} pose={SHOUT_POSE} expr={{ mouth: 1, brow: 28 }} hands={SHOUT_HANDS} />
      <Humanoid spec={MATE} position={[-1.25, 0, -29.6]} yaw={12} pose={layerPose(idlePose(90, 40), { armR: { root: [-70, 0, -20], mid: 20 } })} expr={{ mouth: 0.7, brow: 24 }} />
      <Humanoid spec={{ ...MATE, skin: "#C99A78" }} position={[1.35, 0, -30.2]} yaw={-15} pose={idlePose(70, 42)} expr={{ mouth: 0.5, brow: 20 }} />
      <Rain frame={410} center={[0, 3.2, -30.5]} size={[10, 7, 8]} count={1300} opacity={0.2} />
      <CameraAttached position={eye} target={look}>
        <Hand side="left" pose={HAND_POSES.open} skin="#C98E68" sleeve="#16161D" sleeveStripe="#FFD23F" watch="#16161D" position={[-0.13, -0.25, -0.56]} rotation={[-12, 12, 14]} />
        <Hand side="right" pose={HAND_POSES.open} skin="#C98E68" sleeve="#16161D" sleeveStripe="#FFD23F" position={[0.135, -0.26, -0.56]} rotation={[-12, -12, -14]} />
      </CameraAttached>
    </ShotCanvas>
  );
};

/** The referee himself in the comic look: the same close-up as the other style stills. */
const ComicRef: React.FC = () => {
  setToonLook(COMIC_LOOK);
  return (
    <ShotCanvas post={COMIC_POST}>
      <CameraRig position={[0.5, 1.62, -27.75]} target={[0, 1.45, -30]} fov={42} />
      <NightLights focus={[0, 0, -30]} />
      <Stadium frame={410} excite={1} rows={24} />
      <Referee frame={110} whistle={1} arm={1} blow={1} spec={{ ...REFEREE, proportions: "hero", trim: "#FFD23F" }} />
      <Rain frame={410} center={[0, 3.2, -32]} size={[9, 7, 6]} count={1100} opacity={0.2} />
    </ShotCanvas>
  );
};

/** Face check: head-and-shoulders, front and three-quarter. */
const FaceStill: React.FC<{ who: "ref" | "cap"; angle: number }> = ({ who, angle }) => {
  setToonLook(COMIC_LOOK);
  const a = (angle * Math.PI) / 180;
  const head: Vec3 = [0, 1.6, -30];
  const eye: Vec3 = [Math.sin(a) * 1.25, 1.64, -30 + Math.cos(a) * 1.25];
  const spec = who === "ref" ? { ...REFEREE, proportions: "hero" as const, trim: "#FFD23F" } : CAPTAIN;
  return (
    <ShotCanvas post={{ ...COMIC_POST, dof: { aperture: 10, maxBlur: 8, foreground: false } }}>
      <CameraRig position={eye} target={head} fov={30} />
      <NightLights focus={[0, 0, -30]} />
      <Stadium frame={410} excite={1} rows={24} />
      <Humanoid spec={spec} position={[0, 0, -30]} pose={idlePose(110, 44)} expr={who === "ref" ? { mouth: 0, brow: 18 } : { mouth: 1, brow: 28 }} />
    </ShotCanvas>
  );
};

/** Body check: full figure, front and three-quarter. */
const BodyStill: React.FC<{ who: "ref" | "cap"; angle: number }> = ({ who, angle }) => {
  setToonLook(COMIC_LOOK);
  const a = (angle * Math.PI) / 180;
  const eye: Vec3 = [Math.sin(a) * 4.2, 1.15, -30 + Math.cos(a) * 4.2];
  const spec = who === "ref" ? { ...REFEREE, proportions: "hero" as const, trim: "#FFD23F" } : CAPTAIN;
  return (
    <ShotCanvas post={{ ...COMIC_POST, dof: { aperture: 10, maxBlur: 8, foreground: false } }}>
      <CameraRig position={eye} target={[0, 1.0, -30]} fov={30} />
      <NightLights focus={[0, 0, -30]} />
      <Stadium frame={410} excite={1} rows={24} />
      <Humanoid spec={spec} position={[0, 0, -30]} pose={idlePose(110, 44)} expr={{ mouth: 0, brow: 18 }} />
    </ShotCanvas>
  );
};

export const LOOK_IDS = STYLES.map((s) => [s.id, s.name] as const);

registerRoot(() => (
  <>
    {STYLES.map((s) => (
      <Composition key={s.id} id={`look-${s.id}`} component={() => <Still s={s} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    ))}
    <Composition id="look-comic-pov" component={ComicPov} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-body-ref" component={() => <BodyStill who="ref" angle={0} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-body-ref34" component={() => <BodyStill who="ref" angle={40} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-body-cap" component={() => <BodyStill who="cap" angle={0} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-body-cap34" component={() => <BodyStill who="cap" angle={-40} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-hands-ref" component={() => <HandsStill who="ref" />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-hands-cap" component={() => <HandsStill who="cap" />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-face-ref" component={() => <FaceStill who="ref" angle={0} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-face-ref34" component={() => <FaceStill who="ref" angle={35} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-face-cap" component={() => <FaceStill who="cap" angle={0} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-face-cap34" component={() => <FaceStill who="cap" angle={-35} />} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
    <Composition id="look-comic-ref" component={ComicRef} durationInFrames={1} fps={30} width={WIDTH} height={HEIGHT} />
  </>
));
