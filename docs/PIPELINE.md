# The reel pipeline

Nine stages. Each one ends with a **gate**, and every gate except the look approval is a command
that exits non-zero when it fails. A gate is cheap compared with the stage after it, so a problem
caught there saves the expensive work that follows.

```
 idea
  │
  ▼
 1 BRIEF ───────► reel.yaml (top half)      gate: reel check --stage brief
  │
  ▼
 2 BEATS ───────► reel.yaml (beats)         gate: reel check --stage beats
  │
  ▼
 3 VOICE ───────► audio/vo.wav              gate: reel check --stage vo
  │               audio/captions.json         (the voice sets the timing for everything below)
  │               timing.json
  ▼
 4 LOOK ────────► renders/*/review/r1_sheet gate: the user approves (the only human gate)
  │               (blockout stills, from Blender)
  ▼
 5 ASSETS ──────► assets/, assets.md        gate: blender-asset-qa clean, licences logged
  │
  ▼
 6 ANIMATE ─────► blender/scene.blend       gate: reel review sheet shows readable motion
  │               (one scene per shot)
  ▼
 7 SHOT LOOP ───► renders/<shot>/review/    gate: reel-critic PASS (≤ 4 rounds per shot)
  │
  ▼
 8 RENDER ──────► renders/<shot>/0001.png…  gate: reel shots (frame count and black-frame check)
  │
  ▼
 9 EDIT ────────► out/<slug>.mp4            gate: reel render (edit gates, then delivery QA)
```

All commands are `node reel.mjs <command>`.

---

## 1 · Brief

`reel new <slug> --style <pack>` creates the folder and a commented `reel.yaml`. Fill in the top
half from the user's idea: title, hook, payoff, CTA, target length, style pack, voice, music, cast.

**Gate:** `reel check <slug> --stage brief`. The hook must be something the viewer *sees* in the
first second, and there is one idea per reel.

## 2 · Beats

Write `beats:` in `reel.yaml`. Each beat has an id, its narration (`vo`), what is on screen, the
emphasis words, the camera move, the cast in the shot, and its `route` (how the shot is made).

Short-form rules:
- Beat 1 is the strongest visual: a mid-action start, an impossible object, or a bold text slam.
- Cut or change the camera every 1.5–4 s. A longer beat must declare `cuts:` inside it.
- Pace is about 2.7 words per second; the script must fit the target length with 1.5 s to spare.
- End on a loopable frame where possible, since loops lift watch time.
- A silent beat (no narration) is allowed only first or last, with `hold_s`.
- `hold_s` on a voiced beat keeps that much silence after its last word (a countdown, a reaction). `reel vo` puts the
  pause into the voice-over; after changing `hold_s`, `reel timing` re-sets it without a new recording.

**Gate:** `reel check <slug> --stage beats` (ids, cast references, emphasis words, script budget).
Show the user the hook and a short beat table in chat, and continue unless they object.

## 3 · Voice and timing

