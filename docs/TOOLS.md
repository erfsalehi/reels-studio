# The tools behind each stage, and why

The studio started from a 32 s reel, "5 AI tools that make 3D stupid simple" (Blender MCP,
blender-skills, Hunyuan3D 2.1, UniRig, dream-loop), researched 2026‑11‑21. This page records what
each tool is for and the result of the stack review on **2026‑12‑04**. Prices are list prices on
that date; model rankings come from public leaderboards and were not tested on this studio's looks.

| Stage | Tool | Status after the review |
|---|---|---|
| Drive a live Blender | Blender MCP `mcp-for-blender` | Keep, pinned to 2.5.0 in `.mcp.json` |
| Blender know-how | `EL4CTEO/blender-skills` (28 skills) | Keep |
| Shared scene code | `blender/reelkit` | New: replaces per-reel helper code |
| Look matching | `reel-critic` agent (dream-loop pattern) | Keep the pattern; judged on one contact sheet |
| Voice + caption timing | Gemini TTS via OpenRouter, word timings from a Scribe v2 transcript aligned to the script | Replaced ElevenLabs v4 as the default (still available) |
| Images | Seedream 5.5 via OpenRouter | Default changed; used for backgrounds, not look approval |
| Music | [Lyria 4 directly through Gemini](LYRIA.md) | Available by request since 2026-12-17. Existing OpenRouter options remain available. |
| Image → 3D | Hunyuan3D 2.1 (free HF Space) | Keep as the free option; behind current paid models |
| Rigging | Rigify + automatic weights in Blender, through the MCP | Replaced UniRig on Replicate (2026‑12‑05) |
| Edit | Remotion 4.0.548 | Keep |
| Glue | TypeScript CLI (`node reel.mjs`) | Replaced the Python scripts |

---

## Blender MCP (`mcp-for-blender`, github ahujasid/mcp-for-blender)

A Blender add-on opens a socket inside Blender; the MCP server bridges Claude to it. Twelve tools
as of 2.5.0: `execute_blender_code`, `look` (viewport/camera/multi-angle sheet/frame strip, in
solid/material/rendered/wireframe), `get_scene_info`, `generate_3d` (Tripo, Hunyuan3D, Rodin,
Meshy), `generate_gaussian_world`, `generate_image`, `generate_video`, `search_assets` /
`import_asset` (Poly Haven, Sketchfab, Poly Pizza), `get_addon_status`, `disable_telemetry`,
`record_trajectory_feedback`.

- It releases about twice a week and changed licence from MIT to GPL‑3.0 at 2.4.0 (2026‑11‑29), so
  the version is pinned. Update the pin deliberately, in `.mcp.json` and both setup scripts.
- `execute_blender_code` runs arbitrary Python on the machine. `BLENDER_MCP_SAFE_MODE=1` blocks
  file I/O, subprocess and network in scripts while still allowing render, save and import.
- Token controls: `look(max_size=…)` caps the image's long side (default 768; use ≤ 512 for routine
  checks), `mode="frames"` returns one strip for an animation, `mode="angles"` one multi-view sheet.
- Telemetry: anonymous usage events are sent by default; prompts, code and screenshots only with
  consent (off by default). `"DISABLE_TELEMETRY": "true"` in the server's `env` turns it all off.
- The MCP is for live look-dev. Scripted builds, review frames and final renders run headless
  through `node reel.mjs blender|review|shots`, which needs no MCP and no open Blender.
- Blender Lab also publishes an official server (`lab/blender_mcp`): fewer tools, no sized
  camera capture. Not used here.

## Blender

5.3 (2026‑11‑10) is current; 5.2 is the LTS (to July 2028) and the minimum for blender-skills and
`reelkit`. Relevant in 5.x: the engine id is `BLENDER_EEVEE`; the compositor node tree moved to
`scene.compositing_node_group`; keyframe access goes through action slots/channelbags; 5.3 adds
material lighting nodes for NPR and a per-scene effects stack (bloom, grain, vignette). `reelkit`
is the one place that deals with these.

## Blender Skills (EL4CTEO)

28 skills, each a `SKILL.md` plus tested scripts; verified on 5.3. The ones this studio leans on:
`blender-core` (always first), `blender-scene-setup`, `blender-pbr-materials`,
`blender-character-rigging`, `blender-animation`, `blender-lighting-lookdev`,
`blender-stylized-npr`, `blender-rendering`, `blender-asset-qa`. Every installed skill adds its
description to every request, so switch off the ones a session doesn't need (`/skill-doctor` shows
the cost per skill).

## Voice and captions

`reel vo` calls OpenRouter's `/audio/speech`. The default voice model is Gemini TTS
(`google/gemini-3.8-flash-tts`, voice `Charon`; `reel voices` lists the 30 Gemini voices, and
`voice.instructions` in reel.yaml steers tone and pace). Gemini returns audio only, so `reel vo` then
transcribes that audio with word timestamps (`elevenlabs/scribe-v2` on the same OpenRouter key,
`OPENROUTER_STT_MODEL` to change it) and aligns the transcript letter by letter onto the exact text it
sent (`src/lib/align.ts`). Each script word takes the times of the letters it lines up with, so a
transcriber's misspelling or a split word never reaches the captions. ElevenLabs models (`--model elevenlabs/eleven-v4`, or `voice.model`
in reel.yaml) return the audio and the word timings in one call and need no alignment; voice names
differ between the two families. Whisper (`scripts/transcribe.py`) remains only for timing a recorded
human voice.

