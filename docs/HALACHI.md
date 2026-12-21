# Hala Chi production tools

The assistant runs these tools from the REEL root. The user can describe a scene, request a revision, ask for a preview or authorize a post in ordinary Persian. A short story review ends with the review. A full production request ends with a checked draft unless publication was requested too.

## Find the right episode

```sh
node reel.mjs halachi tools
node reel.mjs halachi list
node reel.mjs halachi brief idea5
node reel.mjs halachi inspect 38
```

The same commands work via `npm run --silent halachi --`. Keep using `npm run halachi` to open the existing studio server. The tool manifest includes stage names, available sets, actors, motions, prop types and helper commands. Tool results use JSON, and progress during a build goes to stderr. `list` reads the local inventory. Instagram activity outside this studio can make the saved history stale. Check the live profile before publication.

## Author, check and visualize

```sh
node reel.mjs halachi template 39 > /private/tmp/halachi-story.json
node reel.mjs halachi check /private/tmp/halachi-story.json
nice -n 16 node reel.mjs halachi board /private/tmp/halachi-story.json
node reel.mjs halachi save /private/tmp/halachi-story.json
```

Use the available ID returned by `list`. Here 39 is illustrative. Fill the returned draft before checking it. Commands reading a draft accept JSON or YAML and accept `-` for stdin.

- Write `spec.title`, `logline`, the first visible action in `hook`, `payoff`, research links in `sources`, and the spoken and visual beats. Confirm specialized facts independently. The tool checks structure and timing, while the assistant judges story quality. Aim for a question within four seconds, an escalating problem, and a closing image that answers the opening. The target length is a pacing suggestion.
- Each beat has a unique ID, `vo`, `on_screen`, `route: three`, short `label` and `detail`, camera keys and optional `blocking` and `items`. For the generic workshop, the shot must contain an actor or a prop. Other scenes have their own beat contracts. Start from the corresponding episode using `template NEW --from OLD` for those scenes.
- Camera keys are `[progress, centerX, centerY, width]`, with strictly increasing progress from 0 to 1. World Y increases upward. The ground is at 0. For the workshop use `blocking` for actors, and `items` for reusable animated props. Each item takes `kind`, `x`, `y`, optional `size`, `flip`, `turns`, `variant`, `to: [x,y]` and word limits. `fromWord` is inclusive and `untilWord` is exclusive. Word indices are zero-based. Omit the end to stay visible through the last frame. A new physical mechanism can require a custom Three.js implementation. Register it in `src/three/chetoori/places.ts`.
- `caption_ends` optionally groups the words for legible Persian phrases. These are one-based cumulative word counts, ending at the beat's word count. Add the [local Foley sheet](LOCAL-FOLEY.md) to `spec.foley` when needed. The report lists any missing local sounds.
- Set `post.title` to one or two lines, `post.prompt` to the cover question and `post.copy` to the exact Persian caption. `post.image` is `[beatId, progress, x, y, width]`. Optional `coverTitle` overrides just the artwork title.
- `board` uses estimated timing, the real Three.js staging and Persian overlays. It writes the sheet under `out/chetoori/.halachi/boards` without creating an episode, recording speech, or generating audio. Inspect the sheet and refine before spending.
- `save` archives the validated recipe and post. To update an unfinished script, use `template ID --from ID` with its version field intact. A finished film gets a new ID. `template NEW --from OLD` offers `reuse_voice_from` when a recording exists. Keep it when the spoken beats and voice settings are unchanged. Remove it when changing the narration. Independent workspace edits are protected.

## Make a draft and resume safely

```sh
node reel.mjs halachi prepare 39 --through workspace
node reel.mjs halachi inspect 39
node reel.mjs halachi prepare 39 --through listen
nice -n 16 node reel.mjs halachi prepare 39 --through preview
nice -n 16 node reel.mjs halachi prepare 39
node reel.mjs halachi review 39
node reel.mjs halachi review 39 --beat finish
```

`--through` includes all prerequisites up to and including the named stage. Reissue the command to continue. Without flags, no paid requests are started. Only add `--voice` for authorized Gemini TTS on a missing take and `--lyria` for authorized [Lyria 4](LYRIA.md) generation on a cache miss. An interrupted paid request requires a usage check before explicitly using `--retry` together with the corresponding flag. The agent should listen to the voice and check timings, even when automatic checks pass.

| Stage | What to inspect |
|---|---|
| story, workspace | Script budget, active scene, cover and source agreement |
| voice, timing | Reused or newly recorded audio, word times, shot timing, caption match |
| music, edit, sound | Local score or Lyria bed, camera plan, overlays, beat sounds |
| foley, listen | Offline cue mix and voice/music preview for recipes with a Foley sheet |
| preview, shots | Actual timed contact sheet and per-shot full-size frame sequences |
| render, cover | Media gates, MP4, video QA, portrait artwork |
| audit, package | Match voice against every rendered beat and verify the delivered MP4, cover, SRT, copy, script and manifest |

Use `anchors ID` on a take with explicit caption groups to export editable phrase starts plus the end of each beat. Compare against the WAV, then use `anchors ID --apply FILE` and `prepare ID --through timing`. The file is bound to the exact recording. Keep pre-existing recordings when the timing needs repair.

Progress is saved in `out/chetoori/.halachi/builds`. A changed shot can render on its own when the timing and shared art are unchanged. Changing timing or shared rendering code can invalidate multiple shots. An existing export is protected. A previous film without checkpoints can be inspected or used as a revision source. For audio-only work use `reel foley SLUG --remix` and review the separate output.

## Authorized Instagram handoff

The local studio never clicks Share. Verify the specific account, draft, caption, cover and user request. Review the final MP4 before starting. Use the existing studio to edit a queued caption before approval. The following actions require the corresponding user intent.

- `handoff ID --account halachi.farsi --confirm` approves one local draft. For an explicitly requested schedule add `--when` and an ISO timestamp with time zone. A due item still requires an active publisher.
- `claim ID` retrieves one approved package, including its lease. `verify ID LEASE` checks the saved hashes immediately before upload. Use the returned copy for a single authorized post. Check the account, cover, portrait framing and sound.
- Confirm the matching caption and live URL, then use `posted ID LEASE URL`. If the result is uncertain, use `issue ID LEASE "reason"` and check for a live post before another attempt. The `handoff` tool does not authorize retries by itself.
- `stats ID FILE` saves observed values for views, likes, comments, saves, shares and follows. Omit unavailable fields. Never substitute a prediction for a measured number.

The project skill source is [halachi-studio](../channels/chetoori/halachi-studio/SKILL.md). The machine has a copy in its Codex skills folder. The isolated test uses a stub for expensive rendering and no live account. Run it with `node --import tsx --test tests/halachi.test.ts`.