`reel vo <slug> --dry-run` prints the script and its budget. `reel vo <slug>` synthesises it and
takes **word timings from the same call**, then writes `audio/vo.wav`, `audio/captions.json` and
`timing.json` (each beat's start and length in frames). A recorded voice works too: set
`voice.source: recorded`, supply `audio/vo.wav` and word timings in `audio/vo_words.json`
(`scripts/transcribe.py` can produce them with Whisper), and run `reel timing <slug>`.

Nothing downstream types a timecode: Blender scenes and edit shots read `timing.json`.

**Gate:** `reel check <slug> --stage vo` (captions match the script word for word, plausible word
lengths, final length in range, no stretch longer than 4 s without a cut). If the reel runs long,
shorten the script and re-run; never speed the voice up.

## 4 · Look approval (the human gate)

Build a **blockout** of each shot in Blender with the style pack's materials, lights and camera
(`reel blender <slug> blender/build_scene.py`), then `reel review` each shot to get one contact
sheet with safe-zone guides. Show the sheets to the user.

The approval image comes from Blender on purpose: what the user approves is what the pipeline can
deliver. Generated images (`reel frames`) are for backgrounds, textures and cut-out art, and for
mood references when the user asks, not for promising a look.

**Gate:** the user approves the sheets. This is the one place a human signs off on the look.

## 5 · Assets

Work down the sourcing order in `CLAUDE.md`. Import, apply `blender-scene-setup` conventions
(metres, names, collections), run `blender-asset-qa`, and log source and licence for every asset in
`assets.md` (`reel frames`, `reel vo` and `reel music` add their own rows).

## 6 · Animate

One scene per shot, local frames from `timing.json`, everything built on `blender/reelkit`
(`blender/README.md`). Favour snappy ease-out, overshoot on landings and anticipation before big
moves: at phone size small motion disappears. Every shot has a moving camera.

**Gate:** a `reel review` sheet (first, middle, last frame) where each key pose reads as a
silhouette and something clearly changes across the three frames.

## 7 · Shot loop

Per shot, up to 4 rounds:
1. Run the cheap numeric checks first (`reelkit` safe-zone check; frame range matches timing).
2. `reel review <slug> --blend … --scene shot_XX --round N` → one sheet.
3. Spawn the `reel-critic` agent with the sheet path, the beat text, and the style pack's
   `critic` lines. On the three route also pass the `NOTE picture` / `WARN` lines that
   `reel three --review` prints (measured colour count, biggest single colour, edge density,
   contrast): they never fail the gate, but the critic must explain or count every `WARN`.
   Give it nothing else, especially not your opinion.
4. PASS → next shot. FAIL → apply its top 3 fixes only, then repeat.

Shots are independent, so run the critics for different shots in parallel.

## 8 · Render

`reel shots <slug> --blend blender/scene.blend` renders every shot scene to
`renders/<shot>/0001.png…` with the style pack's final preset, then checks each folder (frame
count equals the beat length, no black frames, 1080×1920). Long renders: run in the background and
keep working on the edit.

## 9 · Edit

1. Choose an instrumental bed after locking narration. For [Lyria 4](LYRIA.md), preview with
   `reel music <slug> --model lyria-4 --dry-run`. Remove `--dry-run` for a paid generation on a cache miss.
   Use `audio/lyria-bed.wav` in the edit. The [Hala Chi build](../channels/chetoori/channel.md) handles this
   with `--lyria`. Existing local, licensed and OpenRouter music paths remain available.
   Hala Chi uses [local Foley](LOCAL-FOLEY.md). Check `reel foley --list` and create `foley.cues` in the
   script. Run `reel foley <slug> --audition` and check the synchronized mix before rendering.
   For optional ElevenLabs generation in other channels, list effects in `audio/sfx/jobs.json` as `[{ "out": "audio/sfx/hit.wav", "text": "…",
   "seconds": 1 }]` and run `reel sfx <slug>`. With `ELEVENLABS_API_KEY` set it generates each one
   into `audio/sfx/eleven/`, and the render plays that version in place of `audio/sfx/hit.wav`.
   Without the key it makes nothing and the reel keeps the sounds it has. Describe the source, the
   action and the space in English ("one hard football kick, close, dry"); ask for "no music, no
   voices". `"loop": true` for a bed such as a crowd.
2. Write `edit.json` (`docs/COMPOSITOR.md`): one shot per beat or cut, linked with `"beat"`;
   transitions where a cut needs softening; `sfx` on impacts and whooshes; `overlays` for every
   piece of on-screen text.
3. `reel render <slug>` runs the edit gates, renders once at delivery quality, normalises loudness,
   writes `out/cover.jpg` and runs delivery QA. `--draft` gives a fast half-size preview.

**Gate:** `reel render` exits 0. Report the output path, length, what QA checked, any shot that hit
the 4-round cap, the money spent (`logs/openrouter_costs.csv`), and the cover frame path.

---

## Why this shape

- **The voice comes before the pictures.** Its real timing drives every later stage, so nothing
  has to be retimed, and a script that runs long is fixed while it is still only text.
- **The human gate is on Blender stills.** Approving a few sheets is quick, and what gets approved
  is achievable by construction.
- **Gates are commands.** A rule that is only written down gets broken; a command that exits 1
  does not.
- **The critic is a separate agent.** A builder grading its own work is lenient. The critic sees
  only the sheet, the beat and the look's rubric.
- **3D and 2D are split.** Blender does what only 3D can do. The compositor does type, captions,
  audio and timing, which are faster to iterate in code and are where reels win or lose attention.
- **Looks are packs.** A style is built and approved once, then reused, so each reel's script
  contains only what is new.
