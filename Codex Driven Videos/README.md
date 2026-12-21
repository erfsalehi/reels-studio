# Codex Driven Videos

Open [Amsterdam Double Take](Amsterdam%20Double%20Take/index.html) in a browser to read the scripts, search by place and play the pilot. Choose **Read scripts 07–14** for the eight new episodes.

| Folder | Contents |
| --- | --- |
| [Scripts](Amsterdam%20Double%20Take/Scripts) | English reading copies, shot directions, covers, captions and sources |
| [Sources](Amsterdam%20Double%20Take/Sources) | Shortcuts to each numbered production folder. Edit the corresponding `reel.yaml` here. |
| [Videos](Amsterdam%20Double%20Take/Videos) | Links to local episode exports, captions, covers and subtitles. The original masters stay under `out/amsterdam-double-take`. |

### Ask Codex

- “Show me the script and facts for Amsterdam 07.”
- “Produce Amsterdam 08 with the illustrated poster look from the tram episode and English narration.”
- “Check the finished Amsterdam 01 and show me its video.”

Codex handles the commands. A request for scripts produces writing and shot directions. A request for a video includes building the location, animation, timing, mix and quality checks. Publication is a separate action.

### Commands

From the repository root, prefix these commands with `npm run videos --`. From this folder, use `node pipeline.mjs`.

| Command | Effect |
| --- | --- |
| `list` | Read the catalogue and distinguish scripts, recordings and video files. |
| `check` or `check 07` | Validate the brief, narration budget, shot fields and source link structure. Codex checks the source content separately. |
| `plan 07` | Show the source file, hook, length, shot count, missing production files and next action. |
| `library` | Rebuild the reading copies and the offline index, then link available media. Generated Markdown edits are replaced. |
| `voice 07` | Display a local narration plan. Only the extra flag `--generate` requests a paid Gemini take. |
| `preview 07` | Run the episode's local alignment, voice checks and stills once its scene and recording exist. |
| `render 07` | Run the episode renderer, mix the audio, check the exported MP4 and update the library. Existing numbered films are protected. |
| `qa 01` | Verify timing, format, audio levels, the opening frame and freezes on an existing film. |

The pilot has its own Three.js set and timing. For new scripts, Codex must create the matching location and movement before rendering. The pipeline reports missing stages instead of substituting the pilot. Keep this folder in the project so its relative links resolve. To share a video elsewhere, copy the actual MP4 from the output folder.
