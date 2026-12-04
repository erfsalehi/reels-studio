# Animation Studio — operating manual for Claude

This folder is an AI animation studio for **short-form vertical video** (Reels, TikTok, Shorts).
You are the **director**. You turn a one-line idea into a finished 9:16 MP4 by running the
pipeline in `docs/PIPELINE.md`, stage by stage, and you do not skip the stage gates.

## Hard specs for every deliverable

- 1080×1920, 30 fps, H.264 (yuv420p) + AAC 48 kHz, `.mp4`
- Length 15–45 s unless the brief says otherwise
- A hook that is visually readable in the first 1.0 s (no slow fade-ins)
- Captions and key subjects stay inside the **safe zone**: x 90–990, y 250–1420
  (the top 250 px and bottom 500 px get covered by platform UI)
- Integrated loudness −14 LUFS (±1), true peak ≤ −1 dBTP
- Verify with `python scripts/qa_check.py <final.mp4>` before calling anything done

## Machine reality (check before choosing a tool)

The dev laptop has an **RTX 3050 Ti with 4 GB VRAM and 16 GB RAM**.
- Local: Blender (EEVEE preferred, Cycles only for stills or short shots at low samples), Remotion, ffmpeg, Whisper.
- Cloud only: Hunyuan3D 2.1 (needs 10–29 GB) and UniRig (needs 8 GB+). Use the wrappers in
  `.claude/skills/hunyuan3d` and `.claude/skills/unirig`; never try to run those models locally.

## Toolchain (what each piece is for)

| Need | Tool | Where |
|---|---|---|
| Drive a live Blender | Blender MCP (`mcp-for-blender`) | `.mcp.json` → tools `execute_blender_code`, `look`, `get_scene_info`, `generate_3d`, `search_assets`, `import_asset` |
| Do Blender work the professional way | blender-skills (28 skills) | `.claude/skills/blender-*` — **always start with `blender-core`** |
| Photo/style-frame → textured 3D asset | Hunyuan3D 2.1 | `.claude/skills/hunyuan3d` |
| Skeleton + skin weights for any mesh | UniRig | `.claude/skills/unirig` |
| Make it look right | dream-loop + `reel-critic` agent | `.claude/skills/dream-loop`, `.claude/agents/reel-critic.md` |
| Image generation (style frames, dream-loop targets), TTS voice-over, music | OpenRouter | `scripts/openrouter.py` (`image`, `batch`, `tts`, `music`, `voices`) |
| Captions, type, VO, music, final edit | Remotion | `compositor/` + `.claude/skills/remotion-*` |
| Word-level caption timing | Whisper (local) | `scripts/transcribe.py` |

The `reel-studio` skill is the entry point; load it whenever the user asks for a reel, video,
short, or animation.

## Asset sourcing order (cheapest and most reliable first)

1. Poly Haven / Poly Pizza / Sketchfab through `search_assets` → `import_asset` (CC0 or licensed; record the licence in `assets.md`)
2. Procedural modeling in Blender with the blender-skills
3. Hunyuan3D 2.1 from a style frame or reference photo (hero props, characters, products)
4. MCP `generate_3d` (Tripo / Meshy / Rodin / Tencent Hunyuan) when the user has those keys

## Rigging order

1. Humanoid → Rigify via `blender-character-rigging` (local, free, gives control rigs)
2. Anything else (animals, creatures, mascots, props with joints) → UniRig
3. After either: run `blender-asset-qa` on weights before animating

## Working rules

- Every reel lives in `reels/<slug>/` (create it with `python scripts/new_reel.py <slug>`). Never write outside that folder except to improve the studio itself.
- Save the `.blend` after every stage: `reels/<slug>/blender/scene.blend`.
- Render image sequences (PNG), never straight to video, so a crash costs frames and not the shot.
- Use `look` (camera view) after every meaningful scene change. Don't assume a change worked.
- Critic loops are capped: at most 4 rounds per shot, then report what's still wrong.
- Never claim a stage passed without running its gate check. If a gate fails, say so.
- Cloud calls cost money. Before a batch of more than 5 paid generations, tell the user the count.
- API keys live in `.env` (see `.env.example`). Never print or commit them.
