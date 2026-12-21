# Compositor (Remotion)

The final edit for every reel: shots + transitions + overlays + captions + voice-over, music and sound
effects → 1080×1920, 30 fps, H.264. Code lives in `src/compositor/`; the composition id is `Reel`.

Render with `node reel.mjs render <slug>`. It links `reels/<slug>` into a temporary public folder, resolves `beat`
lengths from `timing.json` and inlines the captions file, then runs Remotion. Remotion's output is
already delivery spec (see *Output* below). Preview interactively with `npm run studio` (built-in
preview props in `src/compositor/Root.tsx`).

**Source of truth:** `src/schema/edit.ts` (zod). `EditFile` is `edit.json` on disk; `EditProps` is
what the composition receives. The composition parses its props with `EditProps` in
`calculateMetadata`, so a bad edit fails the render with a list of the offending fields.
All paths are relative to the reel folder; all frame counts are at 30 fps. Safe zone and size
constants are in `src/schema/constants.ts` (`SAFE` = x 90–990, y 250–1420).

## `reels/<slug>/edit.json`

```jsonc
{
  "shots": [
    // PNG sequence: renders/shot_01/0001.png, 0002.png, … (startNumber, digits optional)
    { "type": "frames", "src": "renders/shot_01", "beat": "hook", "punch": true },
    // Video clip, always muted
    { "type": "video", "src": "renders/shot_02.mp4", "frames": 90, "trimStartFrames": 0,
      "transition": { "type": "whip", "frames": 8 } },
    // Still with a slow 10% push-in
    { "type": "image", "src": "frames/target_03.png", "frames": 60, "zoom": 1.1,
      "transition": { "type": "fade", "frames": 12 } },
    // 2.5D cut-out shot: background plate + layers, camera moves from → to
    { "type": "layers", "frames": 81, "bg": "frames/bg_street.png",
      "camera": { "from": { "x": 540, "y": 960, "scale": 1 }, "to": { "x": 540, "y": 1000, "scale": 1.05 } },
      "layers": [
        { "src": "assets/cutouts/maya.png", "x": 525, "y": 1500, "height": 860,
          "to": { "y": 1580, "height": 1120 }, "motion": "walk", "shadow": 330 },
        { "kind": "label", "text": "Maya", "x": 540, "y": 700, "at": 10 }
      ] },
    // Title/CTA card
    { "type": "color", "color": "#111111", "text": "Follow for part 2", "frames": 60 }
  ],
  "vo": "audio/vo.wav", "voVolume": 1, "voStartFrame": 0,
  "music": "audio/music.wav", "musicVolume": 0.25, "musicDuck": 0.45,
  "sfx": [ { "src": "builtin:whoosh", "at": 88 }, { "src": "audio/sfx/hit.wav", "at": 120, "volume": 0.8 } ],
  "captions": "audio/captions.json",
  "caption": { "style": "kinetic", "y": 1240, "fontSize": 92, "maxLines": 2, "font": "Montserrat",
               "wordsPerGroup": 3, "emphasisColor": "#FFD23F" },
  "emphasis": ["killer.", "studio"],
  "overlays": [
    { "type": "text", "text": "Big news", "from": 0, "frames": 40, "uppercase": true, "animate": "slam" },
    { "type": "text", "text": "از تو حرکت، از خدا برکت", "from": 95, "frames": 70,
      "font": "Noto Nastaliq Urdu", "direction": "rtl", "animate": "pop" },
    { "type": "bid", "from": 132, "frames": 54, "value": 1000000, "countFrames": 16, "exitFrames": 6 }
  ]
}
```

### Shots

Every shot has `frames` (or, on disk, `beat`: one beat id or a list, filled from `timing.json`),
`zoom` (push-in end scale, 1–2), `punch` (scale-in over the first 6 frames) and `transition`.
Types: `frames`, `video`, `image`, `color` (`text`, `textColor`), `layers`.

`layers` shots film a 1080×1920 stage. Image layers are placed by their bottom centre (`x`, `y`) at
`height` px; `to` + `moveFrames` animate position/height; `motion` = `walk` (`stepFrames`) / `idle` /
`sway` / `none`; `shadow` = contact-shadow width; `pops` = shot-local frames for a squash bounce;
`lean` = `{ at, deg }`; `flip`; `brightness`. Label layers (`kind: "label"`) are speech-tag badges
that pop in at shot-local frame `at`. The camera is clamped so the plate always covers the frame.

### Transitions

`transition: { type, frames }` on the incoming shot (`frames` 1–30, default 8). The timeline never
changes length: for `frames` frames after the cut the previous shot stays underneath, frozen on its
last frame, while the new shot animates in. Types: `cut` (same as no transition), `fade`,
`slide-left|right|up|down` (direction the incoming shot moves; `slide-left` enters from the right),
`zoom` (scales up from 60% while the old frame pushes in), `whip` (both frames rush left with a
horizontal motion blur). A transition on the first shot is ignored.

### Overlays (global frames, drawn above shots and below captions)

- `text`: centred at (`x`, `y`), default the middle of the safe zone; wraps and shrinks to fit
  `width` (default and maximum: the safe width) in up to 3 lines, and is kept inside the safe zone.
  `fontSize` (default 120), `font`, `color`, `strokeColor` (outline + shadow match the captions),
  `align`, `direction: "rtl"` for Persian/Arabic, `uppercase` (Latin faces only),
  `animate`: `slam` (default; drops in from 2.4× and overshoots), `pop` (spring), `fade` (in and out), `none`.
  A `\n` in `text` forces a line break.
