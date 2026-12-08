# اون موقع چند بود؟ — style guide

How to make the next episode look, sound and move like episode 1 (`reels/on-moghe-01`, the Pride, approved
2026-12-07). What an episode is about and the rules for facts are in [`channel.md`](channel.md).

Four files carry the style, so most of it needs no copying by eye:

| File | Holds | Change it when |
|---|---|---|
| [`reel.yaml`](reel.yaml) | Episode template: beats, voice, theme, captions, the buyer | a setting changes for all future episodes |
| [`edit.mjs`](edit.mjs) | Position, size, colour and animation of every text; every sound and transition | the text or sound layout changes |
| [`src/three/priceShow.tsx`](../../src/three/priceShow.tsx) | The 3D set: street, stage, confetti, dust, columns, garage, light, the buyer | a set piece changes |
| [`audio/`](audio/) | The theme (first 60 s) and nine sound effects | never, without a reason: they are the series' sound |

An episode imports these. Changing one changes every episode rendered after it.

---

## Making an episode, step by step

1. **Research and script.** Write `episodes/NN-thing.md` in the shape of [`01-pride.md`](episodes/01-pride.md): the
   Facts table (date, price, *kind* of price, source link), what was not used and why, the script, the next answer.
   Re-check today's price on the day.
2. **Create the reel.**
   `node reel.mjs new on-moghe-NN --template channels/on-moghe/reel.yaml --title "اون موقع چند بود؟ · قسمت N · …"`
   Fill in everything in `[brackets]`. Keep the beat ids.
3. **Voice.** `node reel.mjs check on-moghe-NN --stage beats`, then `node reel.mjs vo on-moghe-NN`. **Have a Persian
   speaker listen** before any animation (see Voice).
4. **Episode data.** Copy `reels/on-moghe-01/episode.json` and replace its text. It points at spoken words by number;
   `node channels/on-moghe/edit.mjs on-moghe-NN --words` lists them.
5. **3D.** Copy `reels/on-moghe-01/three/index.tsx` to the new reel's `three/`. Replace the car with the new thing, then re-aim the cameras
   (see The thing, and Camera). From episode 2 the recap is `shot_01`, so register the others one number later.
6. **Text and sound.** `node channels/on-moghe/edit.mjs on-moghe-NN` writes `edit.json` and copies the sounds in.
7. **Draft.** `node reel.mjs three on-moghe-NN --scale 0.5`, then `node reel.mjs render on-moghe-NN --draft`.
   Half-size frames fail the frame-size check; that is expected. Show the draft and wait for approval.
8. **Final.** `node reel.mjs three on-moghe-NN`, then `node reel.mjs render on-moghe-NN` until it ends in `QA PASSED`.
   With a recap, then run the `ffmpeg` line that step 6 printed: the automatic cover is taken at 0.5 s, which is the recap.

**After every new voice take, run step 6 again, and render the shots again.** Both follow the words.

---

## The shape of an episode

Seven beats, plus the recap from episode 2. The lengths are episode 1's.

| Beat | Length | What happens | Comes in with |
|---|---|---|---|
| `recap` | ≤ 4 s | Last episode's answer: the sheet comes off its covered thing (see below) | – |
| `hook` | 4.6 s | The thing **falls out of the sky** (lands on frame 7) and the price is already on screen. Cut: the buyer grabs his head | – (whip after a recap) |
| `rewind` | 4.9 s | It spins backwards, dusk turns to morning. Cut: it is new, with a red ribbon | whip |
| `options` | 5.4 s | It turns on the stage under A, B, C. Cut: head-on, 3-2-1, a new ray colour for each number | zoom |
| `answer` | 1.4 s | It hops, confetti, green rays | hard cut |
| `bars` | 12.7 s | Six columns, one camera each, then the whole row | slide up |
| `payoff` | 7.3 s | One thing becomes the exact number of things. Cut: all of them from above | whip |
| `next` | 9.9 s | Night garage, something under a sheet, A, B, C. Held 2.2 s after the last word | fade |

Total 46 s and 101 words. **The limit is 50 s.** Episode 2, with a 3.5 s recap and 107 words, runs 41 s. Keep the
whole script, recap included, at about 105 words. `reel check` allows more, because it assumes a faster voice.

**The recap** (approved with episode 2, `Recap` in `reels/on-moghe-02/three/index.tsx`): the night garage of the last episode, its
thing still covered; a real comment's guess is on screen; the sheet flies off on `off`, and the thing hops under confetti on the answer.
One flowing sentence, no full stops, or the voice takes 6 s for it. `episode.json`:

