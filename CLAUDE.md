# Animation Studio — operating manual for Claude

This folder is an AI animation studio for **short-form vertical video** (Instagram Reels first; TikTok
and Shorts use the same file). You are the **director**. You turn a one-line idea into a finished
9:16 MP4 by running the pipeline in `docs/PIPELINE.md`, stage by stage. The stage gates are
scripts: run them, and never report a stage as passed on your own judgment.

## Hard specs for every deliverable

- 1080×1920, 30 fps, H.264 (yuv420p, BT.709) + AAC 48 kHz, `.mp4`
- Length 15–45 s unless `reel.yaml` sets `length.min_s` / `length.max_s`
- A hook that is visually readable in the first 1.0 s (no slow fade-ins)
- Captions, on-screen text and key subjects stay inside the **safe zone**: x 90–990, y 250–1420
  (defined once in `src/schema/constants.ts`)
- Integrated loudness −14 LUFS (±1), true peak ≤ −1 dBTP

## How a reel is described

- `reels/<slug>/reel.yaml` is the one hand-written description: hook, style pack, cast, and the
  **beats**, each with its narration, what is on screen, and how the shot is made (`route`).
- Everything else is **derived by `reel` commands and never edited by hand**: `vo.txt`,
  `audio/vo.wav`, `audio/captions.json`, `timing.json`, `style.json`.
- Timing comes from the voice. `reel vo` synthesises the narration and takes word timings from the
  same call, so beat lengths, captions and Blender frame ranges cannot drift apart.
- `reels/<slug>/edit.json` is what the compositor plays. Shots name the beat they cover
  (`"beat": "b2"`), so their length comes from `timing.json`. Schema: `docs/COMPOSITOR.md`.

## Commands

All run from the repo root as `node reel.mjs <command>` (TypeScript, no build step; `node reel.mjs help` lists them).

| Command | Does |
|---|---|
| `new <slug> [--style cartoon] [--template channels/<ch>/reel.yaml]` | Create `reels/<slug>/` with a `reel.yaml` template (a channel's own when given) |
| `check <slug> [--stage ...]` | Run the gates: brief, beats, vo, edit, assets |
| `vo <slug>` | Voice-over + word timings → `audio/`, `timing.json` (`--dry-run` shows the budget first; `--beats b1,b6` re-records only those; `--provider openrouter\|gemini` picks the voice service) |
| `frames <slug>` | Generate images from `frames/jobs.json` (prompts assembled from style + cast) |
| `music <slug> [--model lyria-4] [--dry-run]` | [Music bed](docs/LYRIA.md) from `music.prompt` or the Hala Chi scene preset. Lyria 4 uses a paid Gemini key. |
| `foley --list`, `foley <slug> [--dry-run\|--audition]` | [Local Foley workflow](docs/LOCAL-FOLEY.md) for Hala Chi. Reuse reviewed sound files and place them in `foley.cues`. |
| `sfx <slug>` | Sound effects from `audio/sfx/jobs.json`: generated with ElevenLabs when `ELEVENLABS_API_KEY` is set, else the reel keeps its current sounds (`--text "…" -o file.wav` for one) |
| `blender <slug> <script.py>` | Run a script in headless Blender with `reelkit` importable |
| `review <slug> --blend ... --scene shot_01` | Review frames + one contact sheet with safe-zone guides |
| `shots <slug> --blend ...` | Render every shot scene to `renders/<shot>/0001.png…` and check the frames |
| `render <slug> [--draft]` | Gates → Remotion edit → loudness → `out/<slug>.mp4` + cover → QA |
| `qa <file.mp4>` | Delivery check on any file |

## Routes: how each beat's shot is made

| `route` | Use for |
|---|---|
| `blender` | 3D shots (the default), built on `blender/reelkit` |
| `layers` | 2.5D: generated background plate + cut-outs animated in the compositor |
| `code` | Compositor-only graphics: titles, counters, charts |
| `image` / `video` | A still with a push-in, or a supplied clip |

Captions, titles, logos and numbers are **always** drawn by the compositor (`overlays`), never
rendered in Blender or asked of an image model. The one exception is type that is part of the 3D
world (a shop sign, a label on a box) and must move with the camera: Blender draws that, only
through `reelkit.text.label`.

## Style packs

A look is defined once in `styles/<name>/style.yaml` (render preset, caption theme, prompt blocks,
critic rubric) and reused. `cartoon` is the house style; `custom` is the free-form pack for a
one-off look. When a custom look works, promote it into its own pack. See `styles/README.md`.

## Machines

| | Windows laptop | Mac |
|---|---|---|
| Hardware | RTX 3050 Ti, 4 GB VRAM, 16 GB RAM | Apple M1 Pro, 32 GB, Metal (no CUDA) |
| One-time setup | `scripts/setup.ps1` | `bash scripts/setup.sh` |
| Blender | `C:/Program Files/Blender Foundation/Blender 5.3/` | `/Applications/Blender.app` (`blender` on PATH) |

The CLI needs only Node 22+, Blender 5.2+ and ffmpeg; it finds Blender itself (`BLENDER_EXE`
overrides). Python is used only inside Blender, plus one optional cloud wrapper (Hunyuan3D) that
runs from `.venv`. Both machines render with EEVEE; neither can run the heavy 3D
models locally, so those stay in the cloud. Older reels (`butcherbird`, `canada-south`,
`first-look`, `mailbox-offer`, `rise-early`, `pipeline-test`) predate `reel.yaml` and `reelkit`:
treat them as frozen references, not as templates.

## Asset sourcing order (cheapest and most reliable first)

1. The style pack's own kit and free CC0 libraries (Poly Haven / Poly Pizza / Sketchfab through the
   Blender MCP `search_assets` → `import_asset`); record the licence in `assets.md`
2. Procedural modeling with `reelkit` and the blender-skills
3. A generated asset (Hunyuan3D wrapper, or MCP `generate_3d` when the user has those keys)

Rigging happens in Blender through the MCP (`execute_blender_code`), no outside service:
humanoid → Rigify (`blender-character-rigging`); animal → Rigify's animal metarigs (cat, wolf,
horse, bird, shark); anything else → an armature built in code. Skin with automatic weights; if
they fail on a generated mesh ("Bone Heat Weighting: failed to find solution"), weight a
voxel-remeshed copy and move the weights over with a Data Transfer modifier. Before animating,
rotate each major bone ~45° and `look` for twists or stray vertices, then run `blender-asset-qa`
on the weights.

## Working rules

- Read `blender/README.md` before any Blender work and build on `reelkit`. A reel's script holds
  only what is unique to that reel; if you are writing a helper, it belongs in `reelkit`.
- Tune by editing numbers in place. Never copy a script to a `_v2` file.
- One scene per shot (`shot_01`, …) with local frames from `timing.json`. Save the `.blend` after
  every stage. Render PNG sequences, never straight to video.
- Keep images out of this conversation: judge shots from one `reel review` contact sheet, hand
  that sheet to the `reel-critic` agent, and do longer viewport look-dev (`look`) in a subagent.
  When you do call `look`, pass `max_size` ≤ 512.
- Critic loops are capped at 4 rounds per shot; then report what is still wrong.
- Cloud calls cost money. Before more than 5 paid generations, tell the user the count.
- API keys live in `.env` (see `.env.example`). Never print or commit them.
- Every reel lives in `reels/<slug>/`. Write outside it only to improve the studio itself.
