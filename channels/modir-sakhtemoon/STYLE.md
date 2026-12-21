# مدیر ساختمون تویی — style guide

How every episode of **مدیر ساختمون تویی** looks, sounds, and is built in Three.js (`three` route)
so Episodes 1–10 share one visual world, cast, sound palette, and overlay rhythm.

Four files carry the series look:

| File | Holds |
|---|---|
| [`reel.yaml`](reel.yaml) | Channel template: palette, voices, captions, persistent cast, beat skeleton |
| [`edit.mjs`](edit.mjs) | All overlays (recap, title, clues, speaker chips, A/B/C options), transitions & SFX |
| [`src/three/building.tsx`](../../src/three/building.tsx) | Shared 3D kit: Yas Building facade, lobby desk, elevator hallway, Telegram phone, stamp hand, 4 recurring neighbours |
| [`audio/`](audio/) | Series theme music + shared sound effects (`stamp`, `notif`, `pop`, `whoosh`, `boom`, `ding`, `sting`, `creak`) |

---

## Making an episode, step by step

1. **Script & votes.** Open `channels/modir-sakhtemoon/episodes/NN-*.md`. For Episode 2+, fill in
   the real comment/poll split from Episode N-1 in the `recap` beat (`{votes}` / `{top_option}`).
2. **Create the reel.**
   `node reel.mjs new modir-sakhtemoon-NN --template channels/modir-sakhtemoon/reel.yaml --title "مدیر ساختمون تویی · قسمت N · …"`
   Copy the beats (`vo`, `tts`, `on_screen`, `emphasis`, `cast`, `cuts`) from the episode file.
   Keep beat ids: `recap` *(ep 2+)*, `hook`, `claim`, `title`, `clues`, `side1`, `side2`, `vote`.
3. **Voice & timing.**
   `node reel.mjs check modir-sakhtemoon-NN --stage beats`
   `node reel.mjs vo modir-sakhtemoon-NN`
   Have a Persian speaker listen to `audio/vo.wav` before animating.
4. **Episode overlay map.**
   Run `node channels/modir-sakhtemoon/edit.mjs modir-sakhtemoon-NN --words` to see every word's
   0-based index, write `reels/modir-sakhtemoon-NN/episode.json`, then run
   `node channels/modir-sakhtemoon/edit.mjs modir-sakhtemoon-NN`.
5. **3D shots.**
   Copy `reels/modir-sakhtemoon-01/three/index.tsx` into `reels/modir-sakhtemoon-NN/three/index.tsx`.
   Reuse `<Lobby>`, `<ManagerStamp>`, `<Scales>`, `<YasFacade>`, `<ElevatorHallway>`, `<TelegramPhone>`,
   and the 4 neighbours (`<HajAgha>`, `<Arash>`, `<KhanomSharifi>`, `<Mohandes>`) from `src/three`.
   Only build what is unique to this episode's incident/clues.
   Wrap hero characters/props in `<Subject>` so `--review` verifies subject size and safe-zone fit.
6. **Review & draft.**
   `node reel.mjs three modir-sakhtemoon-NN --review` (inspect every `r1_sheet.png`)
   `node reel.mjs three modir-sakhtemoon-NN --scale 0.5`
   `node reel.mjs render modir-sakhtemoon-NN --draft`
7. **Final render.**
   `node reel.mjs three modir-sakhtemoon-NN`
   `node reel.mjs render modir-sakhtemoon-NN` until `QA PASSED`.
   From Episode 2+, regenerate `out/cover.jpg` from the `hook` beat using the `ffmpeg` command printed by `edit.mjs`.

---

## Look & framing rules

- **Shading:** `setToonLook({ shading: "comic", outline: 1, ink: "#14101A" })` — crisp comic cel look
  matching `ghazi-toei` and `davar-toei`.
- **Palette:** Tehran warm sandstone/cream (`#E8C69A`) & lobby emerald (`#1D6A63`), alert coral (`#E84A3C`),
  Telegram sky blue (`#2AA4E2`), badge yellow (`#FFD23F`), deep ink (`#14101A`).
- **Safe zone:** Everything important stays inside `x: 90–990`, `y: 250–1420`.
  - Captions sit at `y: 1355`, `fontSize: 86`, 3 words per group.
  - Top text/chips occupy `y: 280–620`.
  - Keep characters' feet around screen `y ≈ 1240–1280` (above captions) and heads below `y ≈ 620`
    when vote options or clue titles are on screen.
- **Vote beat (`vote`):** Giant brass `<Scales>` over indigo radial rays with both arguing neighbours
  standing in the pans, tilting as A, B, C pop in above them (`y: 300, 415, 505, 595`).
- **Title beat (`title`):** Cut from the 5-floor Yas Building exterior (with unit windows lighting up)
  to a close-up of your right hand slamming the green **«مدیر ساختمون»** rubber stamp onto the lobby clipboard!