With `GEMINI_API_KEY` in `.env`, a Gemini voice is made on Google's own API instead
(`src/lib/gemini.ts`: `generateContent` on `gemini-3.8-flash-tts`, the script sent word for word and
`voice.instructions` as `speech_metadata.style`). The word timings still come from the Scribe transcript
when `OPENROUTER_API_KEY` is also set. With the Gemini key alone they are estimated from the audio: the
longest pauses become the breaks between phrases and each word gets a share of its phrase in proportion
to its letters, which is good to a few tenths of a second. The free tier allows only a few requests a
minute, and a reel with several voices makes one request per run of same-voice beats. Both routes stay
available: with both keys set the Gemini API is used by default, and `reel vo --provider openrouter`
(or `REEL_TTS_PROVIDER=openrouter` in `.env`) sends the voice through OpenRouter instead;
`--provider gemini` insists on Google's API and fails if its key is missing.

To fix one line and keep the rest of an approved take, `reel vo <slug> --beats b1,b6` re-records only
those beats and splices them in at the pauses (`src/lib/splice.ts`). When a name comes out wrong, mark it
in the beat's `tts` (a sukun where a vowel must not be dropped or added: «پِرایْد») and say how it sounds in
`voice.instructions`. Later beats move, so check the absolute frames in `edit.json` afterwards.

## Images

`reel image` / `reel frames` use OpenRouter's `/images` endpoint. Listed and working model ids on
2026‑12‑04: `bytedance-seed/seedream-5-5` (default; $0.02, up to 10 reference images),
`openai/gpt-image-2.6-sunburst` (top of both public leaderboards; roughly $0.05–0.21),
`google/gemini-nano-banana-2.1` (strong with several characters), `black-forest-labs/flux-3-image-klein`
(cheap drafts), `recraft/recraft-v4.1-flash-v2` (paid; its `:free` variant is no longer listed).

## Music and sound effects

[Lyria 4](LYRIA.md) uses the [Gemini API](https://ai.google.dev/gemini-api/docs/music-generation)
with a paid key, an instrumental prompt and 48 kHz stereo WAV output. For Hala Chi use `--lyria`
on the channel build. The local score remains available without a key. Other supported routes include
the existing OpenRouter Lyria 3 options and licensed files. The compositor plays built-in effects
from `@remotion/sfx` (`"src": "builtin:<name>"`) or local Foley.

## Hunyuan3D 2.1 (image → textured 3D asset)

Image → mesh → PBR textures; needs an NVIDIA GPU with 10–29 GB, so the wrapper
(`.claude/skills/hunyuan3d`) calls the official Hugging Face Space (free ZeroGPU quota; an
`HF_TOKEN` raises it). Open weights stop at 2.1 (June 2025); newer versions are hosted only. Paid
alternatives with current-generation quality: Tripo H3.1/H3.5 and Meshy 7.1 (about $0.30–0.50 per
textured asset, and both rig in the same service). Worth it for a hero character that will be
reused across reels; the free Space is fine for props. The 2.1 licence excludes the EU, UK and
South Korea.

## Rigging (in Blender)

Claude rigs inside Blender through the MCP: Rigify for humanoids and animals (its metarigs include
cat, wolf, horse, bird and shark), an armature built in code for anything else, then automatic
weights. Generated meshes often break automatic weights; weighting a voxel-remeshed copy and
moving the weights over with a Data Transfer modifier gets round that. Free, local, and gives
proper IK/FK controls. UniRig on Replicate was dropped on 2026‑12‑05. If Blender's weighting keeps
failing on a real reel, its authors' successor SkinTokens runs free on a Hugging Face Space
(`VAST-AI/SkinTokens`, ZeroGPU).

## The critic loop (dream-loop pattern, built in as `reel-critic`)

A separate agent compares the render with what the shot must show and returns PASS or FAIL with
fixes; the builder never grades its own work. `reel-critic` judges one contact sheet (first,
middle, last frame with safe-zone guides) against the beat and the style pack's rubric. Image cost
is by area (a 1080×1920 image is about 2,700 tokens), so smaller frames save tokens and tiling
does not.

## Remotion (the edit)

Captions, on-screen text, transitions, VO/music/sfx mixing and the final encode. 4.0.548 is the
latest release (Remotion 5 is not out). The one independent head-to-head found against HyperFrames,
its only serious agent-oriented rival, favoured Remotion. Free for individuals and companies of up
to 3 people.

## Delivery

1080×1920, H.264, SDR BT.709 limited range, AAC 48 kHz is accepted by Instagram, TikTok and
YouTube. −14 LUFS is YouTube's documented behaviour; Instagram and TikTok publish no target, so it
is a reasonable single value, not a rule. Third-party restatements of the platforms' ad templates
put the bottom of the safe area higher than this studio's 1420 px (around 1250 px for Reels); if
captions get covered in the app, change `SAFE` in `src/schema/constants.ts`.
