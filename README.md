# Animation Studio

For **Amsterdam Double Take**, start with [Codex Driven Videos](Codex%20Driven%20Videos/README.md). Run `npm run videos -- list` for current scripts and finished films.

Internal tooling for making short vertical videos (Instagram Reels first; the same file works for
TikTok and Shorts). Claude Code acts as the director and runs the pipeline. The output is a
1080×1920, 30 fps MP4 that has passed a delivery check.

This repo is a toolkit for Claude Code, not a standalone app. Claude does the modelling, rigging,
animation and shot review itself, driving Blender through the Blender MCP; the `reel` CLI only
runs the mechanical steps (gates, timing, compositing, QA). Outside services are used only for
what Claude can't make: the voice, the music, occasional images, and optional image → 3D
(Hunyuan3D, free). 3D shots are rendered locally in Blender (EEVEE).

- `CLAUDE.md`: the rules Claude works by (delivery specs, commands, routes)
- `docs/PIPELINE.md`: the stages and the gate that closes each one

## How it fits together

```
idea ─► reel.yaml ─► voice-over ─► look ─► assets ─► Blender ─► shot review ─► PNG renders ─► Remotion edit ─► QA ─► .mp4
        (beats)      (sets timing)  (you            (reelkit,   (reel-critic,                (captions, VO,
                                    approve)        one scene    ≤ 4 rounds)                  music, sfx)
                                                    per shot)
```

- **One spec per reel.** `reels/<slug>/reel.yaml` is the only hand-written file: the hook, style,
  cast and beats. `vo.txt`, `timing.json`, `style.json` and the captions are generated from it by
  commands. Don't edit them by hand.
- **The voice sets the timing.** The voice-over comes first. Its word timings set the beat lengths,
  the Blender frame ranges and the captions, so they can't drift apart.
- **Looks are style packs.** `styles/<name>/` holds the render preset, caption theme, prompt
  blocks and critic rubric. `cartoon` is the default. A one-off look starts in `custom` and gets
  its own pack once it works (`styles/README.md`).
- **Text is drawn by the compositor.** Captions, titles, logos and numbers are compositor
  overlays. Blender draws text only when it is part of the 3D scene, like a sign or a label on a
  box (`reelkit.text.label`).

## Setup

Requirements: Node 22+, Blender 5.2+ (5.3 is what we test on), ffmpeg, git.