```json
"recap": { "question": "اولین پراید · سال ۱۳۷۲", "guess": { "option": "A", "text": "۷۰۰ هزار", "word": 2 }, "off": 3, "option": "B", "answer": "حدود ۲ میلیون", "word": 7 }
```

`word` numbers are spoken words. `guess` and `votes` (a split, shown under the answer) are optional and **only ever real**: ask the owner
what people commented. Don't say how few comments there were; «یکی‌تون گفت A» is enough.

## Script

- Spoken, colloquial Persian, straight to the viewer: «این پراید»، «حالا برگردیم»، «می‌خریدی».
- Very short sentences. A question, then the number: «قیمتش؟ حدود یک میلیارد تومن!»
- The same phrases return every time: «اون موقع چند بود؟»، «سه… دو… یک…»، «و امروز…»، «حالا سؤال اصلی»،
  «کامنت کن A، B یا C. جواب، قسمت بعد.»
- In the bar race each step is *when, price* and nothing else. «میلیون» can be dropped once it is clear.
- The change is told in things, never in percent: «صد تا پراید». Say the number twice.
- «حدود» whenever the price is a listing or a range. «کارکرده» whenever the thing is used.

## Voice

- Gemini TTS, voice **Puck**, with the direction in `reel.yaml`. "Fast and energetic" matters: without it the same
  script ran 49 s.
- Numbers are written as words in `vo`, and every beat gets a `tts` line with vowel marks.
- **The main risk is the name of the thing.** Episode 1 said «پراد» for «پراید» five times, and no check noticed.
  What fixed it: mark the word («پِرایْد», with a sukun on the ی), and describe its sound in `voice.instructions`
  ("…the English word Pride said in Persian: perāyd, with a clear y glide… Say that name slowly and clearly").
- Re-record only what is wrong: `node reel.mjs vo on-moghe-NN --beats hook,rewind`. The other beats stay as approved.
- Transcription cannot catch this kind of mistake, because it writes the word it expects. A person has to listen.

## Text on screen

`edit.mjs` places all of it; this is what it aims for. Font Vazirmatn, right to left, Persian digits.

| Text | Size | Height (y) | Look |
|---|---|---|---|
| Hook price | 130 | 400 | yellow, slams in at frame 6 |
| What the thing is, with the month of the price | 56 | 320 | white, two lines |
| Exact price, all the zeros | 112 | 500 | yellow, slams on the word |
| Year of the question | 150 | 380 | yellow, slam |
| Options A, B, C | 96 (84 in `next`) | 440, 590, 740 (640, 770, 900) | A blue `#7FD8FF`, B yellow `#FFD23F`, C pink `#FFB0A0`; each pops in on its word |
| 3, 2, 1 | 340 | 580 | white, slam |
| Answer | 124 | 400 | yellow, slam |
| Bar race: year, then price | 72, then 80–116 | 360–605 | year on the cut, price on its word; left of the column for the last three |
| Source line | 30 | 268 | white, through the whole bar race |
| Captions | 88 | 1345 | three words at a time, spoken word yellow |

- **Yellow = the number that matters. White = everything else.**
- An option letter followed by Persian digits needs a right-to-left mark after the letter, or the line reads backwards.
  `edit.mjs` adds it; don't type options into `edit.json`.
- Everything stays inside x 90–990, y 250–1420. The 30 px source line gives a text-size warning. It is accepted.
- The right answer must not always be B. So far: episode 1 B, closing B; episode 2 A, closing C. Options may run from high to low.

## Colour and light

| Place | Colours | Name in `priceShow.tsx` |
|---|---|---|
| Today | late-afternoon orange sky, pink-purple mountains | `TODAY` |
| Back then, bar race, payoff | clear blue morning, snow on the Alborz | `MORNING` |
| Stage | blue rays; yellow, orange, purple for 3, 2, 1; green for the answer | `STAGE`, `COUNT_RAYS`, `ANSWER_RAYS` |
| Columns | teal, green, yellow, orange, deep orange, red | `BAR_COLORS` |
| Next question | indigo garage, warm light through the cloth | `NIGHT`, `Garage` |

Comic toon look: flat colour, hard shadow edges, near-black ink lines (`LOOK`). The ribbon, the buyer's mustard shirt
and the confetti are the only loud colours near the thing. Don't put red behind the red ribbon.

## The thing

The thing is the star: it is in every shot. The car (`src/three/sedan.tsx`) is the model to follow.

- Real size in metres, standing on y = 0, front toward +Z. Build it as a kit file in `src/three/`, not in the reel.
- Chunky and simple, with the two or three details people remember (the Pride: square lamps with orange corners, black
  side strip, boxy cabin). No badge, brand or readable label.
