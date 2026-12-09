import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { getInputProps } from "remotion";

/**
 * Subject matte for the size gate of `reel three --review`: wrap each key subject of the shot (the
 * characters or prop the beat is about) in <Subject>, and a render with the input prop `matte: true`
 * shows those meshes in a flat colour on black, hidden where the set is in front of them. The CLI
 * measures how tall each subject is and how much of them sits inside the safe zone, so "the subject
 * fills a third of the frame" is a number and not an opinion.
 *
 * Up to three subjects are measured separately (`k` 0, 1, 2: red, green and blue in the matte), so two
 * small figures far apart do not add up to one tall one. Subjects that share a `k` are measured as one.
 */

/** True when this render was asked for the matte (`--props '{"matte":true}'`). */
export const matteMode = (): boolean => (getInputProps() as { matte?: unknown }).matte === true;

/** Marks its children as a key subject of the shot. Has no effect on the normal render. */
export const Subject: React.FC<{ k?: 0 | 1 | 2; children: React.ReactNode }> = ({ k = 0, children }) => <group userData={{ subject: k + 1 }}>{children}</group>;

const CHANNEL = ["#000000", "#FF0000", "#00FF00", "#0000FF"];

type Swapped = { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[]; visible: boolean };

/** Renders the scene as the matte. ShotCanvas mounts it in place of the post chain in matte mode. */
export const Matte: React.FC = () => {
  const { gl, scene, camera } = useThree();
  const mats = useMemo(() => new Map<string, THREE.MeshBasicMaterial>(), []);
  /** `subject` 0 = set (black), 1-3 = a subject's channel. */
  const flat = (subject: number, side: THREE.Side) => {
    const key = `${subject}:${side}`;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color: CHANNEL[subject], side, fog: false, toneMapped: false });
      mats.set(key, m);
    }
    return m;
  };

  useFrame(() => {
    const swapped: Swapped[] = [];
    const hidden: THREE.Object3D[] = [];
    const visit = (o: THREE.Object3D, subject: number) => {
      if (!o.visible) return;
      if (typeof o.userData.subject === "number") subject = o.userData.subject;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        // Outline hulls and the sky are shader materials, nets and rain are see-through: none of them
        // is part of a subject's solid shape, and none should hide a subject behind it.
        if ((m as THREE.ShaderMaterial).isShaderMaterial || m.transparent || !m.depthWrite) {
          hidden.push(o);
          o.visible = false;
          return;
        }
        swapped.push({ mesh, material: mesh.material, visible: true });
        mesh.material = flat(subject, m.side);
      } else if ((o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) {
        hidden.push(o);
        o.visible = false;
        return;
      }
      for (const c of o.children) visit(c, subject);
    };
    const background = scene.background;
    const fog = scene.fog;
    scene.background = null;
    scene.fog = null;
    visit(scene, 0);
    gl.setRenderTarget(null);
    gl.setClearColor("#000000", 1);
    gl.clear();
    gl.render(scene, camera);
    for (const s of swapped) s.mesh.material = s.material;
    for (const o of hidden) o.visible = true;
    scene.background = background;
    scene.fog = fog;
  }, 1);
  return null;
};