- `bid`: game-show counter; `label`, `value`, `fromValue`, `countFrames`, `exitFrames`, `x`, `y`.
- `tag`: pill-with-pointer callout ("YOUR MAILBOX") that springs up from its tip; `text`, `x`, `y`
  (where the tip lands, e.g. the top of a prop in a rendered shot), `color` (default `#D8402F`),
  `fontSize` (default 64), `exitFrames`. Use it to point at something in a `frames` shot.

Broadcast graphics, drawn in the comic look (flat colour, ink outline, hard offset shadow). They share
`font` (default Vazirmatn), `direction` (default `rtl`; numbers are then written in Persian digits) and
`exitFrames`. Each shrinks to stay inside the safe width. Use these instead of a `text` overlay for a
score, a badge, a list or a vote.

- `scorebug`: `home` and `away` (`{ name, score, color }`, default red and blue), optional `clock`
  ("۹۰+۲") on a tab under the score; `x` (centre), `y` (top; default the top of the safe zone),
  `fontSize` (default 46). In `rtl` the home team is on the right. It drops in from above.
- `chip`: a pill badge ("بازپخش", "VAR", "LIVE"); `text`, `x`/`y` with `anchor` (`left`, `center`,
  `right`), `color` (default ink), `textColor`, `dot` (colour of a pulsing record dot), `fontSize`
  (default 48). A Latin label suits `font: "Bangers"` with `direction: "ltr"`.
- `steps`: a numbered list; `items` (`{ text, at, color }`, `at` = frames after `from` when the row
  pops in), `y` (top of the first row, default 400), `align` (`start` = the reading side, or
  `center`), `fontSize` (default 54).
- `choices`: the vote card; `question`, `options` (`{ key, text, at, color }`, 1–5 of them, `key` is
  the letter on the badge), `top`/`bottom` (default 290 and 1160, clear of the caption band),
  `fontSize` (default 58; all cards share one size and shrink together so each fits in two lines),
  `keyFont` (default Bangers). Cards slide in from the reading side; once all have landed the badges
  pulse in turn.

### Captions

`captions` is the word list (`{ text, start, end }` in seconds on the global timeline). Styles:
`kinetic` (groups of `wordsPerGroup`, upper-case, the spoken word lit and lifted), `subtitle` (up to
7 words, 60% size, calm), `none`. Groups also break on `. ! ? ,` and on pauses over 0.35 s.
Each group is measured with the loaded font; if it does not fit the safe width in `maxLines` lines
(1–3, default 2) its font size is reduced until it does. The block is centred on `y` but clamped so it
stays between y 250 and 1420. `emphasis` words are always in `emphasisColor`; they are compared with
`normalizeWord`, so case and punctuation don't matter (`"killer."` matches `Killer`).

### Audio

- `vo` starts at global frame `voStartFrame` (default 0). Caption times are already global and are
  not shifted.
- `music` plays from frame 0 at `musicVolume`, ducked to `musicDuck × musicVolume` while words are
  spoken: words closer than 0.35 s form one speaking interval; the music ramps down over 4 frames
  before speech and back up over 10 frames after it.
- For [Lyria 4](LYRIA.md), use `"music": "audio/lyria-bed.wav"`. Keep `vo` and `sfx` separate for ducking.
  Run `reel music <slug> --model lyria-4 --cached-only` to refit a matching master after timing changes.
- `sfx`: `{ src, at, volume, optional }`. A file `audio/sfx/x.wav` plays its generated version
  `audio/sfx/eleven/x.wav` when `reel sfx` has made one; `"optional": true` leaves the sound out
  when neither file exists (a sound only the generated set has). `src` is a file in the reel folder or `builtin:<name>` from
  `@remotion/sfx` (hosted files, fetched at render time), e.g. `whoosh`, `whip`, `ding`, `vine-boom`,
  `page-turn`, `record-scratch`, `mouse-click`, `shutter-modern`. An unknown name fails the render
  and lists every valid one.

Loudness normalisation (−14 LUFS, true-peak limit) happens after Remotion, in `reel render`.

### Fonts

`src/compositor/fonts.ts` loads fonts from Google Fonts via `@remotion/google-fonts` (only the
weight and subsets used), so every machine renders the same glyphs. Names for `caption.font` and
text overlay `font`: `Montserrat` (default, 900), `Bangers` (cartoon display), `Baloo 2` (800,
rounded cartoon), `Vazirmatn` (900, Persian/Arabic sans), `Noto Nastaliq Urdu` (700, Nastaliq for
Persian proverbs). Unknown names fall back to Montserrat with a warning. Text is measured only after
the font has loaded. Rendering needs network access for fonts and builtin sound effects.

## Output

`remotion.config.ts` makes Remotion's own file the delivery video stream: frames captured as PNG
(lossless), H.264 High, `yuv420p`, `crf 16`, x264 preset `slow`, colour space `bt709` (converted and
tagged: `color_range=tv`, `colorspace/primaries/transfer=bt709`). Audio is AAC 48 kHz. The video
stream can be copied untouched in later steps.

## Extending

New looks go in `src/compositor/` as components; keep maths in React-free modules
(`captions-layout.ts`, `transitions.ts`, `ducking.ts`, `sfx.ts`) with tests in
`tests/compositor-*.test.ts` (`npx tsx --test "tests/compositor-*.test.ts"`). A new edit field
starts in `src/schema/edit.ts`. Run `npx tsc --noEmit` after changes. Load the
`remotion-best-practices` skill before editing. Remotion is free for individuals and companies of up
to 3 people; larger teams need a company licence (`remotion-license` skill).
