import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { HEIGHT, WIDTH } from "../schema/constants";
import type { Vec3 } from "./motion";
import { Post, type PostOptions } from "./post";
import { MOODS, setComicMood, type ComicMood } from "./toon";
import { Matte, matteMode } from "./matte";

/**
 * The frame of a three.js shot: a 1080x1920 canvas with tone mapping off (`flat`), so a toon colour
 * renders as the hex that was picked, the same rule as reelkit's Standard view transform.
 * `post` runs the shot through src/three/post (AO, depth of field, bloom, grade, 2x supersampling);
 * leave it out for the plain render. Rendered with the input prop `matte: true` (the subject-size gate of
 * `reel three --review`) the canvas shows only the shot's <Subject> meshes, white on black.
 */
export const ShotCanvas: React.FC<{ children: React.ReactNode; shadows?: boolean; fog?: { color: string; near: number; far: number }; post?: PostOptions }> = ({
  children,
  shadows = true,
  fog,
  post,
}) => {
  setComicMood(); // back to daylight; a <Mood> inside the shot sets its own
  return (
    <ThreeCanvas
      width={WIDTH}
      height={HEIGHT}
      flat
      shadows={shadows ? "percentage" : false}
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      dpr={1}
      camera={{ fov: 38, near: 0.1, far: 600, position: [0, 1.6, 6] }}
    >
      {fog ? <fog attach="fog" args={[fog.color, fog.near, fog.far]} /> : null}
      {children}
      {matteMode() ? <Matte /> : post ? <Post {...post} /> : null}
    </ThreeCanvas>
  );
};

/**
 * The mood of a comic-look shot, put inside its ShotCanvas: how the light colours the two tones
 * (a preset from MOODS, optionally with changes), and `haze`, a fade toward a colour with distance
 * from the camera that pushes the background back and lets the subject stand out. Without a Mood a
 * shot renders in "day".
 *
 *   <Mood mood="night" haze={{ color: "#0B1030", near: 14, far: 120 }} />
 */
export const Mood: React.FC<{ mood?: keyof typeof MOODS | (Partial<ComicMood> & { base?: keyof typeof MOODS }); haze?: { color: string; near: number; far: number } }> = ({ mood = "day", haze }) => {
  setComicMood(typeof mood === "string" ? MOODS[mood] : { ...MOODS[mood.base ?? "day"], ...mood });
  return haze ? <fog attach="fog" args={[haze.color, haze.near, haze.far]} /> : null;
};

/** Camera placed per frame from position + look-at target. fov is vertical, in degrees. */
export const CameraRig: React.FC<{ position: Vec3; target: Vec3; fov?: number; roll?: number }> = ({ position, target, fov = 38, roll = 0 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    camera.userData.target = target; // Post focuses here by default
    if (roll) camera.rotateZ((roll * Math.PI) / 180);
    camera.fov = fov;
    camera.aspect = WIDTH / HEIGHT;
    camera.updateProjectionMatrix();
  });
  return null;
};

/**
 * Gradient sky dome with a soft sun glow: `top` overhead, `horizon` at eye level, `ground` below.
 * Ignores fog and lights; sits behind everything.
 */
export const Sky: React.FC<{ top: string; horizon: string; ground?: string; sunDir?: Vec3; sunColor?: string; sunSize?: number }> = ({
  top,
  horizon,
  ground = horizon,
  sunDir = [0, 0.08, -1],
  sunColor = "#FFE6B0",
  sunSize = 0.035,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          top: { value: new THREE.Color() },
          horizon: { value: new THREE.Color() },
          ground: { value: new THREE.Color() },
          sun: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3() },
          sunSize: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww; // on the far plane
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sun;
          uniform vec3 sunDir; uniform float sunSize;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 col = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(horizon, ground, smoothstep(0.0, -0.2, h));
            float a = dot(d, normalize(sunDir));
            col = mix(col, sun, smoothstep(1.0 - sunSize * 6.0, 1.0, a) * 0.55);  // glow
            col = mix(col, sun, smoothstep(1.0 - sunSize * 0.35, 1.0 - sunSize * 0.3, a)); // disc, hard edge
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  mat.uniforms.top.value.set(top);
  mat.uniforms.horizon.value.set(horizon);
  mat.uniforms.ground.value.set(ground);
  mat.uniforms.sun.value.set(sunColor);
  mat.uniforms.sunDir.value.set(...sunDir);
  mat.uniforms.sunSize.value = sunSize;
  return (
    <mesh material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 32, 16]} />
    </mesh>
  );
};

/**
 * Dusk toon lighting: warm low sun (shadow-casting key) plus a flat fill. The fill is an ambient light
 * mixed from `sky` and `groundColor`: MeshToonMaterial bands only direct light, so a hemisphere fill
 * would paint a smooth gradient over every shadow side and break the cel look. `focus` is where the
 * shadow camera is centred, `radius` how much ground around it gets crisp shadows.
 */
export const DuskLights: React.FC<{
  sunDir?: Vec3;
  sunColor?: string;
  sunIntensity?: number;
  sky?: string;
  groundColor?: string;
  fill?: number;
  focus?: Vec3;
  radius?: number;
  /** Shadow map size in pixels: 4096 for clean edges on a hero prop. */
  shadowMap?: number;
}> = ({ sunDir = [-0.6, 0.55, 0.6], sunColor = "#FFD9B0", sunIntensity = 2.4, sky = "#B9B2F0", groundColor = "#7A9A4A", fill = 1.25, focus = [0, 0, 0], radius = 12, shadowMap = 2048 }) => {
  const light = useMemo(() => new THREE.DirectionalLight(), []);
  const fillColor = useMemo(() => new THREE.Color(sky).lerp(new THREE.Color(groundColor), 0.35), [sky, groundColor]);
  const n = new THREE.Vector3(...sunDir).normalize();
  light.position.set(focus[0] + n.x * 40, focus[1] + n.y * 40, focus[2] + n.z * 40);
  light.target.position.set(...focus);
  light.target.updateMatrixWorld();
  light.color.set(sunColor);
  light.intensity = sunIntensity;
  light.castShadow = true;
  light.shadow.mapSize.set(shadowMap, shadowMap);
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.045;
  const cam = light.shadow.camera;
  cam.left = -radius;
  cam.right = radius;
  cam.top = radius;
  cam.bottom = -radius;
  cam.near = 1;
  cam.far = 100;
  cam.updateProjectionMatrix();
  return (
    <>
      <ambientLight color={fillColor} intensity={fill} />
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
