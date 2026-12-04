---
name: reel-studio
description: Produce a finished vertical short-form animation (Instagram Reel, TikTok, YouTube Short) from an idea, end to end, using Blender MCP, blender-skills, Hunyuan3D, UniRig, dream-loop and Remotion. Use whenever the user asks for a reel, short, TikTok, animated clip, explainer animation or 3D video, or says "make a video about…".
---

# Reel Studio: director's runbook

Full stage definitions and gates are in `docs/PIPELINE.md`. Read it once per session. This file is
the run order and the decisions you make at each step.

## 0 · Pre-flight (once per session)

1. `get_addon_status` via the Blender MCP. If it fails, ask the user to open Blender. The add-on
   starts its server automatically. If the MCP isn't connected at all, tell them to run `scripts/setup.ps1`.
2. Check `.env` has the keys the plan needs (never print values):
   `OPENROUTER_API_KEY` for style frames, voice-over and music; `REPLICATE_API_TOKEN` for UniRig;
   `HF_TOKEN` (optional) for Hunyuan3D. Missing a key → choose the fallback (below) and say which one.

## 1 · Brief → 2 · Beats

`python scripts/new_reel.py <slug>` creates the folder. Fill `brief.yaml` from the user's idea and make
reasonable choices rather than asking. Write `beats.md` and `vo.txt`. Show the user the hook and beat table
in chat (short), and continue unless they object.

Pick a **look** early, because it decides most later choices:
| Look | Best for | Key skills |
|---|---|---|
| Stylised toon / clay | explainers, mascots, fast output | `blender-stylized-npr`, EEVEE |
| Clean product / studio | product reels, ads | `blender-lighting-lookdev`, `blender-pbr-materials` |
| Cinematic environment | mood, story, travel | `blender-environment-kits`, `blender-time-of-day`, `blender-weather-fx` |
| Motion-graphics 2.5D | AI/tech news, lists, tips | Remotion-led; Blender only for 1–2 hero objects |

The last one is the format of the reference video (cards, icons, pixel mascot over a talking head). Most of
it is Remotion, not 3D. Don't use Blender where it adds nothing.

## 3 · Style frames

Use dream-loop's target-image rules (`.claude/skills/dream-loop/SKILL.md`, the "target image" section):
prompt for an in-engine render screenshot, portrait 9:16, with the safe zone respected.
The image tool is `scripts/openrouter.py`. Write `reels/<slug>/frames/jobs.json`
(`[{"prompt": "...", "out": "reels/<slug>/frames/target_01.png", "refs": []}, ...]`) and run all shots at once:

```
python scripts/openrouter.py batch reels/<slug>/frames/jobs.json
```

Model choice (all support 9:16):
| Use | `--model` / job `"model"` | Price |
|---|---|---|
| First drafts, exploring looks | `recraft/recraft-v4.1-flash-v2:free` | free (rate-limited) |
| Default target frames | `black-forest-labs/flux-3-image-klein` (default) | $0.009 |
| Same character across shots (pass the hero frame in `refs`) | `google/gemini-2.5-flash-image` | ~$0.04 |
| Final hero targets | `bytedance-seed/seedream-5-5` | $0.02 |

Keep the character consistent: generate the hero shot first, then pass it as `refs` for every other shot.
**Stop and show the frames to the user.** This is the mandatory approval gate.
No `OPENROUTER_API_KEY` → ask the user for reference images, or build a first pass in Blender and screenshot
that as the target. dream-loop's `references/fal.md` is for fal image-to-3D (Tripo/Trellis); this studio uses
Hunyuan3D for that instead, so skip it unless the user has a `FAL_KEY`.

## 4 · Assets → 5 · Rig/animate

Follow the sourcing and rigging orders in `CLAUDE.md`. Always load `blender-core` before any Blender
work, and the specific blender-skill for the task. Keep one `.blend` per reel with one scene per shot
(`shot_01`, `shot_02`, …) sharing linked assets.

Camera defaults for reels: 1080×1920, 30 fps, 35–50 mm for characters, 24 mm for environments,
subject on the upper third (the bottom is covered by captions). Every shot should move: push-in,
orbit, or parallax. Ease in and out, never linear.

## 6 · Shot loop (dream-loop, motion-aware)

Per shot, up to 4 rounds:
1. Render 3 keyframes (first, middle, last frame) at 50% in EEVEE to `renders/shot_XX/review/rN_*.png`.
2. Spawn the **reel-critic** agent with the paths: target frame, the 3 renders, the beat text.
   Give it nothing else, especially not your opinion. It must judge cold.
3. PASS → next shot. FAIL → apply its top 3 fixes only, then re-render.
Shots are independent, so run the critics for different shots in parallel.

## 7 · Render → 8 · Edit

- Full render per `docs/PIPELINE.md` §7 (PNG sequence, EEVEE). Long renders: run in the background
  and keep working on the edit.
- VO: the user's recording, or TTS:
  `python scripts/openrouter.py tts -f reels/<slug>/vo.txt -o reels/<slug>/audio/vo.wav --voice brian`
  (ElevenLabs Flash, ~$0.04/min; `voices` lists IDs; `--model google/gemini-3.8-flash-lite-tts --voice Kore
  --instructions "energetic, fast"` for direction control). Then
  `python scripts/transcribe.py reels/<slug>/audio/vo.wav --script reels/<slug>/vo.txt`.
- Music: `python scripts/openrouter.py music "<mood, genre, bpm, no vocals>" -o reels/<slug>/audio/music.wav`
  (Lyria 3, $0.04 per 30 s clip; `--full` for a full song, $0.08). Describe the style, never name artists or songs.
  Ask for "no vocals" so it doesn't fight the VO.
- Write `edit.json` (schema in `compositor/README.md`), then render with Remotion (load the
  `remotion-best-practices` skill before editing compositor code).
- `python scripts/qa_check.py reels/<slug>/out/<slug>.mp4`, then fix and re-run until it passes.

## Report

End with: the output path, length, what passed QA, any shot that hit the 4-round cap and what's still
off, money spent on cloud calls (OpenRouter calls are logged with their cost in
`logs/openrouter_costs.csv`, plus Replicate/HF calls as count × price), and the cover frame path.
