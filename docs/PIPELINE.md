# The reel pipeline

Eight stages. Each one produces a file in `reels/<slug>/` and ends with a **gate**: a check that must
pass before the next stage starts. Each gate is cheap compared with the stage after it, so
catching a problem there saves the expensive work that follows.

```
 idea
  │
  ▼
 1 BRIEF ──────► brief.yaml            gate: hook ≤1s, length 15–45s, one clear payoff
  │
  ▼
 2 BEATS ──────► beats.md + vo.txt     gate: every beat ≤ 4s, VO read-time fits length
  │
  ▼
 3 STYLE FRAMES► frames/target_*.png   gate: user approves (the only mandatory human gate)
  │               (dream-loop "dream")
  ▼
 4 ASSETS ─────► assets/*.glb          gate: blender-asset-qa clean, scale in metres, licences logged
  │   Poly Haven/Sketchfab → procedural → Hunyuan3D 2.1
  ▼
 5 RIG + ANIMATE► scene.blend          gate: `look frames` strip shows readable motion, no pops
  │   Rigify / UniRig → blender-animation
  ▼
 6 SHOT LOOP ──► renders/shot_XX/      gate: reel-critic PASS (≤4 rounds per shot)
  │   render keyframes → critic vs target → fix → repeat
  ▼
 7 FULL RENDER ► renders/shot_XX/*.png gate: frame count = duration × 30, no black frames
  │
  ▼
 8 EDIT ───────► out/<slug>.mp4        gate: scripts/qa_check.py passes
     Remotion: shots + VO + music + kinetic captions
```

---

## 1 · Brief

`reels/<slug>/brief.yaml`, built from the user's idea (template in `templates/brief.yaml`).
It holds the hook line, target platform, length, style, characters/props, voice, music mood, and CTA.

**Gate:** the hook can be shown, not only said, in the first second. One idea per reel.

## 2 · Beats

`beats.md` is a table of beats with timecodes, what's on screen, VO line, caption emphasis
word, and camera move. `vo.txt` is the VO script alone.

Short-form rules baked in:
- Beat 1 (0–1 s) is the strongest visual: a mid-action start, an impossible object, or a bold text slam.
- Cut or change the camera every 1.5–4 s. Static shots longer than 4 s lose viewers.
- VO pace about 2.7 words/s. Use `words / 2.7 ≤ length − 1.5` as the budget.
- End on a loopable frame where possible, since loops lift watch time.

**Gate:** sum of beats = target length; the VO budget holds.

## 3 · Style frames (dream-loop's "dream")

For each distinct shot, generate one **target frame** at 1080×1920 with an image model. Prompt it
as an *in-engine render screenshot* (dream-loop's rule: never "concept art"). Save it as
`frames/target_<shot>.png`. Images come from OpenRouter (`OPENROUTER_API_KEY`), all shots in one
parallel batch: `python scripts/openrouter.py batch reels/<slug>/frames/jobs.json`. Generate the hero
shot first and pass it as a reference for the rest so the character stays consistent. Cost is about
$0.009 per frame (FLUX 3 Klein), or free with the rate-limited Recraft model for drafts.

**Gate:** show the frames to the user. This is the one place a human signs off on the look;
everything after it is matched against these images automatically.

## 4 · Assets

Work down the sourcing order in `CLAUDE.md`. For Hunyuan3D, crop the subject out of its target
frame (or use the user's product photo) and run:

```
.venv/Scripts/python .claude/skills/hunyuan3d/scripts/hunyuan3d.py <image.png> reels/<slug>/assets/<name>.glb
```

Import, then apply `blender-scene-setup` conventions (metres, names, collections) and run
`blender-asset-qa`. Log source and licence for every asset in `assets.md`.

## 5 · Rig and animate

- Humanoid: Rigify via `blender-character-rigging`, then `blender-animation` (keyframes or
  Mixamo/mocap retargeting).
- Non-humanoid: `python .claude/skills/unirig/scripts/unirig.py <mesh.glb> <rigged.glb>`, import,
  check weights with `blender-asset-qa`, then animate.
- Motion for reels: favour snappy ease-out (fast in, soft settle), overshoot on landings,
  and anticipation before big moves. Use these deliberately, because at phone size small motion disappears.

**Gate:** `look` with `frames` mode: every beat's key pose is readable as a silhouette.

## 6 · Shot loop (dream-loop critic, adapted for motion)

For each shot:
1. Set up camera (portrait 1080×1920 sensor, `blender-lighting-lookdev` for light).
2. Render 3 keyframes (start, middle, end of the shot) in EEVEE at 50% resolution.
3. Spawn the `reel-critic` agent with: the target frame, the 3 renders, the beat description.
4. Apply the critic's top 3 fixes. Re-render. Repeat until PASS or 4 rounds.

The critic scores on the reel checklist (match to target, phone readability, safe zones,
motion clarity, lighting/contrast, artefacts) as well as raw likeness, because a frame can match
the target and still fail on a phone.

## 7 · Full render

EEVEE by default (fits 4 GB VRAM), PNG sequence into `renders/shot_XX/####.png`, 1080×1920,
30 fps. Use `blender-rendering` for batch/background rendering:
`blender -b reels/<slug>/blender/scene.blend -a` (one scene per shot, or frame ranges).

**Gate:** frame count per shot matches its beat length; no fully black/white frames
(`scripts/qa_check.py --frames renders/shot_XX`).

## 8 · Edit (Remotion)

1. VO → `audio/vo.wav`: the user's recording, or
   `python scripts/openrouter.py tts -f reels/<slug>/vo.txt -o reels/<slug>/audio/vo.wav` (~$0.04/min).
2. Music → `audio/music.wav`: a licensed track, or
   `python scripts/openrouter.py music "<mood, genre, bpm, no vocals>" -o reels/<slug>/audio/music.wav` ($0.04 per 30 s).
3. `python scripts/transcribe.py reels/<slug>/audio/vo.wav --script reels/<slug>/vo.txt` → `audio/captions.json`.
4. Write `reels/<slug>/edit.json` (shots, music, caption style). See `compositor/README.md`.
5. `python scripts/render_reel.py <slug>`: renders, normalises loudness, writes the cover frame and runs QA.

**Gate:** QA passes. Then extract a cover frame (`out/cover.jpg`) from the hook.

---

## Why this shape

- **The human gate is at style frames.** Approving pictures is quick and approving renders is slow,
  so locking the look before any 3D work is the cheapest place to say no.
- **The critic is a separate agent.** A builder grading its own work is lenient. dream-loop's core
  insight is a second set of eyes with only the target and the render.
- **3D and 2D are split.** Blender does what only 3D can do. Remotion does type, captions,
  audio and timing, which are faster to iterate in code than in Blender's VSE and are where reels win
  or lose attention.
- **The heavy models live in the cloud.** Your 4 GB GPU handles EEVEE and nothing more.
