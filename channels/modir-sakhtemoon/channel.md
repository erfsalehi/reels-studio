# مدیر ساختمون تویی — "You're the building manager"

**Premise.** Every episode drops you into an apartment war inside **«ساختمون یاس»**, a five-floor Tehran
apartment block. Two recurring neighbours bring their fight straight to your lobby desk (and the
building's Telegram group), three numbered clues reveal the catch nobody noticed, and you give the
ruling. The next episode opens with your followers' real votes from the comments and what Iranian
apartment law (**قانون تملک آپارتمان‌ها و آیین‌نامه اجرایی آن**) actually says.

The social, everyday twin of [قاضی تویی](../ghazi-toei/channel.md): real rules that almost every
apartment resident argues about and almost nobody knows.

Handle ideas: `@modir.sakhtemoon` · `@modir.toei` · `@sakhtemoon.yas`

---

## Episode template (35–46 s)

| Beat id | Length | On screen |
|---|---|---|
| `recap` *(from ep 2)* | ≤ 4.5 s | The real result of the last episode on the lobby board, beside the resident it was about → «جواب درست: X» + the law article chip |
| `hook` | 3–4 s | The building chaos already happening in frame 1 (taped elevator button, flooding ceiling, breaker panel…) |
| `claim` | 3–4 s | The Telegram group notification / absurd demand in the lobby |
| `title` | 2.5–3 s | The 5-floor Yas Building facade, then your hand slamming the green «مدیر ساختمون» stamp on the lobby desk |
| `clues` | 9–12 s | **نکته‌ی ۱ · نکته‌ی ۲ · نکته‌ی ۳** — one close shot each. **One clue decides the case**, never circled |
| `side1` | 4–5 s | Neighbour 1 at your lobby desk, shouting their side |
| `side2` | 4–5 s | Neighbour 2 firing back, ending on a two-shot reaction |
| `vote` | 8–10 s | Both neighbours tipping on the giant **building scales** under A / B / C. The last words are an open question about the viewer's own building; the last frame holds the three options, «کامنت کن: A، B یا C؟» and a send-to-your-building-group chip |

---

## Rules

- **Every legal ruling should be checked by an Iranian lawyer before posting.** Each episode file
  tracks its check status and cites the exact article of *قانون تملک آپارتمان‌ها* or its *آیین‌نامه اجرایی*.
- When a rule allows the building's general assembly (*مجمع عمومی*) to agree otherwise, **clue 3**
  states clearly that no written agreement exists, so the statutory default applies cleanly.
- Fictional building («ساختمون یاس») and fictional neighbours only. No real addresses, real brands,
  politics, religion, or ethnic jokes. Sarcasm targets stubbornness and apartment habits, never groups.
- **The clues never state the law or the answer.** Give one fact for each side and one that decides the case, shown
  as a fact or a question. The law's name appears only in the next episode's recap.
- **End on a question anyone can answer** («ساختمون شما چی؟»), not on «جواب، قسمت بعد»; that line goes in the caption.
  The caption also lists the three options and asks for the share.
- Address the viewer as «جناب مدیر» or «تو», which fit any gender.
- Quiz/entertainment, not formal legal advice — add the one-line disclaimer in the Instagram/TikTok
  caption, not in the video.
- **Real audience votes (Ep 2–10):** Wait 24 h after posting Episode N, read the comments + Story poll,
  and plug the real result into Episode N+1's `recap` beat before running `reel vo` (if fewer than ~15
  votes, say «بیشترتون گفتید A» without percentages, as in `davar-toei-02`; with only a handful of comments, say how many answers came and which
  letters, as in episode 2).

---

## Recurring cast («ساختمون یاس»)

Built once in [`src/three/building.tsx`](../../src/three/building.tsx) on the hero `Humanoid` rig so
every episode reuses the exact same neighbours, outfits and voices:

