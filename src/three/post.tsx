/*
 * Post-processing for three.js shots: ambient occlusion, depth of field, bloom and a light grade,
 * rendered at a supersampled size and scaled down to the 1080x1920 canvas.
 *
 * The depth-of-field passes (signed circle of confusion, spiral gather that keeps a sharp foreground
 * from being smeared by the background) are adapted from Lemo-Opuscar core/three/post.js,
 * https://github.com/lemomo-ai/lemo-opuscar, Copyright (c) 2026 SecondFirst Pty Ltd, trading as
 * LemoLab, under the MIT License; its notice is in src/three/LICENSE-lemo-opuscar.txt.
 * Changed: React/R3F wrapper, AO from the scene's own depth (so see-through nets don't occlude),
 * aperture in pixel-metres at output size, auto focus on the camera's look-at target, our grade.
 *
 * The impact pass (a refracting shockwave ring, radial colour fringe, flash, and the one-to-three-frame
 * graphic "impact frame") is adapted from ImpactPostPass.ts in threejs-game-skills' VFX kit,
 * https://github.com/majidmanzarpour/threejs-game-skills, Copyright (c) 2026 Majid Manzarpour, under the
 * MIT License; its notice is in src/three/LICENSE-threejs-game-skills.txt.
 * Changed: only the optics a comic reel uses (no heat haze, lens bubble or black hole), two ink-and-paper
 * impact frames in place of the five game ones, runs before the output pass in linear colour, driven per
 * frame from props (impactAt) and aimed at a world position.
 */
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { WIDTH, HEIGHT } from "../schema/constants";
import { beats, clamp01, ease, progress, type Vec3 } from "./motion";

/**
 * What a hit does to the lens this frame; every number is 0 when nothing is happening. Build it with
 * impactAt() rather than by hand, so the timing follows the five beats.
 */
export type ImpactOptions = {
  /** Where it happens in the world; projected through the camera each frame. Default: the middle of the frame. */
  at?: Vec3;
  /** Or a fixed point on the picture: [x, y] from 0 to 1, y up. Wins over `at`. */
  uv?: [number, number];
  /** The shockwave ring's progress from the point outward, 0..1, and how hard it bends the picture (about 1). */
  shock?: number;
  shockStrength?: number;
  /** Radial colour fringe, as a fraction of the frame: 0.004 is plenty. */
  chroma?: number;
  /** A soft flash of light around the point, 0..1. */
  flash?: number;
  /** The graphic impact frame, 0..1 (1 = the picture is replaced by ink and paper for that frame). Keep it to 1-3 frames. */
  frame?: number;
  /** "ink": dark ink with the bright shapes cut out in paper, speed lines from the point. "slash": split along a diagonal, one side inverted. */
  mode?: "ink" | "slash";
  /** Slash direction in degrees. */
  angle?: number;
  /** Where ink ends and paper begins, as brightness 0..1 (default 0.55). Raise it for a brighter shot so the subject stays ink. */
  cut?: number;
  ink?: string;
  paper?: string;
  /** The colour of the speed lines and the flash. */
  accent?: string;
};

export type PostOptions = {
  /** Internal render scale; 2 renders at 2160x3840 and averages down (replaces MSAA). Default 2. */
  ssaa?: 1 | 2;
  /** Ambient occlusion: soft contact shadow where things meet. false to turn off. */
  ao?: false | { amount?: number; radius?: number; scale?: number; thickness?: number };
  /**
   * Depth of field. focus: metres from the camera (default: the camera's look-at target).
   * aperture: blur in output pixels = aperture * |1/focus - 1/distance|, so a subject at 2.5 m with
   * aperture 24 puts the far stands about 9 px out of focus while a 30 m wide shot stays sharp.
   */
  dof?: false | { focus?: number; aperture?: number; maxBlur?: number; /** false keeps everything nearer than focus sharp (POV hands). */ foreground?: boolean };
  /** Glow on bright pixels (floodlights, lamps). threshold is linear luminance 0..1. */
  bloom?: false | { strength?: number; radius?: number; threshold?: number };
  /** Grade after bloom: vignette 0..1 darkening at the corners, saturation (1 = unchanged), contrast (0 = unchanged). */
  grade?: { vignette?: number; saturation?: number; contrast?: number };
  /** What a hit does to the lens this frame (shockwave, fringe, flash, impact frame); see impactAt. */
  impact?: ImpactOptions;
};

