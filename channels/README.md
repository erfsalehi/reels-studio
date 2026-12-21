# English series

[Amsterdam Double Take](amsterdam-double-take/channel.md) explains the city to its residents through fourteen local facts. Open the [Codex Driven Videos library](../Codex%20Driven%20Videos/Amsterdam%20Double%20Take/index.html) for the pilot and episode scripts.

# Farsi interactive channels

The [چطوری ساختنش؟ series](chetoori/channel.md) uses self-contained Persian cutaway stories. Its shared Three.js sets, characters, narration and build commands are separate from the voting formats below.

Six Instagram/TikTok/Shorts channels in Farsi, modelled on the formats in `Desktop/What if`
(23 reference reels, analysed 2026-12-06). Every channel runs on the same loop:

> **Episode N** shows a situation → ends on a vote card (A / B / C) → **Episode N+1** opens with
> the result and the answer in the first 3–5 s, then starts the next situation.

That chain is the engine: the answer is the reason to come back, the next question is the reason
to stay, and the comment section is where people argue.

| Folder | Channel | Format | Vote |
|---|---|---|---|
| [`davar-toei/`](davar-toei/channel.md) | **داور تویی** — "You're the ref" | Persepolis–Esteghlal derby, odd-but-real Laws of the Game | A/B/C ruling → next episode shows the correct Law |
| [`agar/`](agar/channel.md) | **اگه تو بودی** — "If it were you" | Serialized mysteries in Iranian settings, "you" as the hero | A/B choice → majority writes the next part |
| [`moamma/`](moamma/channel.md) | **یه لحظه فکر کن** — "Think for a second" | Daily riddles and logic puzzles | Comment your answer → answer opens the next episode |
| [`30-rooz/`](30-rooz/channel.md) | **سی روز وقت داری** — "You have 30 days" | Transformation challenges (catfish, Nowruz glow-up, a Pride car before a khastegari) | A/B plan for each day block → sarcastic progress update |
| [`on-moghe/`](on-moghe/channel.md) | **اون موقع چند بود؟** — "How much was it back then?" | Guess an old price, then its history as a to-scale bar race | A/B/C price guess → answer opens the next episode |
| [`ghazi-toei/`](ghazi-toei/channel.md) | **قاضی تویی** — "You're the judge" | A comic crime scene, three exhibits, both sides at the bench | A/B/C verdict → the ruling and its source open the next episode |
| [`modir-sakhtemoon/`](modir-sakhtemoon/channel.md) | **مدیر ساختمون تویی** — "You're the building manager" | Tehran apartment wars in «ساختمون یاس», recurring neighbours, Telegram group & real apartment laws | A/B/C ruling → real audience vote split + law article open the next episode |
| [`more-accounts.md`](more-accounts.md) | Ten more account ideas | Discussion and engagement formats for Iranian users | — |

## Story files (written 2026-12-06)

Every episode and series has its own researched script. Format, the Facts block and the voting
rules (answer votes vs. branch-and-merge story votes) are in [`STORY_FORMAT.md`](STORY_FORMAT.md).

| Channel | Files | What's in each |
|---|---|---|
| داور تویی | [`davar-toei/episodes/`](davar-toei/episodes/) · 36 episodes | Law paraphrase (IFAB 2026/27) + a verified real case, beat script, vote card, and the verdict that opens the next episode |
| یه لحظه فکر کن | [`moamma/episodes/`](moamma/episodes/) · riddles 001–030 + story riddles s1–s4 | Facts/check, hook, setup, question, trap, answer that opens the next riddle |
| اگه تو بودی | [`agar/series/`](agar/series/) · 6 series | Facts, the hidden truth, branch map, every part with both branch openings, ★ default branch, both endings |
| سی روز وقت داری | [`30-rooz/series/`](30-rooz/series/) · 5 series | Facts (1405 prices, health line), branch map, every episode with both openings, endings and vote-dependent lines |
| اون موقع چند بود؟ | [`on-moghe/episodes/`](on-moghe/episodes/) · episodes 1–2 | Sourced price table, beat script, and the answer that opens the next episode |
| قاضی تویی | [`ghazi-toei/episodes/`](ghazi-toei/episodes/) · episode 1 | Sourced facts, beat script, and the ruling that opens the next episode. **A lawyer checks every ruling before posting** |
| مدیر ساختمون تویی | [`modir-sakhtemoon/episodes/`](modir-sakhtemoon/episodes/) · episodes 1–10 | Verified *قانون تملک آپارتمان‌ها* facts, recurring neighbours, beat script, A/B/C vote and real-vote recap opener. **Lawyer review before posting** |

Prices in the story files were checked on 15 Azar 1405. Before producing an episode that says
a price aloud, re-check it, because the facts tables name their sources. Where a story file and the outline in
a `channel.md` disagree, the story file wins.

---

## What the reference reels actually do

From the 23 videos (all English, all 1080×1920, 22 s – 163 s, most 50–110 s):