| Id | Character | Unit | Look | Gemini voice |
|---|---|---|---|---|
| `host` | **تو (مدیر ساختمون)** | لابی | Lobby desk edge, clipboard & green manager stamp (POV only) | `Charon` — dry, witty, fast-paced host |
| `haj_agha` | **حاج‌آقا جلالی** | واحد ۱ (طبقه ۱) | Warm beige knit vest, white shirt, grey curly hair, big grey moustache, spectacles, rolled charge bill | `Algenib` — grumpy, indignant, gravelly, fast |
| `arash` | **آرش** | واحد ۳ (طبقه ۳) | Teal jacket over cream tee, dark slick hair, sneakers, phone/keys in hand | `Zubenelgenubi` — cheeky, laid-back, smooth-talking, quick |
| `sharifi` | **خانم شریفی** | واحد ۴ (طبقه ۴) | Plum long coat, shoulder-length dark-brown hair with a fringe, dark trousers, glasses, phone sending voice notes | `Kore` — sharp, dramatic, fast, gossip-detective energy |
| `mohandes` | **مهندس فرهادی** | واحد ۵ (طبقه ۵) | Navy suit jacket, sky-blue shirt, short dark hair, neatly trimmed beard, pointer finger | `Orus` — booming, confident, insistent, loud |

---

## Season 1 · The 10 episodes

Answer key (A: 4 · B: 3 · C: 3, never twice in a row): **`B A C A B · C B A C A`**

| # | File | Dispute | Cast | Answer | Law |
|---|---|---|---|---|---|
| 1 | [آسانسورِ طبقه اول](episodes/01-asansor-tabaghe-aval.md) | Ground-floor Haj Agha tapes an X over his elevator button and refuses the 30M motor repair | `haj_agha`, `mohandes` | **B** | ماده ۴ قانون تملک آپارتمان‌ها · ماده ۲۳ آیین‌نامه |
| 2 | [شارژِ واحدِ خالی](episodes/02-sharj-vahed-khali.md) | Unit 2 has been empty for 6 months; the owner refuses to pay any building charge | `sharifi`, `arash` *(on speaker)* | **A** | ماده ۴ قانون تملک آپارتمان‌ها |
| 3 | [قطعِ برقِ بدهکار](episodes/03-ghat-e-bargh.md) | Unit 3 owes 5 months of charge; Mohandes grabs a screwdriver to cut his breaker tonight | `mohandes`, `arash` | **C** | ماده ۱۰ مکرر قانون تملک آپارتمان‌ها |
| 4 | [ایزوگامِ پشت‌بام](episodes/04-izogam-poshtebam.md) | Floor 5's ceiling leaks from old roof isogam; Floor 1 refuses, Floor 5 wants an equal split | `haj_agha`, `mohandes` | **A** | ماده ۲۳ آیین‌نامه اجرایی |
| 5 | [جاکفشی توی راهرو](episodes/05-jakafshi-rahro.md) | Unit 4 puts a giant shoe cabinet and 11 pairs of shoes in the hallway outside her door | `sharifi`, `arash` | **B** | تبصره ماده ۳ آیین‌نامه اجرایی |
| 6 | [شیشه‌بندیِ بالکن](episodes/06-shishe-balkon.md) | Unit 5 encloses his balcony in bright blue glass without asking the building | `mohandes`, `sharifi` | **C** | ماده ۹ قانون تملک آپارتمان‌ها |
| 7 | [لوله‌ی ترکیده بین دو طبقه](episodes/07-loole-terkide.md) | Water pours from Floor 4 onto Unit 3's gaming setup — but it's the main vertical riser pipe | `arash`, `sharifi` | **B** | بند ب ماده ۴ آیین‌نامه اجرایی |
| 8 | [اجاره‌ی پارکینگ به غریبه](episodes/08-ejare-parking.md) | Unit 1 rents his deeded parking spot (and building remote) to the shopkeeper across the street | `haj_agha`, `sharifi` | **A** | قانون تملک آپارتمان‌ها · اصل ۴۰ قانون اساسی |
| 9 | [دوربینِ مخفیِ راهرو](episodes/09-doorbin-rahro.md) | Unit 4 mounts a Wi-Fi camera with audio in the hallway pointed across at Unit 3's front door | `sharifi`, `arash` | **C** | مشاعات (قانون تملک آپارتمان‌ها) · حریم خصوصی |
| 10 | [ساختمون بدون بیمه‌ی آتش‌سوزی](episodes/10-bime-atashsoozi.md) | **Season finale:** Electrical-room fire causes 500M damage — and *you* never bought fire insurance | `haj_agha`, `mohandes` | **A** | ماده ۱۴ قانون تملک آپارتمان‌ها |
