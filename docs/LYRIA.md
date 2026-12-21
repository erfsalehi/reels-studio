# Lyria 4 music beds

[Google released Lyria 4 on 15 December 2026](https://ai.google.dev/gemini-api/docs/changelog#12-15-2026).
The [model card](https://ai.google.dev/gemini-api/docs/models/lyria-4) lists paid access at **$0.10 per request**
as of 17 December 2026. Set `GEMINI_API_KEY` in the root `.env` for generation. A preview or a cache hit needs no key.

## Pick a track after narration

For [حالا چی؟](../channels/chetoori/channel.md), the first command shows the music direction, cue times, master path and target length.
The second generates a track on a cache miss. The third rebuilds the edit with the saved take.

```sh
node reel.mjs music chetoori-34 --model lyria-4 --dry-run
node reel.mjs music chetoori-34 --model lyria-4
node channels/chetoori/build.mjs 34 --lyria --plan
```

A full `build.mjs 34 --lyria` or `npm run halachi -- prepare 34 --lyria` may also generate a missing track.
Use the draft's own ID. The studio protects existing video exports. The direct full build can replace an export.
Channel plans, reviews and builds with only the YAML selection require a matching master.
The optional `--voice` flag is a separate paid narration operation.

For other reels, put this block in `reel.yaml`, then use `node reel.mjs music <slug> --dry-run` and
remove `--dry-run` to generate. Set `"music": "audio/lyria-bed.wav"` in the [edit](COMPOSITOR.md#audio).
The Hala Chi build sets this automatically.

```yaml
music:
  mode: generated
  model: lyria-4
  bpm: 98
  prompt: "Muted plucked strings against a brushed drum. Start with two notes. Add a low pulse at 8s. Resolve at 23s. Leave the final line exposed."
```

For a standalone master, choose a length of 45–300 seconds (default 60). The duration is a request to the model.
Remove `--dry-run` to write the untrimmed WAV.

```sh
node reel.mjs music --model lyria-4 --prompt "Delicate setar over a soft tombak pulse" --seconds 60 -o out/idea.wav --dry-run
```

## Choosing a take

- Describe the instruments, pulse, emotion and points where the music changes. Use original musical directions.
  Keep scripts, names of performers, existing song titles, lyrics, Foley and dialogue out of the prompt.
  See [Google's prompting guide](https://ai.google.dev/gemini-api/docs/lyria-prompt-guide).
- The CLI appends instrumental instructions. Listen for stray vocals, an obscured narrator, excess bass,
  a weak entrance or a clipped ending. Check the mix with the real VO, especially on a phone speaker.
- A Hala Chi episode without a custom prompt uses the [scene preset](../channels/chetoori/score.ts).
  A supplied `music.prompt` replaces its directions, including the timed cues. Only the resulting text
  is sent for music generation. This integration does not upload the narration, pictures or reference tracks.
- Prefer final `timing.json`. Without it the CLI uses `length.target_s`. Generating before final timing
  can require another take. The CLI asks for three extra seconds within the model's approximate 45–300 s range.
- The master is saved unchanged as `audio/lyria/<request-hash>.wav`. The fitted copy is stereo 48 kHz PCM.
  FFmpeg trims it to the frame count, targets −19 LUFS and fades the end. A track up to 10% short is gently
  slowed. A larger shortfall stops the edit and keeps the master for review. The final mix still follows delivery QA.
- Identical reel requests reuse the master. Use `--cached-only` for a guaranteed offline refit. Changing the
  direction, BPM or cue times can change the request hash. `--force` orders a fresh paid take and replaces
  that master on success. Save a copy first to keep both. Standalone files also need `--force` to overwrite.
  A timeout may leave billing uncertain. Check usage before manually retrying.
- The cost ledger is `logs/openrouter_costs.csv` (shared across providers). The Lyria entry uses the list-price
  estimate. The episode's `assets.md` records the generated source. Google documents automatic SynthID and
  provenance metadata on originals in its [model card](https://ai.google.dev/gemini-api/docs/models/lyria-4).
  Keep the original file because re-encoding can change file metadata.

## Provider details

`--model lyria-4` and `--model google/lyria-4` select Google's [Interactions API](https://ai.google.dev/gemini-api/docs/music-generation).
The request uses `v1beta/interactions`, revision `2026-05-20`, WAV output and a six-minute timeout.
A failed request has no automatic retry or fallback. This path supports text-to-instrumental generation.
It does not expose seed control, stem editing or uploaded audio. Other models retain the OpenRouter music path,
including the existing `--full` shortcut. A CLI model choice takes precedence over `music.model` in YAML.