| Genre | Videos | Template |
|---|---|---|
| Interactive "what if" story | v9 v10 v11 v12 v13 v15 v16 v18 v19 v20 v22 v23 v24 v25 v26 v27 | second-person premise in frame 1 → ticking HUD + drip-fed rules/clues → A/B (or 1/2, A–D) card, "majority writes Part 2" |
| Offer-escalation dilemma | v7 v14 v17 | you hold an item, a hanging "TOP OFFER" sign keeps climbing, a countdown runs → "take the money / keep it" |
| Referee POV | v28 | "POV: you're the referee", recap of last verdict with the Law number, numbered replay with drawn ball path, VAR in your ear → A/B with the scoreline each choice produces + % bar |
| Riddle | v21 v29 | social-proof hook ("I asked 10 friends, 9 got it wrong") → minimal motion-graphic setup → countdown ring → "most people say X, are you sure?" |
| Glow-up | v8 | gross start state, HUD "DAYS LEFT 30 / GLOW-UP 0%", romantic stake, fake phone UI, split-screen vote with two joke captions |

**Tricks worth copying (all of them are compositor work, i.e. cheap):**

- A **persistent top HUD with ticking numbers** — days left, money, suspicion %, population,
  clock. Every story reel has one. It makes stakes readable without narration.
- **Countdown timers** (deadline, landing, draw, circular ring on riddles).
- **Choice cards** in two contrasting colours, each with a one-line consequence or joke under it,
  plus "کامنت کن A یا B". Black or flat background so the card reads instantly.
- **Recap card** at the start ("قسمت قبل… / رأی شما: ۶۲٪ A / جواب درست: …").
- **Fake UI inserts**: phone lock screen, Telegram/WhatsApp-style chat, bank app SMS, news ticker,
  CCTV frame. In Farsi this means Persian-digit timestamps and RTL bubbles.
- **Stamps and markers**: red circle, red X on a ball path, dashed trajectory, "RULE #1" tags.
- **Captions** in 1–4 word chunks, mid-frame (not bottom), one keyword in the accent colour.
- **Series branding** pill at the top: "قسمت ۳", "شب ۱ از ۷", "معما #۰۰۵".
- **Real-world credibility card** (v12 cites a court case, v28 cites "Law 5"). For the referee
  channel this is the whole point: every verdict shows the Law number.
- **Cross-account collab** (v12: "two cousins, two votes" across two accounts). Our four channels
  can do this with each other.

**What not to copy:** v14 labels its bidders with real people, including deliberately offensive
ones (Hitler, Epstein…). Don't do that. Keep every character fictional.

---

## Production recipe in this studio

| Channel | Best route | Why | Typical length |
|---|---|---|---|
| داور تویی | `blender` (toon) for the pitch, `code` for HUD, replay lines, cards | Build the stadium, two kits and a referee POV rig **once**; every episode is new blocking + camera on the same set | 35–50 s |
| اگه تو بودی | `layers` (generated plates + cut-out characters) + `code` HUD | Many locations per series; plates are cheap, characters stay consistent as cut-outs | 50–90 s |
| یه لحظه فکر کن | `three` (comic look) + `code` text | The room, the bulb host, the countdown and the text layout are shared; a riddle adds only its own props. Steps in [`moamma/channel.md`](moamma/channel.md) | 25–40 s |
| سی روز وقت داری | `blender` toon with **shape keys** for the body/face change, or `layers` | A transformation is literally a slider from 0 % to 100 %; shape keys make each day's look exact and repeatable | 45–70 s |
| اون موقع چند بود؟ | `three` (comic look) + `code` text | The set, text layout and sounds are shared; each episode is a new thing and new prices. Follow [`on-moghe/STYLE.md`](on-moghe/STYLE.md) | 40–50 s |
| قاضی تویی | `three` (comic look) + `code` text | The courtroom, scales, gavel and crime-scene kit are in `src/three` (`court.tsx`, `crime.tsx`); each episode is a new scene and two new people | 40–45 s |
| مدیر ساختمون تویی | `three` (comic look) + `code` text | Shared Yas Building facade, lobby desk, elevator hallway, Telegram phone, manager stamp and 4 recurring neighbours live in `src/three/building.tsx` | 38–46 s |

Notes:

- Set `length.max_s` in each `reel.yaml` (story reels run past the 45 s default; the references
  average ~80 s). Keep the hook readable in the first second as always.
- Farsi captions: the compositor already ships **Vazirmatn** and RTL handling
  (`src/compositor/fonts.ts`, `Captions.tsx`). Use Persian digits (۰–۹) in HUDs.
- Voice: test Farsi TTS with `node reel.mjs vo <slug> --dry-run` on the first episode of each
  channel before committing to a voice. Once a channel has its voices, keep them in a channel
  template (`channels/<channel>/reel.yaml`, used with `reel new --template`); داور تویی and اون موقع چند بود؟ have one.
  If the TTS model's Persian is weak, record the VO (`voice.source: recorded`) — word timings then come from `audio/vo_words.json`.
- **Club names, not club marks.** Say "پرسپولیس" and "استقلال", use red and blue kits, but no
  crests, sponsor logos or real players' names or faces. Fictional players only.
- Vote plumbing: the card asks for a comment (A/B/C); pin a comment with the options; repost the
  reel to Stories with a poll sticker; the next episode's recap shows the real split.
- Cadence to start: referee 3/week, what-if 3/week (one series at a time), riddles daily,
  transformation 2/week. Batch-produce 6–10 episodes before launching each channel so the chain
  never breaks.

## Order to build

1. **یه لحظه فکر کن** first — `code` route only, proves the Farsi caption/TTS path in a day.
2. **داور تویی** — build the reusable stadium set once (`reelkit`), then episodes are cheap.
3. **سی روز وقت داری** — one character rig with shape keys.
4. **اگه تو بودی** — needs the most writing per episode; start with the series that has the
   strongest Iranian hook (طبقه ۱۳ or the car lottery, which names no carmaker).
