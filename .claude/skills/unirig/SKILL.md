---
name: unirig
description: Automatically give any 3D mesh a skeleton and skin weights with UniRig (VAST-AI-Research), run on Replicate. Use for non-humanoid or unusual characters (animals, creatures, mascots, jointed props) or when a Hunyuan3D-generated character needs a rig quickly. For standard humanoids prefer Rigify via blender-character-rigging.
---

# UniRig: automatic rigging

UniRig predicts a skeleton autoregressively, then skin weights. It needs a ≥8 GB GPU,
so it runs on Replicate (`aaronjmars/unirig-ai`, roughly $0.07 per run).

## Decide first

| Mesh | Use |
|---|---|
| Biped human, needs IK/FK controls for keyframing | **Rigify** (`blender-character-rigging`), local and free |
| Quadruped, creature, mascot, tentacles, anything odd | **UniRig** |
| Humanoid that only plays mocap/Mixamo clips | Either. UniRig is faster to set up |

## Prepare the mesh

- One object, applied transforms, origin at the feet, +Z up, real-world scale.
- Decimate dense generated meshes to ≤ 50k tris first (faster, cleaner weights).
- Neutral pose: limbs apart (A/T-pose for bipeds, legs straight for quadrupeds).
- Export `.glb` from Blender via the MCP (`execute_blender_code` → `bpy.ops.export_scene.gltf`).

## Run

```
python .claude/skills/unirig/scripts/unirig.py reels/<slug>/assets/<name>.glb reels/<slug>/assets/<name>_rigged.glb
```

## Verify before animating (UniRig's README warns that a bad skeleton means bad skinning)

1. Import the result and `look` in `xray` mode. Check bones follow the limbs and the hierarchy has a single root.
2. Pose-test: rotate each major bone ~45° and `look` from `angles`. Watch for candy-wrapper twists,
   vertices left behind, or mesh parts following the wrong bone.
3. Run `blender-asset-qa` (weights checks). Fix small issues with weight smoothing/normalising.
4. If the skeleton itself is wrong, re-run (outputs vary between runs) before hand-fixing.

Then animate with `blender-animation` (keyframe, or retarget mocap onto the UniRig skeleton).
Bone names are generic (`bone_0…`), so build the retarget map once per character and save it to
`reels/<slug>/assets/<name>_bonemap.json`.

Self-hosting alternative (rented Linux GPU ≥ 8 GB): clone the repo, then run
`generate_skeleton.sh` → `generate_skin.sh` → `merge.sh` as in its README.