- **Two versions:** *today* (worn, dusty, patched) and *back then* (clean, whiter, with the ribbon). Things that don't
  age, such as bread or a ticket, need another visible difference, such as the older design.
- It behaves like rubber: it squashes when it lands, stretches when it jumps, and wobbles to a stop (`drop`, `wobble`).
- The payoff can show a hundred of it, so merge its parts by colour. Far away, lower its `outline` to about 0.35.
- Keep layers such as glass and stickers 1–2 cm apart. Closer than that, they flicker at a distance.
- Small things (bread, an egg) must be shown far larger than life, or they vanish beside the buyer and the columns.
  The egg tray (`src/three/eggs.tsx`) is as big as the car; on a column it is scaled to 0.6 and the column is 1.9 m deep (`Column d`).
- A flat thing needs a higher camera (about 3 m up on the street, 4 m on the stage) so its top shows.
- Loose parts are worth animating: the eggs jump in their cups on every landing and number (`eggHop`).
- It also needs a shape that reads under the dust sheet. `SedanSheet` fits the car; `DustSheet` takes any side outline (the projector in episode 2).

## Camera

- Lens `fov` 34–38. Something always moves: a slow push in, or a pull back. Every cut changes size or angle clearly.
- **Keep the thing above the captions:** its lowest point at about y 1250 of 1920. To raise it in frame, lower the camera
  `target`. Text needs the space from y 250 to about 700.
- Landings and big numbers shake the camera for a few frames (`shake`).
- The bar-race distances and targets in `Bars` are set for episode 1's heights. With other prices, look at each of the
  five views again: the new column and the one before it, then the whole row with its base above the captions.

## Bar race

- Six columns: the answer, then five later prices, ending today. The code expects exactly six.
- **One linear scale.** The last column is always 20 m tall and the rest follow from `value` in `episode.json`. If the first
  columns come out as thin slabs, that is the point. Never cheat a height.
- Episode 1 worked because the price grew 100 times. With growth under about 10 times the race looks flat: choose an
  earlier year or another thing.

## Payoff

- The count on screen is exact: episode 1 has 100 cars in a ten-by-ten grid, and people will count.
- The number is today's price ÷ the old price, both in plain tomans. Don't say or suggest that it is adjusted for inflation.
- With a small number, stack them: episode 2 lands four trays on four spoken words (`lands`) beside one egg of the same size.
- For another number, change `FIELD` and re-aim the wide camera so the whole field fits between the title and the captions.

## Sound

| When | Sound |
|---|---|
| The thing lands; the biggest numbers | `boom` |
| Today's exact price | `sting` |
| Time runs back | `rewind` |
| The new thing appears; the right answer | `ding` |
| Each option | `pop` |
| 3, 2, 1 | `tick` |
| Each column | `rise`, a little louder every time |
| Things landing in the payoff | `thud` |
| Into the garage | `whoosh` |

The theme is a funky, bouncy game-show groove at 112 bpm. It plays at 0.22 and drops to 45 % of that under the voice.
It was made with `google/lyria-3-pro-preview` from: *"playful retro game show groove, funky bass, hand claps, light
percussion, curious and bouncy, 112 bpm, no vocals"*.

## Mistakes already made once

| What went wrong | What to do |
|---|---|
| Captions covered the cars and the small columns | captions at y 1345, the thing higher in frame |
| The headlight glow turned the grille and the ink lines brown | small glow, bright lamp; no large glow in front of the thing |
| Dust looked like see-through discs | solid puffs that shrink, never fade |
| The rewind streaks cut across the car | keep them above the roof and below the body |
| The grille cut through the ribbon, and the bonnet turned it pink | ribbon 3 cm clear of the nose, one flat colour |
| The buyer looked like a footballer, and his hands missed his head | long trousers; use `onHead` as it is |
| The sheet had jagged shadows, and the thing under it was unreadable | the sheet takes no shadows; three-quarter view with both lights visible |
| The columns seemed to float | dark strip under each base (in `Column`) |
| Two equal humps under the sheet looked like something else | uneven shapes, legs below the hem, the lens outside the cloth |
| The same script ran 39 s in one take and 52 s in another | "very fast… almost no pause between sentences" in `voice.instructions`; record again |

## Before publishing

- [ ] Today's price checked again on the day, and the month on screen is right
- [ ] Every price in the video is in the Facts table with its kind and source
- [ ] A Persian speaker has listened to the whole voice-over, the thing's name above all
- [ ] The number of things in the payoff has been counted
- [ ] `QA PASSED`, and the cover shows the thing and its price
- [ ] The answer to the closing question is in the episode file, with its sources
- [ ] `channel.md` lists the episode and its closing question