**macOS** (Apple Silicon, needs [Homebrew](https://brew.sh)):

```bash
bash scripts/setup.sh                  # everything
bash scripts/setup.sh --skip-apps      # skip uv/ffmpeg/Blender/add-on, do skills + deps only
bash scripts/setup.sh --with-whisper   # also install Whisper, only needed to time a recorded voice-over
```

**Windows** (PowerShell):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1             # everything
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1 -SkipApps   # skills + deps only
```

The Windows script does not install ffmpeg. Install it yourself first
(`winget install Gyan.FFmpeg`) and make sure it is on `PATH`.

Both scripts can be re-run safely. They:

1. install uv, Blender and the Blender MCP add-on (enabled in your Blender preferences)
2. clone the third-party skill packs (blender-skills, Remotion skills) into `vendor/`
   and copy them into `.claude/skills/` (both git-ignored)
3. create `.venv/` (Python 3.12) for the Hunyuan3D wrapper
4. run `npm ci`
5. create `.env` from `.env.example`

After setup:

1. Add your keys to `.env`. All of them are optional; see the table below.
2. Start Claude Code in this folder and approve the `blender` MCP server.
3. Open Blender only for live look-dev through the MCP. The CLI runs Blender headless and doesn't
   need it open.

| Key | Used for |
|---|---|
| `OPENROUTER_API_KEY` | voice-over with word timings, images, music |
| `GEMINI_API_KEY` | direct Gemini narration and optional [Lyria 4 music](docs/LYRIA.md) |
| `HF_TOKEN` | a larger free Hunyuan3D quota |
| `BLENDER_EXE` | only if Blender isn't on `PATH` or in its default location |

The CLI looks for Blender in this order: `BLENDER_EXE`, then `blender` on `PATH`, then
`/Applications/Blender.app` (macOS) or the newest `C:/Program Files/Blender Foundation/Blender
*/` (Windows).

## Making a reel

The usual way is to ask Claude, for example: *"Make a 25-second reel: a tiny robot discovers
coffee, cartoon style."* The `reel-studio` skill runs the pipeline. It stops once, to have you
approve the look before any shots are rendered.

To drive the steps yourself, run every command from the repo root as `node reel.mjs <command>`.
They run in roughly this order:

```bash
node reel.mjs new robot-coffee --style cartoon      # creates reels/robot-coffee/reel.yaml; edit it
node reel.mjs check robot-coffee                    # brief and beat gates
node reel.mjs vo robot-coffee --dry-run             # show the length budget without paying
node reel.mjs vo robot-coffee                       # voice-over + captions + timing.json
node reel.mjs blender robot-coffee blender/build_scene.py
node reel.mjs review robot-coffee --blend blender/scene.blend --scene shot_01
node reel.mjs shots robot-coffee --blend blender/scene.blend
node reel.mjs render robot-coffee                   # → reels/robot-coffee/out/robot-coffee.mp4 + cover.jpg
```

| Command | Does |
|---|---|
| `new <slug> [--style cartoon]` | Create `reels/<slug>/` with a `reel.yaml` template |
| `halachi tools` | [Hala Chi episode workflow](docs/HALACHI.md) with authoring, preflight, storyboards, resumable builds, review and a verified local handoff |
| `check <slug> [--stage ...]` | Run the gates; prints PASS / FAIL / WARN / SKIP for each |
| `vo <slug>` | Voice-over, captions and `timing.json` in one call |
| `timing <slug>` | Recompute captions and timing from the saved word timings (no API call) |
| `voices` | List the voice ids for the TTS model |
| `image` / `frames <slug>` | One image from a prompt / every job in `frames/jobs.json` |
| `music <slug> [--model lyria-4] [--dry-run]` | [Music bed](docs/LYRIA.md) from the episode prompt or [حالا چی؟](channels/chetoori/channel.md) scene preset |
| `foley --list`, `foley <slug> [--audition]` | [Offline sound effects](docs/LOCAL-FOLEY.md) from the shared MLX library, with timed cues and narration ducking |
| `blender <slug> <script.py>` | Run a script in headless Blender with `reelkit` importable |
| `review <slug> --blend ... --scene shot_01` | Review frames and one contact sheet with safe-zone guides |
| `shots <slug> --blend ...` | Render every `shot_NN` scene to `renders/<shot>/0001.png…` and check the frames |
| `render <slug> [--draft]` | Gates → Remotion → loudness and colour finishing → MP4 + cover → QA |
| `qa <file.mp4>` / `qa --frames <dir>` | Delivery check on any file or PNG sequence |

Exit codes: `0` ok, `1` a gate, QA check or job failed, `2` usage error.

`reels/kit-demo/` is the reference reel: a small cartoon scene on `reelkit`, laid out the way a
reel should be. Use it as the template. The older reels (`butcherbird`, `canada-south`,
`first-look`, `mailbox-offer`, `rise-early`, `pipeline-test`) predate `reel.yaml` and are kept
only for reference.

## What QA checks

`reel render` runs this check at the end. `reel qa` runs it on any file.

| Check | Requirement |
|---|---|
| Size and frame rate | 1080×1920, 30 fps |
| Video | H.264 yuv420p, tagged BT.709 limited range |
| Audio | AAC, 48 kHz |
| Loudness | −14 LUFS ±1, true peak ≤ −1 dBTP |
| Length | 15–45 s, or `length.min_s` / `max_s` from `reel.yaml` |
| Hook | no fade from black in the first second |
| Motion | no frozen picture longer than 2 s |

Captions, on-screen text and key subjects must stay inside the safe zone (x 90–990, y 250–1420,
defined in `src/schema/constants.ts`). The review contact sheet draws this zone so you can check it.

## Repo layout

```
CLAUDE.md                     rules for Claude: specs, commands, routes, working rules
docs/PIPELINE.md              the stages and their gates
docs/COMPOSITOR.md            edit.json reference
docs/TOOLS.md                 which tool or model each stage uses, and why
reel.mjs                      CLI entry (runs src/cli/reel.ts, no build step)
src/schema/                   zod schemas and constants; the source of truth for every file format
src/cli/, src/lib/            the CLI: gates, voice and timing, images, music, render, ffmpeg, QA
src/compositor/               the Remotion edit: shots, layers, transitions, captions, overlays, audio
blender/reelkit/              shared Blender library (see blender/README.md before any Blender work)
blender/tools/                scripts the CLI runs inside Blender (review frames, shot renders)
blender/tests/                reelkit tests, run inside Blender
styles/<pack>/                style packs
templates/reel.yaml           template used by `reel new`
reels/<slug>/                 one folder per reel
tests/                        Node tests for the CLI, schemas, compositor maths and QA
scripts/setup.sh, setup.ps1   one-time setup (macOS / Windows)
.claude/skills/reel-studio    the orchestrating skill; entry point for any reel request
.claude/skills/hunyuan3d      Hunyuan3D 2.1 wrapper (image → textured 3D asset)
.claude/agents/reel-critic    independent reviewer for the shot loop
.mcp.json                     Blender MCP server (pinned version)
```

Git tracks only a reel's spec, scripts and `edit.json`. Renders, audio, images, `.blend` files
and `out/` stay local.

## Working on the studio

```bash
npm run typecheck     # tsc --noEmit
npm test              # Node tests (some call ffmpeg, so it must be installed)
blender -b --factory-startup --python-exit-code 1 \
  --python-expr "import sys; sys.path.insert(0, '$PWD/blender')" \
  --python blender/tests/run_tests.py      # reelkit tests; prints REELKIT_TESTS ran=N failures=F errors=E
```

Run the reelkit tests after any change to `blender/reelkit`. Helpers go in `reelkit`, not in a
reel's own script. Change numbers in place rather than copying a script to a `_v2` file.

Last full run on macOS (M1 Pro, Blender 5.3.0, ffmpeg 9.1, Node 24): all Node and reelkit tests
passed, and `kit-demo` rendered end to end through QA.

## Troubleshooting

- **`Blender not found`**: set `BLENDER_EXE` in `.env` to the full path of the Blender executable.
- **`render` stops at `edit.media … missing: vo`**: run `reel vo <slug>` first. To preview the
  picture without a voice-over, use `--skip-gates`, but the edit still needs
  `audio/captions.json` when `edit.json` points at it.
- **QA fails on BT.709**: the file wasn't made by `reel render`. `render` re-encodes anything
  that isn't already limited-range BT.709 yuv420p.
- **The Blender MCP tools are missing in Claude Code**: open Blender, check that the MCP add-on
  is enabled (Preferences → Add-ons), then restart Claude Code in this folder.

## Costs per reel

Rough list prices, checked 2026-12-04.

| Item | Price |
|---|---|
| Voice-over (ElevenLabs v4 via OpenRouter, with word timings) | about $0.05 for 45 s |
| Music (Lyria 3 clip via OpenRouter) | $0.04 per 30 s |
| [Lyria 4 via Gemini](https://ai.google.dev/gemini-api/docs/models/lyria-4) | $0.10 per request, checked 2026-12-17 |
| Images (Seedream 5.5) | $0.02 each |
| Hunyuan3D 2.1 (Hugging Face Space) | free within the ZeroGPU quota |
| Blender, Remotion, ffmpeg | local |

Every OpenRouter call is logged with its cost to `logs/openrouter_costs.csv`. Claude asks before
making more than 5 paid generations in one go.

Licences to keep in mind:
- **Remotion:** free for individuals and companies of up to 3 people.
- **Hunyuan3D 2.1:** the licence excludes use in the EU, UK and South Korea, and has a 1M-MAU
  clause.
- **Blender MCP:** GPL-3.0 from version 2.4.0.
