# Hala Chi script bugs

Reviewed 2026-12-20. Covers every unpublished episode: 13 finished cuts and 19 scripts. The four outlines in [iran-ancient.md](iran-ancient.md) have no full script to review yet.

**How it was checked:** all scripts read in full. The 13 finished cuts pass the technical audit (picture, voice match, captions, cover), so everything here is a story or wording bug. Frames were sampled from 05, 27, 35, 36 and 39 only. Nobody has listened to the audio for this review.

**Voice column:** "Re-record" means the narration changes, so that beat needs a new take and new timing. Suggested Persian lines are drafts.

## Status: scripts fixed 2026-12-20

Only the scripts changed. No new voice, animation or render exists yet. A finished cut keeps its number and files, so each rewrite has a new ID. Unbuilt scripts were fixed in place.

| Old | New | Script change | Beats to record | Still to do in the scene |
|---|---|---|---|---|
| 35 | [42](episodes/42-bazaarLift/reel.yaml) | Melon rinds in the fruit basket pull the empty tank back up | hook, garden, finish. `tank` only loses «توی کابین», cut from the old take | Animate the return trip inside the 1.6 s silent hold after `garden`: empty fruit basket, big heap of rinds, light tank, no goats yet. In `lift-market.ts` move the price cues from words 8 and 13 to 1 and 4, the strike-through from 4 to 3 and the stamp from 7 to 5. Keep 35 unchanged |
| 38 | [43](episodes/43-waterLibrary/reel.yaml) | `gutter` removed. The glass traps the damp, the waterfall keeps readers out, and one wheel solves both. The opening shows the book at the hatch above the falls | all except stamp, finish | `water-library.ts` and `library-water.ts` read the `gutter` beat and stop with an error without it |
| 05 | [44](episodes/44-bagel/reel.yaml) | Shorter opening. The loaf vanishes while Sam looks at the clock | hook | Move the chick's beak on its line |
| 27 | [45](episodes/45-yalda/reel.yaml) | Planted in late summer, pollinated in autumn, picked on Yalda. The fresh stem is now the clue | all | Late-summer set, then autumn outside the glass |
| 04 | [46](episodes/46-cake/reel.yaml) | The dolls go in the box first, then a bucket of water steadies the tray, its weight makes braking hard, and the deadline returns | all except tilt, finish | Add a lidded bucket fixed under the tray |
| 22 | [47](episodes/47-echo/reel.yaml) | The water is for the gardens of the village below. A punched template replaces the sheet music | hook, test, mill, book | Show the lower village and the template |
| 07 | [48](episodes/48-rain/reel.yaml) | Shorter opening | hook | Retime the opening |
| 25 | [49](episodes/49-tideoven/reel.yaml) | Shorter opening, Persian Gulf port in the stage directions | hook | Redesign the port from reference photos |
| 39 | [50](episodes/50-chelle/reel.yaml) | `epic` removed, last line no longer says «چهلم» | finish | Check the join from `sadeh` to `little` |
| 40 | [51](episodes/51-chelle/reel.yaml) | Last line no longer says «چهلم» | finish | None known |

Fixed in place: 06, 08, 11, 12, 13, 17, 23. Episode 08 has a clearer opening but still has no mechanism to discover.

Second pass, 2026-12-20, after independent reviews by Gemini Neon and GPT Astra: 42 to 49, 12, 17 and 23 changed. Both reviewers passed 50 without changes and preferred it to 51.

- 12: the patch of sun is now a strip long enough for the whole train.
- 17: the single kite fails because half the whale never leaves the ground, which leads to the segments.
- 23: the story starts two weeks before the last bell, so the former pupils have time to come.

Third pass on 42, 2026-12-21, after Astra and Neon (8.5/10 each, build after fixes): `tank`, `garden` and `finish` shortened, opening kept.

On hold after the reviews: 06, 11 and 13. Do not build 08 or 51. Episode 13 needs a new opening, because «ازدواج» and «ازدواح» sound too similar.

Not changed: 24, 33 and 36, which are on hold.

Foley offsets in 43 belong to the old take. Set them again after recording.

The lists below describe the original versions.

## Decide before posting

| Episode | Problem | Action |
|---|---|---|
| 40 · از یلدا تا سده | The studio log says it was published, then deleted by the account owner. No link was saved. | Find out why before any repost. |
| 39 · راز شب چله | Shorter version of 40 with the same hook and cover title. | Post 39 or 40, never both. Yalda is the night of Dec 21, 2026. |
| 33 · چاپارهای هخامنشی | Replaced by 37, which is live. | Do not post. |
| 24 · کتابخونهٔ پشت آبشار | Same narration as 38. Episode 38 has the newer sound. | Do not post. Keep 38. |
| 36 · دزدِ آب | Same water clock as 41, which is live. The `count` beat shares a full sentence with 41. | Hold. [rewrite.md](episodes/36-fenjan/rewrite.md) has a different story, but it uses the same clock. |

## Finished cuts

### High

- [ ] **27 · `flower` · wrong season**
  - Line: «زمستون، توی این گلخونه زنبور کجا بود؟ … چند هفته بعد…»
  - Bug: the flowers are pollinated in winter and the fruit is ripe weeks later, on Yalda. Yalda is the last night of autumn.
  - Fix: «توی این سرما، زنبور کجا بود؟»
  - Voice: Re-record.
