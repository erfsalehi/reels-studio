# The five tools from the video: what they are and how this studio uses them

Source video: a 32 s reel, "5 AI tools that make 3D stupid simple". Research done 2026‑11‑21.

| # | Tool | Repo | ★ | Licence | Runs where for you |
|---|---|---|---|---|---|
| 1 | Blender MCP | [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) (renamed from `blender-mcp`) | 35k | MIT | Local |
| 2 | Blender Skills | [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) | 2.5k | MIT | Local |
| 3 | Hunyuan3D 2.1 | [Tencent-Hunyuan/Hunyuan3D-2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) | 4.5k | Tencent community licence | **Cloud** |
| 4 | UniRig | [VAST-AI-Research/UniRig](https://github.com/VAST-AI-Research/UniRig) | 2.2k | MIT | **Cloud** |
| 5 | dream-loop | [achimala/dream-loop](https://github.com/achimala/dream-loop) | 2.5k | MIT | Local (+ image API) |

The video shows "blender-skills" as a `.claude/skills` folder. Several repos use that name;
EL4CTEO's is the maintained one (pushed 2026‑11‑17, verified on Blender 5.3). Others:
arjun988/blender-skills (94 skills) and ra100/blender-claude-plugin.

---

## 1 · Blender MCP (`mcp-for-blender`)

A Blender add-on opens a socket inside Blender. The MCP server bridges Claude to it.
Nine tools: `execute_blender_code`, `look` (viewport/camera/multi-angle/frame strip, in
solid/material/rendered/wireframe), `get_scene_info`, `generate_3d` (Tripo, Hunyuan3D, Rodin,
Meshy), `generate_gaussian_world` (World Labs, Blender 5.3+), `search_assets`/`import_asset`
(Poly Haven, Sketchfab, Poly Pizza), `get_addon_status`, telemetry controls.

- Setup: `uvx mcp-for-blender setup` installs and enables the add-on and registers clients.
  This project registers it in `.mcp.json`.
- On Windows, if Claude can't find `uvx`, use the full path to `uvx.exe` or `cmd /c uvx …`.
- It collects telemetry by default. Call `disable_telemetry` once if you don't want that.
- `look` with `frames` mode is how the studio checks animation without a full render.

## 2 · Blender Skills (EL4CTEO)

28 skills, each a `SKILL.md` plus tested scripts. Needs Blender 5.2 LTS or newer (5.3 recommended).
Works with the MCP (live Blender) or headless (`blender -b`). The ones this studio leans on:
`blender-core` (always first), `blender-scene-setup`, `blender-pbr-materials`,
`blender-character-rigging`, `blender-animation`, `blender-lighting-lookdev`,
`blender-stylized-npr` (toon looks suit reels), `blender-rendering`, `blender-asset-qa`,
`blender-weather-fx`, `blender-simulation`.

## 3 · Hunyuan3D 2.1

Image → mesh (Hunyuan3D-DiT) → PBR textures (Hunyuan3D-Paint: albedo, metallic, roughness).
**VRAM: 10 GB shape, 21 GB texture, 29 GB both** (official README). That rules out local runs on a 4 GB card.

Ways to run it, in the order the wrapper tries them:
1. **Official Hugging Face Space** `tencent/Hunyuan3D-2.1` (ZeroGPU A10G, free with a daily quota;
   an `HF_TOKEN` raises it). API verified: `/generation_all` with `image`, `steps`=30,
   `guidance_scale`=5, `seed`, `octree_resolution`=256, `check_box_rembg`, `num_chunks`,
   `randomize_seed`. It returns the white mesh and the textured mesh.
2. **Blender MCP `generate_3d`** with Tencent Cloud credentials (official API, PBR) or MCP Premium.
3. Rent a GPU (≥24 GB, e.g. RunPod/Modal) and run the repo's `gradio_app.py`, then point the wrapper at it
   with `--space http://host:port`.

Tips: one object per image, plain background, 3/4 view, no heavy occlusion. Then decimate in Blender
(the raw mesh is dense) before rigging.

## 4 · UniRig

Autoregressive skeleton prediction (Skeleton Tree Tokenization) + bone-point cross-attention
skin weights. Works on humans, animals and odd topologies. SIGGRAPH '25, from Tsinghua + Tripo.
**Needs a CUDA GPU with ≥8 GB VRAM**, Python 3.11, and bash launch scripts (Linux-first).
Successor: [SkinTokens](https://github.com/VAST-AI-Research/SkinTokens), which combines skeleton and skin in one pass.

Ways to run it:
1. **Replicate** `aaronjmars/unirig-ai` (community model, ~$0.07/run): input `input_mesh`
   (.glb/.obj/.fbx/.vrm), output a rigged file URL. Used by `.claude/skills/unirig`.
2. Self-host via Docker on a rented GPU (repo's `generate_skeleton.sh` → `generate_skin.sh` →
   `merge.sh`).
3. Public HF Spaces for UniRig were in `RUNTIME_ERROR` when checked, so don't rely on them.

Its README warns that a bad skeleton ruins the skinning. Always inspect the skeleton before animating.
For humanoids, Rigify (local, free, gives proper IK controls) is usually better than UniRig.

## 5 · dream-loop

A skill, not a model: (1) generate a target screenshot, (2) build towards it, (3) a separate critic
subagent compares render and target, (4) loop until the critic is satisfied, (5) optionally dream a
better target. It needs image generation, vision, and subagents. It expects the agent to bring its
own image tool; here that's `scripts/openrouter.py` (`OPENROUTER_API_KEY`). Its bundled fal helper
(`references/fal.md`, `scripts/fal-batch.mjs`) is for **image-to-3D** (Tripo/Trellis), not images; this
studio uses Hunyuan3D for that, so `FAL_KEY` is optional. The README says it was tested mainly with
GPT in Codex. Claude has vision and subagents, so it works here.

This studio adds `reel-critic` (`.claude/agents/reel-critic.md`), which runs the same loop but
judges against short-form criteria and checks motion across a keyframe strip, not one still.

---

## What the video doesn't cover (and this studio adds)

The five tools make 3D assets and scenes. A reel also needs timing, voice, captions, music, and a
vertical export. Those come from:

- **Remotion** (`compositor/`) with its official agent skills (`remotion-dev/skills`). It handles
  kinetic captions, VO/music mixing and the final 9:16 encode. Free for individuals and
  companies of up to 3 people; larger teams need a company licence.
- **OpenRouter** (`scripts/openrouter.py`, one key) for style frames (FLUX 3 Klein $0.009/image,
  Recraft free tier for drafts, Nano Banana ~$0.04 for character-consistent edits), voice-over
  (ElevenLabs Flash ~$0.04/min) and music (Lyria 3, $0.04 per 30 s clip). OpenRouter has no 3D-generation or
  rigging models, so Hunyuan3D and UniRig stay on Hugging Face and Replicate.
- **Whisper** (already installed, `medium` model cached) for word-level caption timing.
- **ffmpeg** (installed) for QA, loudness checks and cover frames.
