/*
 * The floodlit night-match look for shots on the Stadium set (src/three/stadium): sky, lights, rain and
 * the post chain that goes with them. Every stadium shot uses NightMatchLook + NIGHT_POST, so the look
 * is tuned here once and not per reel.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { rng, type Vec3 } from "./motion";
import { DuskLights, Mood, Sky } from "./Stage";
import type { PostOptions } from "./post";

/**
 * Rain: streaks falling through a box around `center` (w x h x d metres), frame-pure, slanted by `wind`.
 * Thin additive lines catch the floodlight; keep `count` in the low thousands. Streaks closer to the camera
 * than `clear` metres shrink away, so none crosses the lens as a giant bar.
 */
export const Rain: React.FC<{ frame: number; center: Vec3; size?: Vec3; count?: number; speed?: number; wind?: number; opacity?: number; clear?: number }> = ({
  frame,
  center,
  size = [14, 9, 14],
  count = 1800,
  speed = 0.55,
  wind = 0.12,
  opacity = 0.32,
  clear = 4,
}) => {
  const mesh = useMemo(() => {
    const g = new THREE.BoxGeometry(0.008, 0.34, 0.008);
    const m = new THREE.MeshBasicMaterial({ color: "#DCE6FF", transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 rainW = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed *= smoothstep(${(clear * 0.6).toFixed(3)}, ${clear.toFixed(3)}, distance(rainW.xyz, cameraPosition));`,
      );
    };
    m.customProgramCacheKey = () => `rain:${clear}`;
    const im = new THREE.InstancedMesh(g, m, count);
    im.frustumCulled = false;
    return im;
  }, [count, opacity, clear]);
  const seeds = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, () => [r(), r(), r(), r()]);
  }, [count]);
  const o = new THREE.Object3D();
  seeds.forEach(([a, b, c, d], i) => {
    const fall = (frame * speed * (0.85 + d * 0.3) + c * size[1]) % size[1];
    o.position.set(center[0] + (a - 0.5) * size[0] - fall * wind, center[1] + size[1] / 2 - fall, center[2] + (b - 0.5) * size[2]);
    o.rotation.set(0, 0, wind);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/**
 * Sky, lights, mood and rain around `focus` (where the action is; `radius` metres of crisp shadow around
 * it). The night mood gives cool light, deep blue shadows and a floodlight rim; `haze` fades the stands
 * into the dark with distance from the camera so the players stand out (pass `false` for an overhead
 * shot, where the pitch itself is the far thing).
 */
export const NightMatchLook: React.FC<{ focus: Vec3; radius?: number; rain?: boolean; frame?: number; haze?: false | { near?: number; far?: number } }> = ({ focus, radius = 14, rain = true, frame = 0, haze = {} }) => (
  <>
    <Sky top="#070A1E" horizon="#26306A" ground="#070A1E" sunDir={[0, -1, 0]} sunSize={0.001} />
    <DuskLights sunDir={[0.45, 1, 0.75]} sunColor="#FFF6E8" sunIntensity={2.4} sky="#9FB2FF" groundColor="#2F6B3A" fill={1.1} focus={focus} radius={radius} />
    <Mood mood="night" haze={haze ? { color: NIGHT_HAZE, near: haze.near ?? 16, far: haze.far ?? 150 } : undefined} />
    {rain ? <Rain frame={frame} center={[focus[0], 3.2, focus[2]]} size={[radius * 1.1, 7, radius * 1.1]} count={1600} opacity={0.2} /> : null}
  </>
);
const NIGHT_HAZE = "#0A0E2A";

/**
 * Post chain that goes with NightMatchLook: pass it to ShotCanvas as `post`. Bloom is set to catch only
 * what is brighter than white, which on this set is the floodlight lamps.
 */
export const NIGHT_POST: PostOptions = {
  ssaa: 1,
  ao: false,
  dof: { aperture: 14, maxBlur: 9, foreground: false },
  bloom: { strength: 0.7, radius: 0.7, threshold: 1.15 },
  grade: { vignette: 0.5, saturation: 1.12, contrast: 0.1 },
};