- [ ] **04 · `swing` → `flip` · wind never solved**
  - Line: «هنوز کنارته که باد می‌زنه!»
  - Bug: the wind only knocks the sugar couple over. Sam removes them, and the cake then crosses as if the wind had stopped.
  - Fix: add a way to steady the tray, or make the dolls the only thing at risk.
  - Voice: Re-record.
- [ ] **36 · `hook`, `extra` · delay is not theft**
  - Line: «این گربه هر شب از باغِ تو آب می‌دزده!»
  - Bug: the cat makes the neighbour's turn longer. Your turn starts late, but nothing says it gets shorter.
  - Fix: say that your turn ends at a fixed time, such as sunrise.
  - Voice: Re-record.

### Medium

- [ ] **39 · `sadeh`, `epic` · detour after the answer**
  - Bug: the question is answered by about 23s. The next 13s cover Sadeh and the Shahnameh, then the story returns to chelle.
  - Fix: cut `epic`, or both beats. Check the join into `little`.
  - Voice: Edit only, if the join sounds clean.
- [ ] **39, 40 · `sadeh`, `finish` · two fortieth seeds**
  - Bug: «دونهٔ چهلم» is first 10 Bahman, then the last night of the small chelle.
  - Fix: in `finish`, say «یه دونه کمه! سام، تو خوردیش؟»
  - Voice: Re-record.
- [ ] **22 · `hook`, `mill` · empty place, working garden**
  - Lines: «اونجا سی ساله کسی زندگی نمی‌کنه!» and «نوبتِ آبِ باغ می‌رسه»
  - Bug: nobody has lived there for 30 years, yet a garden gets its water turn every night.
  - Fix: «نوبتِ آبِ باغ‌های پایین که می‌رسه»
  - Voice: Re-record.
- [ ] **38 · `glass` to `lift` · a list of fixes**
  - Bug: six fixes in a row. The ceiling leak and the hundred steps would exist without the fix before them, so this fails the second test in [story-study.md](story-study.md).
  - Fix: drop `gutter` or `lift`, or make each fix cause the next problem.
  - Voice: Edit or re-record.
- [ ] **25 · whole story · setting**
  - Bug: the port is not recognisably Iranian, which goes against the subject rule in [channel.md](channel.md).
  - Fix: set it in a Persian Gulf port through the buildings, boats and signs.
  - Voice: No change.

### Low

- [ ] **27 · `spring` · ambiguous word.** «بخاری که از زمین میاد» can be heard as "heater". Try «این بخارِ روی زمین، مالِ یه چشمه‌ی آب‌گرمه». Re-record.
- [ ] **27 · `finish` · unclear speakers.** «باباجون» and «باباجان» follow each other closely. Use «بابابزرگ» for the first. Re-record.
- [ ] **35 · `garden` · unexplained reset.** The fruit basket comes down and the empty tank goes up, but nothing says why. Show melon rinds in the descending basket. This also sets up the goat joke. No voice change.
- [ ] **04 · `hook` · forgotten deadline.** «ده دقیقه» never comes back. Mention it in `land`, or remove it. Re-record.
- [ ] **05 · `finish` · unclear speaker.** It is hard to tell who asks «سفارش فردا رو هم همین‌جا می‌گیرین؟». Move the chick's beak on that line. No voice change.

### Slow openings

The newer scripts (36, 39, 40) finish their opening beat in 3–4s. These take 8–10s. The target length is 45–55s.

| Episode | Opening beat | Total |
|---|---|---|
| 22 | 10.3s | 82.8s |
| 27 | 9.8s | 74.6s |
| 04 | 9.1s | 58.0s |
| 35 | 9.1s | 62.3s |
| 38 | 8.4s | 76.1s |
| 25 | 8.2s | 66.3s |
| 07 | 8.1s | 66.9s |
| 05 | 8.0s | 55.7s |

Episode 07 has no other bug.

## Scripts not built yet

All 19 fail the studio check for the same three reasons: no registered Three.js scene, no `detail` text on the beats, and no `post.json`.

Story bugs, all fixable before any recording:

- [x] **13 · `dot` · seam in the wrong place.** The seam crosses a whole row of the pattern, so it cannot sit "between two words". Move it to a blank row: «درز رو می‌بری توی یه ردیفِ خالی، بالای جمله.»
- [x] **06 · `sail`, `finish` · question left open.** «پس آبش کو؟» gets no spoken answer. Say that the town is moving to find the water.
- [x] **11 · `show`, `finish` · indoors or outdoors.** The narration says «سالن», but the ending shows the real moon over the yard wall. Change «سالن» to «حیاط».
- [x] **12 · `return` · mother is home but phones.** «مامان که برمی‌گرده … زنگ می‌زنه». Change it to «صدات می‌زنه», and replace the ringing phone in the stage direction.
- [x] **17 · `hook`, `swim` · time of day.** The whale is promised for «امشب», but `swim` needs light for its shadow on the houses. Set it at sunset, or light the kite.
- [x] **23 · `flake`, `names` · no setup.** Former students appear without an invitation. Add a line in `flake` about sending paper to them. The story is set at the end of Khordad, so release it in June.
- [x] **08 · `hook` · weak fit.** It opens with a general question and has no mechanism to discover. Rework it or drop it.

No story bug found in 09, 10, 14, 16, 18, 19, 20, 21, 29, 30, 31 or 32. Most of the 19 do not have an Iranian subject, so check each one against [channel.md](channel.md) before building.

## Suggested order

1. Settle 39 and 40 before Yalda night.
2. Fix 35, which needs no new voice for the reset bug.
3. Shorten the openings of 05 and 25.
4. Build 32 next. It is about Tehran and suits winter.