const DEFAULTS = {
  ao: { amount: 0.7, radius: 0.35, scale: 1.6, thickness: 1 },
  dof: { aperture: 24, maxBlur: 14 },
  bloom: { strength: 0.35, radius: 0.45, threshold: 0.92 },
  grade: { vignette: 0.28, saturation: 1.04, contrast: 0.06 },
};

const quadVertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** Colour times AO, with the signed circle of confusion (pixels) in alpha: negative = in front of focus. */
const cocShader = {
  uniforms: {
    tColor: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    tAO: { value: null as THREE.Texture | null },
    aoAmt: { value: 0 },
    focus: { value: 3 },
    aper: { value: 0 },
    maxCoc: { value: 0 },
    near: { value: 0.1 },
    far: { value: 600 },
    nearSharp: { value: 0 },
  },
  vertexShader: quadVertex,
  fragmentShader: /* glsl */ `
    #include <packing>
    varying vec2 vUv; uniform sampler2D tColor, tDepth, tAO; uniform float aoAmt, focus, aper, maxCoc, near, far, nearSharp;
    void main(){
      float d = texture2D(tDepth, vUv).x;
      float z = -perspectiveDepthToViewZ(d, near, far);
      float c = clamp(aper * (1.0 / focus - 1.0 / z), -maxCoc, maxCoc);
      if (nearSharp > .5) c = max(c, 0.);
      vec3 col = texture2D(tColor, vUv).rgb;
      if (aoAmt > 0.) col *= mix(1., pow(texture2D(tAO, vUv).r, 1.6), aoAmt);
      gl_FragColor = vec4(col, c);
    }`,
};

/** Spiral gather; samples behind the centre spread no wider than the centre's own blur. */
const gatherShader = {
  uniforms: { tIn: { value: null as THREE.Texture | null }, res: { value: new THREE.Vector2(WIDTH, HEIGHT) }, maxCoc: { value: 0 } },
  vertexShader: quadVertex,
  fragmentShader: /* glsl */ `
    varying vec2 vUv; uniform sampler2D tIn; uniform vec2 res; uniform float maxCoc;
    void main(){
      vec4 c0 = texture2D(tIn, vUv); float a0 = abs(c0.a);
      if (maxCoc < .5) { gl_FragColor = vec4(c0.rgb, 1.); return; }
      vec3 acc = c0.rgb / (a0 * a0 + 1.); float wsum = 1. / (a0 * a0 + 1.);
      const int N = 96;
      for (int i = 0; i < N; i++) {
        float r = maxCoc * sqrt((float(i) + .5) / float(N));
        float th = float(i) * 2.39996;
        vec2 off = vec2(cos(th), sin(th)) * r / res;
        vec4 s = texture2D(tIn, vUv + off);
        float sa = abs(s.a);
        if (s.a > c0.a) sa = min(sa, max(a0, 0.));
        float w = smoothstep(r - 1.5, r + .5, sa) / (sa * sa + 1.);
        acc += s.rgb * w; wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.);
    }`,
};

