# Compositor (Remotion)

The final edit for every reel: shots + voice-over + music + kinetic captions → 1080×1920 / 30 fps.
You don't run Remotion directly. `python scripts/render_reel.py <slug>` links `reels/<slug>` into
`public/reel`, inlines captions, renders, re-encodes to delivery spec (limited-range yuv420p, BT.709),
normalises audio to −14 LUFS with a true-peak limiter, writes `out/cover.jpg`, and runs QA.

Preview interactively: `npm run studio` (uses the built-in preview props in `src/Root.tsx`).

## `reels/<slug>/edit.json`

All paths are relative to the reel folder.

```jsonc
{
  "shots": [
    // PNG sequence from Blender: renders/shot_01/0001.png, 0002.png, …
    { "type": "frames", "src": "renders/shot_01", "frames": 105, "punch": true },
    // Video clip (muted; audio comes from vo/music)
    { "type": "video", "src": "renders/shot_02.mp4", "frames": 90, "trimStartFrames": 0 },
    // Still with a slow push-in (10%)
    { "type": "image", "src": "frames/target_03.png", "frames": 60, "zoom": 1.1 },
    // Title/CTA card
    { "type": "color", "color": "#111111", "text": "Follow for part 2", "frames": 60 }
  ],
  "vo": "audio/vo.wav",              // optional
  "voVolume": 1,
  "music": "audio/music.mp3",        // optional; must be licensed for the platform
  "musicVolume": 0.25,
  "musicDuck": 0.45,                  // music drops to 45% while VO words play
  "captions": "audio/captions.json",  // from scripts/transcribe.py; or an inline array
  "caption": { "style": "kinetic", "emphasisColor": "#FFD23F", "wordsPerGroup": 3, "y": 1240, "fontSize": 92 },
  "emphasis": ["studio", "pipeline"]  // always shown in the emphasis colour
}
```

Shot options for all types: `frames` (required), `zoom` (push-in end scale, default 1),
`punch` (impact scale-in over the first 6 frames).

Caption styles: `kinetic` (2–4 words, upper-case, active word lit), `subtitle` (up to 7 words, calmer),
`none`. Keep `y` between 250 and 1420 so captions stay clear of platform UI.

## Extending

New looks (transitions, lower-thirds, animated stickers, a talking-head layout like the reference
video) go in `src/` as components. Load the `remotion-best-practices` skill before editing, then run
`npx tsc --noEmit`. Remotion is free for individuals and companies of up to 3 people; larger
teams need a company licence (`remotion-license` skill).
