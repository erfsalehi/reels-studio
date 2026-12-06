# Story files: format and voting rules

Every episode (referee, riddle) and every series (what-if, transformation) has its own story
file. A story file is the step **before** `reel.yaml`: it holds the researched facts, the
narration, what is on screen and the vote. When an episode goes into production, its beats are
copied into `reels/<slug>/reel.yaml` almost one to one (`vo` → `vo`, `screen` → `on_screen`).

```
channels/
  davar-toei/episodes/01-nimkat-roo-khat.md … 36-…      one file per episode
  moamma/episodes/001-….md … 030-….md, s1-….md … s4-…   one file per riddle
  agar/series/01-tabaghe-13.md …                         one file per series, all parts + branches
  30-rooz/series/01-catfish.md …                         one file per series, all episodes + branches
```

## Beat notation

```
### b1 · hook  (≈2 s)
VO: «...»                 narration or dialogue; the speaker is named if it isn't the narrator
SCREEN: ...               what the viewer sees (English, for the animator)
TEXT: «...»               on-screen text drawn by the compositor (Farsi)
```

- Pace: about 2.5 Farsi words per second. A beat longer than ~4 s needs a cut inside it.
- Beat 1 is visual: the impossible thing, already on screen, in the first second.
- Numbers in on-screen text use Persian digits (۰–۹).
- `{A%}`, `{B%}`, `{C%}` are placeholders filled from the real comment/poll count at production.

## The facts block

Every file starts with **Facts**: what in the story is real and where it was checked (the Law
and its wording, a price, a date, a real incident). The story may be fiction, but nothing in it
may be false. If a fact couldn't be verified, it is marked **unverified** and kept out of the
narration until it is.

## How votes change what we make

There are two kinds of vote.

### 1. Answer votes (referee, riddles)

The audience guesses; the answer is fixed. The next episode's first beat shows the real split
and the correct answer. Nothing else depends on the vote, so these episodes can be produced in
any order and batched ahead.

Opening beat of every episode after the first:

```
VO: «قسمت قبل {A%} درصدتون گفتید A. جواب درست…»
```

### 2. Story votes (what-if, transformation)

The audience chooses; the story follows the majority. Writing every path would double the work
with each vote (5 votes = 32 versions), so the series use a **branch-and-merge** shape:

```
 Part 1 ──vote──► Part 2A ─┐
                  Part 2B ─┴─► Part 3 (shared) ──vote──► Part 4A ─┐
                                                         Part 4B ─┴─► … ──► Ending A / Ending B
```

- A vote changes the **opening** of the next part (the consequence, 15–30 s). Then the paths
  merge into a shared middle, so most of each part is written and produced once.
- Each branch leaves a mark that comes back later (an object you kept, someone you trusted), so
  choices feel like they mattered even after the paths merge.
- The finale has one ending per side of the last vote, plus a "secret" detail that only shows up
  if the audience chose a particular way earlier.
- **Production rule:** produce only the branch that won. Both are written in advance, so the next
  part can go out 24–48 h after the vote closes without waiting on writing.
- **Close of vote:** 24 h after posting, counted from comments + the Story poll. A tie, or fewer
  than 30 votes, goes to the branch marked ★ (the one that makes the better next episode).
- The losing branch can be released later as a bonus: «اگه B رو انتخاب کرده بودید…».

## Tone and accuracy rules (all channels)

- Fiction is fine; false facts are not. Laws, prices, dates, places and real incidents are
  checked and cited in the facts block.
- No real living people as characters, no club crests, no real players. Real incidents are cited
  in fact cards only, briefly and accurately.
- No politics, religion or ethnic jokes. Sarcasm goes at choices, situations and objects.