const gradeShader = {
  uniforms: { tDiffuse: { value: null as THREE.Texture | null }, vignette: { value: 0 }, sat: { value: 1 }, contrast: { value: 0 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform float vignette, sat, contrast;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = vUv - .5; d.y *= 1.35;           // portrait frame: shape the falloff to the long side
      c.rgb *= 1. - vignette * smoothstep(.3, .85, length(d));
      float l = dot(c.rgb, vec3(.2126, .7152, .0722)); c.rgb = mix(vec3(l), c.rgb, sat);
      c.rgb = c.rgb * (1. + contrast) / (1. + contrast * c.rgb / (c.rgb + .6));
      gl_FragColor = c;
    }`,
};

const impactShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    aspect: { value: WIDTH / HEIGHT },
    target: { value: new THREE.Vector2(0.5, 0.5) },
    shock: { value: 0 },
    shockK: { value: 0 },
    chroma: { value: 0 },
    flash: { value: 0 },
    mixF: { value: 0 },
    mode: { value: 0 },
    angle: { value: -0.45 },
    seed: { value: 0 },
    cut: { value: 0.55 },
    ink: { value: new THREE.Color("#0E0B10") },
    paper: { value: new THREE.Color("#FFF6DC") },
    accent: { value: new THREE.Color("#FFD23F") },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv; uniform sampler2D tDiffuse; uniform vec2 target;
    uniform float aspect, shock, shockK, chroma, flash, mixF, mode, angle, seed, cut; uniform vec3 ink, paper, accent;
    float hash11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
    // value noise around the circle: the widths of the speed lines
    float ring(float ang, float freq, float s){
      float x = (ang / 6.2831853 + .5) * freq; float i = floor(x); float f = fract(x); float u = f * f * (3. - 2. * f);
      return mix(hash11(mod(i, freq) + s * 37.), hash11(mod(i + 1., freq) + s * 37.), u);
    }
    void main(){
      vec2 uv = vUv;
      vec2 to = uv - target;
      vec2 ta = vec2(to.x * aspect, to.y);          // in frame heights, so the ring is round
      float r = length(ta);
      vec2 dir = length(to) > 1e-4 ? to / length(to) : vec2(0.);
      // 1. the shockwave: a band at radius shock * reach that bends what is behind it
      float fringe = chroma;
      if (shockK > .001 && shock > .001 && shock < .999) {
        float d = r - shock * 1.15;
        float band = exp(-(d / .065) * (d / .065));
        float fade = (1. - shock) * shockK;
        uv += dir * sin(d * 42.) * band * .024 * fade;
        fringe += band * fade * .014;
      }
      // 2. the picture, with the colours pulled apart along the radius
      vec3 col;
      if (fringe > .0005) {
        vec2 o = dir * fringe;
        col = vec3(texture2D(tDiffuse, clamp(uv + o, .001, .999)).r, texture2D(tDiffuse, clamp(uv, .001, .999)).g, texture2D(tDiffuse, clamp(uv - o, .001, .999)).b);
      } else col = texture2D(tDiffuse, clamp(uv, .001, .999)).rgb;
      // how light the picture is here as the eye sees it (the buffer is linear), before the flash is added
      float lum = sqrt(max(0., dot(col, vec3(.2126, .7152, .0722))));
      // 3. a flash around the point
      if (flash > .001) col += mix(accent, vec3(1.), .6) * exp(-r * r * 2.2) * flash * .85;
      // 4. the impact frame: the shot redrawn in ink and paper for a frame or two
      if (mixF > .001) {
        float ang = atan(ta.y, ta.x);
        float l = clamp(ring(ang, 160., 2. + seed) * .5 + ring(ang, 320., 8. + seed) * .65, 0., 1.);
        // sparse, and clear of the middle so whoever is at the hit stays readable
        float lines = pow(max(.0001, l), 4.5) * smoothstep(.24, .6, r);
        // two tones: lighter than the cut is paper, the rest is ink; lines are ink on paper and accent on ink
        float light = smoothstep(cut - .02, cut + .02, lum);
        vec3 hit;
        if (mode < .5) {
          hit = mix(mix(ink, paper, light), mix(accent, ink, light), lines);
        } else {
          float ca = cos(angle), sa = sin(angle);
          float y = ta.x * sa + ta.y * ca;                       // signed distance from the cut
          float side = step(0., y) > .5 ? 1. - light : light;   // one side of the cut is the negative
          hit = mix(mix(ink, paper, side), mix(accent, ink, side), lines) + vec3(1.) * exp(-abs(y) * 55.) * 1.8;
        }
        col = mix(col, hit, clamp(mixF, 0., 1.));
      }
      gl_FragColor = vec4(col, 1.);
    }`,
};

/**
 * The lens side of a hit at frame `at`, timed on the five beats (motion.ts): the impact frame for `punch`
 * frames, a flash that is gone in three, a shockwave that runs out over `payload` frames and a colour
 * fringe that decays with it. `at` in the options is where it happens in the world.
 *
 *   <ShotCanvas post={{ ...POST, impact: impactAt(f, HIT, { at: whereItHits }) }}>
 *
 * `strength` scales all of it (0.6 for a small hit, 1 for the one the shot is about); `frame: false` leaves the picture
 * un-inked, for a hit that should stay realistic.
 */
export function impactAt(
  frame: number,
  at: number,
  o: Omit<ImpactOptions, "shock" | "shockStrength" | "chroma" | "flash" | "frame"> & { strength?: number; punch?: number; payload?: number; frame?: boolean } = {},
): ImpactOptions {
  const { strength = 1, punch = 2, payload = 14, frame: inked = true, ...rest } = o;
  const b = beats(frame, at, { punch, payload });
  if (frame < at || frame >= at + payload) return rest;
  return {
    ...rest,
    frame: inked && b.impact ? 1 : 0,
    flash: strength * (1 - progress(frame, at, at + 3, ease.out)),
    shock: clamp01(b.payload),
    shockStrength: strength,
    chroma: 0.004 * strength * (1 - b.payload),
  };
}

/** Renders the scene once into a depth-textured target, then AO and depth of field from that depth. */
class ScenePass extends Pass {
  rt: THREE.WebGLRenderTarget;
  rtC: THREE.WebGLRenderTarget;
  coc = new FullScreenQuad(new THREE.ShaderMaterial(cocShader));
  gat = new FullScreenQuad(new THREE.ShaderMaterial(gatherShader));
  ao?: GTAOPass;
  aoAmt = 0;
  focus = 3;
  aperture = 0;
  maxBlur = 0;
  nearSharp = false;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  s: number;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, w: number, h: number, s: number, ao: PostOptions["ao"]) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.s = s;
    this.needsSwap = true;
    this.rt = new THREE.WebGLRenderTarget(w, h, {
      samples: s > 1 ? 0 : 4,
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType),
    });
    this.rtC = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    (this.gat.material as THREE.ShaderMaterial).uniforms.res.value.set(w, h);
    if (ao) {
      const o = { ...DEFAULTS.ao, ...ao };
      // AO from the beauty render's depth: transparent nets (no depth write) don't occlude, outlines do as seen.
      this.ao = new GTAOPass(scene, camera, w, h, { depthTexture: this.rt.depthTexture! });
      this.ao.output = GTAOPass.OUTPUT.Off;
      this.ao.updateGtaoMaterial({ radius: o.radius, distanceExponent: 1.2, thickness: o.thickness, scale: o.scale, distanceFallOff: 0.6, samples: 16 });
      this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6 * s, rings: 2, samples: 16 });
      this.aoAmt = o.amount;
    }
  }

  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget) {
    renderer.setRenderTarget(this.rt);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    if (this.ao && this.aoAmt > 0) this.ao.render(renderer, null as never, null as never, 0, false);
    const u = (this.coc.material as THREE.ShaderMaterial).uniforms;
    u.tColor.value = this.rt.texture;
    u.tDepth.value = this.rt.depthTexture;
    u.focus.value = this.focus;
    u.aper.value = this.aperture * this.s;
    u.maxCoc.value = this.maxBlur * this.s;
    u.near.value = this.camera.near;
    u.far.value = this.camera.far;
    u.nearSharp.value = this.nearSharp ? 1 : 0;
    u.tAO.value = this.ao ? this.ao.gtaoMap : null;
    u.aoAmt.value = this.ao ? this.aoAmt : 0;
    renderer.setRenderTarget(this.rtC);
    this.coc.render(renderer);
    const g = (this.gat.material as THREE.ShaderMaterial).uniforms;
    g.tIn.value = this.rtC.texture;
    g.maxCoc.value = this.maxBlur * this.s;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.gat.render(renderer);
  }

  dispose() {
    this.rt.dispose();
    this.rtC.dispose();
    this.coc.dispose();
    this.gat.dispose();
    this.ao?.dispose();
  }
}

