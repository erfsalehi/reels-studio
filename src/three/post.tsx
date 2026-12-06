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
export const Post: React.FC<PostOptions> = ({ ssaa = 2, ao = {}, dof = {}, bloom = {}, grade = {} }) => {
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
    composer.addPass(pass);
    composer.addPass(b);
    composer.addPass(g);
    composer.addPass(new OutputPass());
    return { composer, pass, bloom: b, grade: g };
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
    // the canvas is WIDTH x HEIGHT; the last pass draws the supersampled image into it
    gl.setViewport(0, 0, size.width, size.height);
    chain.composer.render();
  }, 1);
  return null;
};
