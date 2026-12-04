# Animation Studio

An AI animation studio for short-form vertical video (Reels, TikTok, Shorts), run by Claude Code.
You give it an idea and it gives back a QA-checked 1080×1920 MP4.

It is built around the five tools from the reference reel (Blender MCP, Blender Skills,
Hunyuan3D 2.1, UniRig, dream-loop), plus the edit layer those tools don't cover: Remotion for
captions, voice-over and music, Whisper for caption timing, and an automated delivery QA.

```
 idea ─► brief ─► beats ─► STYLE FRAMES ─► assets ─► rig+animate ─► shot loop ─► render ─► edit ─► QA ─► .mp4
                          (you approve)    Poly Haven  Rigify /       render ⇄       EEVEE    Remotion
                          dream-loop        procedural  UniRig ☁       reel-critic    PNG seq  captions/VO/music
                          image gen         Hunyuan3D ☁                (≤4 rounds)             −14 LUFS
                                     ╰──────────── Blender (live, via Blender MCP + blender-skills) ───────────╯
☁ = runs in the cloud (your GPU has 4 GB; these models need 8–29 GB)
```

## Setup (once)

```bash
powershell -ExecutionPolicy Bypass -File scripts/setup.ps1
```

This installs uv, Blender 5.3 and the Blender MCP add-on, pulls the skill packs (28 blender-skills,
dream-loop, Remotion skills) into `.claude/skills`, and installs the compositor. Then:

1. Fill in `.env` (all optional): `OPENROUTER_API_KEY` (style frames, voice-over, music),
   `REPLICATE_API_TOKEN` (UniRig), `HF_TOKEN` (more free Hunyuan3D quota).
2. Open Blender. The MCP add-on starts its server automatically.
3. Start Claude Code in this folder and approve the `blender` MCP server.

## Make a reel

Just ask, for example: *"Make a 25-second reel: a tiny robot discovers coffee, toon style, upbeat."*
The `reel-studio` skill runs the pipeline and stops once, to show you the style frames.

Manual pieces:

| Command | Does |
|---|---|
| `python scripts/new_reel.py <slug>` | Create `reels/<slug>/` from the template |
| `python scripts/openrouter.py image "prompt" -o frame.png [--ref hero.png]` | Style frame (9:16) |
| `python scripts/openrouter.py batch jobs.json` | All style frames for a reel, in parallel |
| `python scripts/openrouter.py tts -f vo.txt -o audio/vo.wav [--voice brian]` | Voice-over |
| `python scripts/openrouter.py music "lo-fi, 90 bpm, no vocals" -o audio/music.wav` | Music bed |
| `.venv/Scripts/python .claude/skills/hunyuan3d/scripts/hunyuan3d.py img.png out.glb` | Photo → textured 3D asset |
| `python .claude/skills/unirig/scripts/unirig.py mesh.glb rigged.glb` | Auto-rig any mesh |
| `python scripts/transcribe.py reels/<slug>/audio/vo.wav` | Word-timed captions |
| `python scripts/render_reel.py <slug>` | Final edit → `out/<slug>.mp4` + cover + QA |
| `python scripts/qa_check.py <file.mp4>` | Delivery spec check |

`reels/pipeline-test/` is a working sample. Run `python scripts/render_reel.py pipeline-test` to see the edit layer end to end.

## Layout

```
CLAUDE.md                     director's rules (specs, hardware limits, sourcing/rigging order)
docs/PIPELINE.md              the 8 stages and their gates
docs/TOOLS.md                 research on the five tools: what, where it runs, caveats
.mcp.json                     Blender MCP server
.claude/skills/reel-studio    orchestrator: the entry point for any reel request
.claude/skills/hunyuan3d      Hunyuan3D 2.1 wrapper (HF Space / own GPU)
.claude/skills/unirig         UniRig wrapper (Replicate)
.claude/agents/reel-critic    independent art director for the dream-loop shot loop
compositor/                   Remotion edit: shots + VO + music + kinetic captions
scripts/                      setup, OpenRouter (images/TTS/music), transcription, render, QA
templates/brief.yaml          reel brief template
reels/<slug>/                 one folder per reel
```

## Costs, per minute of finished reel (rough)

| Item | Price | Per minute |
|---|---|---|
| Style frames, OpenRouter (FLUX 3 Klein $0.009/image; Recraft free tier for drafts) | ~30 images | $0–0.55 |
| Voice-over, OpenRouter (ElevenLabs Flash) | ~$0.04/min | $0–0.07 |
| Music, OpenRouter (Lyria 3, $0.04 per 30 s) | 2 clips or 1 song | $0.04–0.08 |
| Hunyuan3D 2.1 (HF Space) | free within ZeroGPU quota | $0 |
| UniRig (Replicate) | ~$0.07 per rig | $0–0.21 |
| Blender, Remotion, Whisper, ffmpeg | local, free* | $0 |
| **Total** | | **≈ $0.10–0.90** |

Every OpenRouter call is logged with its cost in `logs/openrouter_costs.csv`.

\*Remotion is free for individuals and companies up to 3 people. Hunyuan3D 2.1's licence excludes
use in the EU, UK and South Korea and has a 1M-MAU clause.
