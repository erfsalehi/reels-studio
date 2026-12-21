# Hala Chi production notes

For new episodes or revisions, read [channel.md](channel.md). The assistant owns the production steps. Use the existing CLI and the studio to generate, review and deliver each episode.

Start with `node reel.mjs halachi tools` and [the production command guide](../../docs/HALACHI.md). Use `board FILE` to see framing and Persian titles before paying for audio, then use `prepare ID --through STAGE` to resume work. Keep the existing source and finished export when making a new revision.

- Keep source scripts and finished cuts separate. Preserve approved Persian narration when revising visuals or sound effects. Use Gemini with local timing for requested new narration.
- Use [local Foley](../../docs/LOCAL-FOLEY.md) for sound design. Check `node reel.mjs foley --list` first. Listen to the available takes and enter the chosen sounds as `foley.cues` in the episode script. Add reusable prompts centrally, generate missing takes explicitly and reuse across episodes. Keep paid effects off unless requested.
- On the M1 Pro with 32 GB RAM, use one render worker at low priority. Avoid concurrent model and render jobs. Prefer Stable Audio Small SFX. Keep the heavier MOSS model idle unless specifically selected.
- Use `reel foley <slug> --preview` to check the mix before rendering. If only sound changes after a render, use `--remix` to preserve the encoded video.
- Check shot transitions, moving parts, labels and object contact in rendered frames. Listen to the final MP4 and run the voice audit on every scene. Keep a draft until the user asks to post.
