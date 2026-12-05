---
name: reel-studio
description: Produce a finished vertical short-form animation (Instagram Reel, TikTok, YouTube Short) from an idea, end to end, with the studio's reel CLI, Blender (reelkit + Blender MCP), style packs and the Remotion compositor. Use whenever the user asks for a reel, short, TikTok, animated clip, explainer animation or 3D video, or says "make a video about…".
---

# Reel Studio: director's runbook

Stage definitions and gates are in `docs/PIPELINE.md`; read the section for a stage when you reach
it. This file is the run order and the decisions you make. Commands are `node reel.mjs <command>`.

## 0 · Pre-flight (once per session)

1. `node reel.mjs help` works (if not: `npm ci`, or the setup script for this machine,
   `scripts/setup.ps1` / `bash scripts/setup.sh`).
2. Blender: for headless work nothing else is needed. For live look-dev, `get_addon_status` via the
   Blender MCP; if it fails, ask the user to open Blender (the add-on starts its server itself).
3. `.env` has the keys the plan needs (never print values): `OPENROUTER_API_KEY` for voice, images
   and music. Missing → say which fallback you are using (below).

## 1 · Brief → 2 · Beats

`reel new <slug> --style <pack>`, then fill `reel.yaml` from the user's idea, making reasonable
choices rather than asking. Pick the style pack first, because it decides most later choices:

| Pack | Best for | Main route |
|---|---|---|
| `cartoon` (house style) | explainers, mascots, stories | `blender`, toon look |
| `custom` | a one-off look the user describes | whatever fits; promote to a pack if it works |

For each beat choose the cheapest route that can show it: `code` for titles and numbers, `layers`
for flat 2D scenes, `blender` when it needs depth, a moving camera or acting. Don't use Blender
where it adds nothing.

Run `reel check <slug> --stage brief` and `--stage beats`. Show the hook and a short beat table in
chat, and continue unless the user objects.

## 3 · Voice and timing

`reel vo <slug> --dry-run`, then `reel vo <slug>`, then `reel check <slug> --stage vo`. If it runs
long, cut words and re-run. No `OPENROUTER_API_KEY` → ask the user for a recording plus word
timings, or for a key; do not invent timings.

## 4 · Look approval

Build the blockout on `reelkit` (read `blender/README.md` first; always load `blender-core` before
Blender work), one scene per beat with frames from `timing.json`. `reel review` each shot and show
the user the sheets. **Stop here until they approve.** This is the mandatory gate.

Generated images are for backgrounds, textures and cut-outs: write `frames/jobs.json` as
`[{"out": "frames/bg_01.png", "scene": "…", "cast": ["id", …]}]` and run `reel frames <slug>`.
The command adds the style and only the listed cast to each prompt, so write `scene` as just the
scene. Models: the default is `bytedance-seed/seedream-5-5` ($0.02, takes reference images);
`openai/gpt-image-2.6-sunburst` is the quality option; `black-forest-labs/flux-3-image-klein` is
the cheap draft option.

## 5 · Assets → 6 · Animate

Sourcing and rigging order are in `CLAUDE.md`. Keep one `.blend` per reel. Camera defaults: 35–50
mm for characters, 24 mm for environments, subject on the upper third (captions sit low). Every
shot moves: push-in, orbit or parallax, eased, never linear between poses.

## 7 · Shot loop

Per shot, up to 4 rounds: numeric checks → `reel review … --round N` → spawn **reel-critic** with
the sheet path, the beat (its `on_screen`, `vo` and length) and the style pack's `critic` lines →
apply its top 3 fixes. Give the critic nothing else. Run different shots' critics in parallel.

## 8 · Render → 9 · Edit

`reel shots`, `reel music`, write `edit.json` (`docs/COMPOSITOR.md`; load `remotion-best-practices`
before changing compositor code), then `reel render <slug>` until it exits 0.

## Report

End with: the output path, length, what the gates and QA checked, any shot that hit the 4-round
cap and what is still off, money spent on cloud calls (`logs/openrouter_costs.csv`, plus
any other paid calls as count × price), and the cover frame path.
