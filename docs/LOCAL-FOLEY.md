# Local sound effects in Reel Studio

This is the production path for Hala Chi on Apple Silicon. The assistant operates it. Keep the narrator, music and Foley separate. The sound library lives across episodes. All commands below run from the project root.

## Normal production

1. Run `node reel.mjs foley --list`. Each entry includes duration, available model and seed, plus the prompt. Listen to existing takes from `out/foley/<model>/<name>-<seed>.wav` before selecting.
2. If a cue needs another take, add an English prompt to a JSON collection in [scripts/foley](../scripts/foley). Keys are unique across collections. A definition looks like `"click": [2, "One short wooden switch click in a quiet room"]`. Choose 0.5–30 seconds. Keep the name stable and use a new name for a different source.
3. Generate only missing sounds. Review each take at normal listening level. For another variation change the seed. Production on the M1 Pro uses Stable Audio by default. Keep MOSS opt-in because it put high sustained load on this machine and the comparison was stopped.
4. Put the cues in the archived episode YAML and its matching reel. The [waterfall episode](../channels/chetoori/episodes/38-library/reel.yaml) contains a complete example. Use the same episode timing throughout.
5. Check placements, listen to the raw takes and then to the timed audio. Remove distracting sounds and check speech on the rendered file. Avoid duplicating sounds already covered by the ambience.

```sh
node reel.mjs foley --generate paper,stamp --dry-run
node reel.mjs foley --generate paper,stamp
node reel.mjs foley chetoori-38 --dry-run
node reel.mjs foley chetoori-38 --audition
node reel.mjs foley chetoori-38 --preview
node reel.mjs foley chetoori-38
```

`--generate` is the only inference command. It reads pinned local models and never downloads them. It checks the take's metadata and SHA-256 before reuse. Missing or changed files require attention. There is no cloud fallback. The offline mixer does not load MLX. `--audition` writes up to three seconds of each selected take to `audio/audition.wav`, in first-use order. The default mix writes `audio/ambient.wav` and an asset log row. Both outputs are stereo 48 kHz WAV.

Use `--preview` after the edit has been built to listen to the voice, music and timed effects in `audio/mix-preview.wav` without starting Chromium. It expects local 48 kHz WAV files. For an existing render, `REEL_LOW_LOAD=1 node reel.mjs foley chetoori-38 --remix` copies the encoded video stream, replaces just the audio, then runs QA on a separate `.remix.mp4`. Check narration sync and confirm the picture is current before using a remix. Its timing and captions must stay unchanged.

## Cue sheet

```yaml
foley:
  model: stable
  seed: 38
  cues:
    - {sound: cascade, beat: hook, offset: 0, seconds: 8, fade: 0.5, gainDb: -25, lowpass: 3600, pan: 0.2}
    - {sound: stamp, beat: finish, word: 9, offset: -0.25, trim: 0.7, seconds: 0.9, fade: 0.008, gainDb: -15}
```

- `beat` anchors the cue to the first frame of the scene. Optional `word` uses that beat's zero-based word start instead. `offset` adds seconds and can be negative.
- `trim` sets the source start. `seconds` controls playback length. Short sources repeat using an equal-power crossfade. `fade` sets the entry and exit ramps in seconds.
- `gainDb` attenuates a normalized take. `pan` ranges from −1 left to +1 right. `lowpass` is in Hz. The mixer reduces effects under timed speech and clips cues at the last frame.
- `seed` and `model` may be overridden per cue. The preview and mix always use the selected files. Do not select takes by filename alone.

`channels/chetoori/build.mjs` runs the mixer on every build with `foley.cues`, including `--plan`. The edit references the synchronized bed just once and excludes old sound cues. Other channels can use the same command with `{"src":"audio/ambient.wav","at":0,"volume":1}` in the edit's `sfx` array. Existing scripts without a cue sheet retain their earlier audio behavior.

The studio runs in one-worker mode by default. For direct CLI renders use `REEL_LOW_LOAD=1`. Run inference and rendering sequentially. Background rendering can be launched with `nice -n 16 npm run halachi -- prepare ID`. This creates local deliverables. Publishing is separate.

## Dependencies and reuse

The local model folders and takes are excluded from Git. Keep `out/foley` backed up alongside final audio. To restore on another Apple Silicon machine with uv, run `bash scripts/setup-foley.sh stable` once. The installer uses a dedicated Python 3.12 environment. The optional `bash scripts/setup-foley.sh moss` installs the separately pinned MLX implementation and 4-bit checkpoint. This is the only networked setup step.

- [Stable Audio 3 Small SFX MLX](https://huggingface.co/mlx-community/stable-audio-3-small-sfx) powers the default audio generator. Review the [Stability Audio Community License](https://huggingface.co/stabilityai/stable-audio-3-small-sfx/blob/main/LICENSE.md) and its commercial registration and revenue conditions before commercial use. The encoder has [Gemma terms](https://ai.google.dev/gemma/terms).
- [MOSS SoundEffect 2 MLX](https://huggingface.co/mlx-community/MOSS-SoundEffect-v2.0-4bit) uses the [MLX implementation](https://github.com/xocialize/moss-soundeffect-mlx/tree/4e8e3e36d4d9c991d16a3e65a4b7099d406b9ed8). To select it deliberately use `--generate <name> --model moss`.
- Check timing and cue validation with `node --import tsx --test tests/foley.test.ts`. Check the mixer, repeat seams, ducking and file preservation with `.venv/sfx/bin/python scripts/test_mix_foley.py`. Neither test requires inference.
