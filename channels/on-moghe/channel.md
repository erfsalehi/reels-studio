# اون موقع چند بود؟ — "How much was it back then?"

**Premise.** Guess what an everyday Iranian thing cost in a given year. The viewer gets three
options and a 3-second countdown, then the answer, then the whole price history as a bar race with
bars drawn **to scale**. The episode closes on a new question whose answer opens the next one.

Handle idea: `@on.moghe.chand`

**Making an episode? Start with [`STYLE.md`](STYLE.md)**: the steps, the look, the voice and the sound, all taken from
episode 1. It uses the template [`reel.yaml`](reel.yaml) and the text layout [`edit.mjs`](edit.mjs).

## Episode template (45–50 s)

| Beat | On screen |
|---|---|
| **Last answer** (from ep 2) | «جواب قسمت قبل: …», with the vote split, ≤ 4 s |
| **Hook** | The thing itself with today's price, in the first second |
| **Rewind** | Back to the year of the question; the thing is new again |
| **Options + countdown** | Three options, 3-2-1 |
| **Answer** | The right option lights up |
| **Bar race** | Six columns (the answer and five later prices, all sourced), one linear scale, the thing riding each bar |
| **Payoff** | The change shown as things, not percent («صد تا پراید») |
| **Next question** | A/B/C card, answer in the next episode |

## Rules

- Facts and sources only. **No commentary on causes**: no politics, sanctions, officials or wages.
- Every price has a year **and a kind** (factory, market, asking price, new or used) in the Facts
  block. The narration says «حدود» when the source is a listing or a range.
- The bar race is linear. Never a log scale or a trimmed axis.
- "Today" prices are re-checked on the day the episode is produced, and the episode names the month.
- When sources disagree, use the figure most of them give and keep the disputed one out of the options.
- No carmaker badges, brand logos or real shops.

## Episodes

| # | Thing | Closing question |
|---|---|---|
| 1 | [پراید](episodes/01-pride.md): end of 1390 → Azar 1405 | What was the first Pride in 1372? |
| 2 | [یه شونه تخم‌مرغ](episodes/02-tokhmemorgh.md): Khordad 1390 → Azar 1405 | What was a cinema ticket in 1370? |
