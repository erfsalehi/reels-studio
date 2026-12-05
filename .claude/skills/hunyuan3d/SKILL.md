---
name: hunyuan3d
description: Turn a photo, product shot or style-frame crop into a textured (PBR) 3D asset with Tencent Hunyuan3D 2.1, run in the cloud. Use when a reel needs a specific prop, product, character or creature that Poly Haven/Sketchfab don't have and that would be slow to model by hand.
---

# Hunyuan3D 2.1: image → textured 3D asset

The model needs an NVIDIA GPU with 10–29 GB of VRAM, so it never runs on the studio machines (4 GB
laptop, Apple Silicon Mac). The wrapper calls a Gradio deployment (by default the official Hugging Face Space).

## Prepare the input (most of the quality comes from this)

- One subject, centred, fully in frame, 3/4 view, even light, no hard cast shadows.
- Plain or transparent background. The model removes backgrounds, but clean inputs win.
- From a style frame: crop the subject to a square with ~10% margin and upscale it to ≥ 768 px.
- For characters you will rig: an **A-pose or T-pose**, arms clear of the body.

## Run

```
.venv/Scripts/python .claude/skills/hunyuan3d/scripts/hunyuan3d.py <image> reels/<slug>/assets/<name>.glb   # Windows
.venv/bin/python     .claude/skills/hunyuan3d/scripts/hunyuan3d.py <image> reels/<slug>/assets/<name>.glb   # macOS
```

Options: `--seed N` (reproducible), `--octree 384` (finer, slower), `--white-only` (skip texture),
`--no-rembg` (input is already cut out), `--space <url|owner/space>` (your own GPU deployment, also
settable as `HUNYUAN3D_SPACE` in `.env`).

If the free Space is out of quota or down:
1. Add `HF_TOKEN` to `.env` (more ZeroGPU quota), or
2. Use Blender MCP's `generate_3d` with the Hunyuan3D (Tencent Cloud) generator if credentials are set
   in the add-on sidebar, or
3. Ask the user whether to rent a ≥24 GB GPU and run the repo's `gradio_app.py --low_vram_mode`.

## After generation (in Blender, via the MCP)

1. Import the `.glb`, apply transforms, scale to real-world metres (`blender-scene-setup`).
2. Decimate to a sensible budget: about 20–50k tris for a hero prop at phone resolution.
3. Check the PBR material (`blender-pbr-materials`). Hunyuan bakes albedo, metallic and roughness.
4. Run `blender-asset-qa`. Log the asset as "generated: Hunyuan3D 2.1" in `assets.md`.

Licence note: Hunyuan3D 2.1 uses the Tencent Hunyuan community licence, which excludes the EU, UK and
South Korea and has a large-MAU clause. Flag this to the user before commercial use.