/** Distance from the camera to the point CameraRig is looking at (falls back to 3 m). */
function lookDistance(camera: THREE.Camera): number {
  const t = camera.userData.target as [number, number, number] | undefined;
  return t ? Math.max(0.2, camera.position.distanceTo(new THREE.Vector3(...t))) : 3;
}

/**
 * Put inside a ShotCanvas (or pass `post` to ShotCanvas) to render the shot through the post chain.
 * Takes over rendering with a priority-1 frame callback, so Remotion's per-frame advance() renders it.
 */
export const Post: React.FC<PostOptions> = ({ ssaa = 2, ao = {}, dof = {}, bloom = {}, grade = {}, impact }) => {
  const { gl, scene, camera, size } = useThree();
  const key = JSON.stringify({ ssaa, ao: !!ao, ...(ao ? ao : {}) });
  const chain = useMemo(() => {
    const W = size.width * ssaa;
    const H = size.height * ssaa;
    const composer = new EffectComposer(gl, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }));
    composer.setPixelRatio(1);
    composer.setSize(W, H);
    const pass = new ScenePass(scene, camera as THREE.PerspectiveCamera, W, H, ssaa, ao);
    const b = new UnrealBloomPass(new THREE.Vector2(W, H), 0, 0, 1);
    const g = new ShaderPass(gradeShader);
    const hit = new ShaderPass(impactShader);
    composer.addPass(pass);
    composer.addPass(b);
    composer.addPass(g);
    composer.addPass(hit);
    composer.addPass(new OutputPass());
    return { composer, pass, bloom: b, grade: g, hit };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, size.width, size.height, key]);
  useEffect(() => () => { chain.pass.dispose(); chain.composer.dispose(); }, [chain]);

  useFrame(() => {
    const d = dof ? { ...DEFAULTS.dof, ...dof } : null;
    chain.pass.focus = d?.focus ?? lookDistance(camera);
    chain.pass.aperture = d ? d.aperture : 0;
    chain.pass.maxBlur = d ? d.maxBlur : 0;
    chain.pass.nearSharp = d ? d.foreground === false : false;
    const bl = bloom ? { ...DEFAULTS.bloom, ...bloom } : null;
    chain.bloom.enabled = !!bl;
    if (bl) {
      chain.bloom.strength = bl.strength;
      chain.bloom.radius = bl.radius;
      chain.bloom.threshold = bl.threshold;
    }
    const gr = { ...DEFAULTS.grade, ...grade };
    chain.grade.uniforms.vignette.value = gr.vignette;
    chain.grade.uniforms.sat.value = gr.saturation;
    chain.grade.uniforms.contrast.value = gr.contrast;
    const im = impact ?? {};
    const h = chain.hit.uniforms;
    h.shock.value = im.shock ?? 0;
    h.shockK.value = im.shockStrength ?? 0;
    h.chroma.value = im.chroma ?? 0;
    h.flash.value = im.flash ?? 0;
    h.mixF.value = im.frame ?? 0;
    // the pass costs a full-screen draw: skip it on the frames where nothing is happening
    chain.hit.enabled = h.shockK.value > 0.001 || h.chroma.value > 0.0005 || h.flash.value > 0.001 || h.mixF.value > 0.001;
    if (chain.hit.enabled) {
      h.mode.value = im.mode === "slash" ? 1 : 0;
      h.angle.value = ((im.angle ?? -26) * Math.PI) / 180;
      h.cut.value = im.cut ?? 0.55;
      h.aspect.value = size.width / size.height;
      h.ink.value.set(im.ink ?? "#0E0B10");
      h.paper.value.set(im.paper ?? "#FFF6DC");
      h.accent.value.set(im.accent ?? "#FFD23F");
      if (im.uv) h.target.value.set(im.uv[0], im.uv[1]);
      else if (im.at) {
        const p = new THREE.Vector3(...im.at).project(camera);
        h.target.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
      } else h.target.value.set(0.5, 0.5);
    }
    // the canvas is WIDTH x HEIGHT; the last pass draws the supersampled image into it
    gl.setViewport(0, 0, size.width, size.height);
    chain.composer.render();
  }, 1);
  return null;
};
