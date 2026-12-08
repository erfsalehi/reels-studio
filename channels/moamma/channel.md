# یه لحظه فکر کن — "Think for a second"

**Premise.** One riddle a day, 25–40 s, in the comic 3D look (`three` route). The answer opens the
next day's episode, so the channel is a daily chain.

**The host is a light bulb.** It thinks unlit, lights up on the *tempting wrong* answer, burns out on «مطمئنی؟», and
lights up for real only when the next episode opens with the right answer.

## Making an episode

Reference episode: `reels/moamma-001`.

1. `node reel.mjs new moamma-NNN --template channels/moamma/reel.yaml --title "یه لحظه فکر کن · معما #۰۰N · …"`, then copy
   the beats from the story file. Keep the ids `question` and `doubt`. The first riddle has no `recap`.
2. `node reel.mjs vo moamma-NNN`. The five silent seconds after the question are `hold_s: 5.2` on that beat.
   A Persian speaker listens before the final render.
3. `reels/<slug>/episode.json`: the riddle's own text and sounds, the two givens shown during the countdown, the wrong
   answer. `node channels/moamma/edit.mjs <slug> --words` numbers the words; without `--words` it writes `edit.json`.
   The countdown, «مطمئنی؟» and the call to comment are laid out there, the same every time.
4. `reels/<slug>/three/index.tsx`: copy it from #001. The room colours, the bulb, the ring, the crosses and the «؟» are
   in [`src/three/riddle.tsx`](../../src/three/riddle.tsx); only the riddle's own props are new.
5. `node reel.mjs three <slug> --scale 0.5` and `node reel.mjs render <slug> --draft`, then both again without the flags.

| Room (`ROOMS`) | Means |
|---|---|
| `think` violet | the question, the countdown, the call to comment |
| `fact` blue | what the riddle gives you |
| `wrong` red | people who got it wrong |
| `lit` gold | an idea (the wrong one, or the real answer in the recap) |
| `night` dark | the last two seconds, the burned-out bulb |

Picture rules: feet at about y 1280 so captions (y 1345) stay clear; the top text line is at y 330–370. The countdown digit sits in
the ring above the bulb (y 655), so nothing else goes there. Never draw the givens to a scale that gives the answer away. The recap that opens #002 has not been designed yet.

Handle ideas: `@ye.lahze.fekr.kon` · `@moamma.rooz` · `@99.darsad.eshtebah` (۹۹٪ اشتباه)

---

## Episode template (25–40 s)

| t | Beat | On screen |
|---|---|---|
| 0–3 s | **Yesterday's answer** | «جواب معمای دیروز: …» with a 1-line why; the share of commenters who got it right («فقط ۲۳٪ درست گفتن»). |
| 3–5 s | **Social-proof hook** | «از ۱۰ نفر پرسیدم، ۹ نفر اشتباه جواب دادن.» Ten person icons, nine turn red. Series pill «معما #۰۱۲». |
| 5–20 s | **Setup** | Props with faces in the blue room, one per line of narration. No clutter. |
| 20–30 s | **Question + countdown ring** | The question in big type, a 5-second ring. |
| 30–35 s | **Doubt** | «بیشتر مردم می‌گن X. مطمئنی؟» + «جوابت رو کامنت کن 👇». |

Rules:

- Answers are **never** in the same episode (except the weekly "explained" episode).
- Prefer riddles with a **tempting wrong answer** (that is what fills the comments).
- Every episode has a difficulty tag: آسون / متوسط / نابغه.
- Mix three kinds: logic and math, lateral thinking, and classic Persian چیستان.

---

## The 30 riddles

Answers are checked; the "trap" is the wrong answer most people give.

**Full scripts:** [`episodes/001-gooshi-va-ghab.md`](episodes/001-gooshi-va-ghab.md) … `episodes/030-esmet.md`, built from
[`episodes/_template.md`](episodes/_template.md). Every hook statistic is cited in that file's Facts block (CRT,
the Monty Hall letters, Wason, the Boston University surgeon study); a riddle without a cited
statistic gets a hook without one.

| # | Level | Riddle (VO) | Answer | Trap |
|---|---|---|---|---|
| 1 | آسون | نون سنگک و پنیر با هم ۱۱۰ هزار تومن. نون ۱۰۰ هزار تومن از پنیر گرون‌تره. پنیر چنده؟ | **۵ هزار** (نون ۱۰۵) | ۱۰ هزار |
| 2 | آسون | ۵ نونوا، ۵ دقیقه، ۵ تا نون. ۱۰۰ نونوا چند دقیقه طول می‌کشه ۱۰۰ تا نون بپزن؟ | **۵ دقیقه** | ۱۰۰ دقیقه |
| 3 | متوسط | کپک روی قابلمه‌ی قرمه‌سبزی هر روز دو برابر می‌شه. روز ۳۰ کل در قابلمه رو گرفته. روز چندم نصفش رو گرفته بود؟ | **روز ۲۹** | روز ۱۵ |
| 4 | متوسط | یه حلزون ته یه چاه ۱۰ متریه. روزها ۳ متر بالا می‌ره، شب‌ها ۲ متر سر می‌خوره. روز چندم بیرون میاد؟ | **روز ۸** | روز ۱۰ |
| 5 | آسون | یه چوپان ۱۷ تا گوسفند داشت. همه به جز ۹ تا مردن. چندتا موند؟ | **۹ تا** | ۸ تا |
| 6 | آسون | دکتر بهت ۳ تا قرص می‌ده؛ هر نیم ساعت یکی. قرص‌ها چقدر طول می‌کشه؟ | **یک ساعت** | یک ساعت و نیم |
| 7 | آسون | چند ماه از سال ۲۸ روز داره؟ | **همه‌شون** (همه حداقل ۲۸ روز دارن) | هیچ‌کدوم / اسفند |
| 8 | متوسط | سه روز بعد از پریروز، جمعه است. امروز چه روزیه؟ | **پنجشنبه** | سه‌شنبه |
| 9 | متوسط | ساعت ۳:۱۵ است. زاویه‌ی بین عقربه‌ی ساعت‌شمار و دقیقه‌شمار چند درجه است؟ | **۷.۵ درجه** | صفر |
| 10 | متوسط | سه تا دوست شام می‌خورن، نفری ۱۰۰ هزار تومن می‌دن: ۳۰۰. صاحب رستوران ۵۰ هزار برمی‌گردونه. گارسون ۲۰ تاش رو برمی‌داره و به هر نفر ۱۰ تا می‌ده. پس هر کدوم ۹۰ دادن: ۲۷۰. با ۲۰ تای گارسون می‌شه ۲۹۰. ده هزار تومن کجا رفت؟ | **هیچ‌جا.** ۲۷۰ = ۲۵۰ رستوران + ۲۰ گارسون. ۲۰ رو نباید دوباره اضافه کرد. | دنبال ۱۰ تومن گشتن |
| 11 | نابغه | کمترین تعداد جوراب که باید تو تاریکی از کشو برداری تا مطمئن باشی یه جفت هم‌رنگ داری — کشو ۱۰ جوراب آبی و ۱۰ قرمز داره. *(Re-skin of the reference socks puzzle; air it only once the channel has its own voice.)* | **۳ تا** | ۱۱ تا |
| 12 | متوسط | یه کیسه‌ی پسته‌ی رفسنجان از ۹ تا کیسه یه کم سبک‌تره. با یه ترازوی دوکفه‌ای، حداقل با چند بار وزن کردن پیداش می‌کنی؟ | **۲ بار** (۳-۳-۳، بعد ۱-۱-۱) | ۴ بار |
| 13 | متوسط | یه ظرف ۵ لیتری و یه ظرف ۳ لیتری داری. دقیقاً ۴ لیتر دوغ چطور جدا می‌کنی؟ | ۵ رو پر کن، ۳ رو باهاش پر کن (۲ می‌مونه)، ۳ رو خالی کن، ۲ رو بریز تو ۳، دوباره ۵ رو پر کن، ۳ رو پر کن (۱ لیتر جا داشت) → **۴ لیتر تو ظرف ۵** | "نمی‌شه" |
| 14 | نابغه | دو تا ساعت شنی ۷ و ۴ دقیقه‌ای داری. تخم‌مرغ دقیقاً ۹ دقیقه باید بجوشه. چطور؟ | هر دو رو برگردون. ۴ تموم شد (دقیقه ۴) → برگردونش. ۷ تموم شد (دقیقه ۷) → برگردونش. ۴ تموم شد (دقیقه ۸) → ۷ رو برگردون؛ یک دقیقه شن داره → **دقیقه ۹** | ۷+۴−… حساب‌های بی‌سرانجام |
| 15 | نابغه | دو تا فتیله داری که هر کدوم دقیقاً یک ساعت می‌سوزن، ولی نامنظم. دقیقاً ۴۵ دقیقه رو چطور اندازه می‌گیری؟ | فتیله‌ی اول رو از دو سر، دومی رو از یه سر روشن کن. اولی که تموم شد (۳۰ دقیقه)، سر دیگه‌ی دومی رو هم روشن کن → **۱۵ دقیقه‌ی دیگه** | نصف کردن فتیله |
| 16 | متوسط | یه کشاورز باید گرگ، بز و یه بغل کاه رو با قایقی که فقط یکی‌شون جا می‌شه از رودخونه رد کنه. گرگ بز رو می‌خوره، بز کاه رو. چطور؟ | بز رو ببر، برگرد. گرگ رو ببر، **بز رو برگردون**. کاه رو ببر، برگرد. بز رو ببر. | "نمی‌شه" |
| 17 | نابغه | ۴ نفر شب باید از یه پل رد بشن. یه چراغ‌قوه دارن، حداکثر دو نفر با هم. سرعت‌ها: ۱، ۲، ۵ و ۱۰ دقیقه. کمترین زمان؟ | **۱۷ دقیقه**: ۱+۲ (۲)، ۱ برمی‌گرده (۱)، ۵+۱۰ (۱۰)، ۲ برمی‌گرده (۲)، ۱+۲ (۲) | ۱۹ دقیقه |
| 18 | متوسط | سه تا کلید بیرون یه اتاق، سه تا لامپ داخلش. فقط یه بار می‌تونی بری تو. کدوم کلید مال کدوم لامپه؟ | کلید ۱ رو ده دقیقه روشن کن، خاموشش کن، کلید ۲ رو روشن کن و برو تو. روشن = ۲، خاموش و **داغ** = ۱، خاموش و سرد = ۳ | "نمی‌شه با یه بار" |
| 19 | نابغه | دو در، دو نگهبان. یکی همیشه راست می‌گه، یکی همیشه دروغ. یه در به آزادی می‌رسه. فقط یه سؤال از یکی‌شون. چی می‌پرسی؟ | «اون یکی نگهبان می‌گه کدوم در به آزادیه؟» — بعد **برعکسش** رو برو. | «تو راستگویی؟» |
| 20 | متوسط | یه دختر به همون تعداد برادر داره که خواهر. هر برادر دو برابرِ برادرهاش خواهر داره. چندتا دختر و پسرن؟ | **۴ دختر، ۳ پسر** | ۲ و ۲ |
| 21 | متوسط | پریروز ۲۵ سالم بود. سال دیگه ۲۸ سالم می‌شه. چطور ممکنه؟ | امروز **۱ فروردینه**؛ تولدم ۲۹ اسفنده. ۲۸ اسفند ۲۵، ۲۹ اسفند ۲۶، امسال ۲۷، سال دیگه ۲۸. | "دروغه" |
| 22 | متوسط | تو یه مهمونی ۱۰ نفره، هر کس با بقیه دقیقاً یه بار دست می‌ده. چندتا دست دادن؟ | **۴۵** | ۹۰ یا ۱۰۰ |
| 23 | نابغه | مسابقه‌ی تلویزیونی: سه تا در، پشت یکی پراید صفر. تو در ۱ رو انتخاب می‌کنی. مجری که می‌دونه ماشین کجاست، در ۳ رو باز می‌کنه: خالیه. عوض می‌کنی؟ | **آره، عوض کن.** با عوض کردن شانست ۲ از ۳ است، بدون اون ۱ از ۳. | «فرقی نداره، ۵۰-۵۰» — expect a comment war; air an "explained" follow-up |
| 24 | متوسط | پلیس راه داره چک می‌کنه هیچ‌کس زیر ۱۸ رانندگی نکنه. چهار کارت: «۱۶ ساله»، «۲۵ ساله»، «رانندگی می‌کنه»، «پیاده است». پشت هر کارت سن یا وضعیت نوشته. کدوم کارت‌ها رو حتماً باید برگردونه؟ | **«۱۶ ساله» و «رانندگی می‌کنه»** | «۲۵ ساله» |
| 25 | آسون | مردی تو طبقه‌ی دهم زندگی می‌کنه. صبح‌ها با آسانسور می‌ره پایین. عصرها تا طبقه‌ی هفتم با آسانسور میاد و بقیه رو پیاده، مگه روزهای بارونی. چرا؟ | **قدش کوتاهه** و دستش فقط به دکمه‌ی ۷ می‌رسه؛ روزهای بارونی با چتر دکمه‌ی ۱۰ رو می‌زنه. | "ورزش می‌کنه" |
| 26 | آسون | یه پدر و پسرش تصادف می‌کنن؛ پدر رو می‌برن یه بیمارستان، پسر رو یه بیمارستان دیگه. جراح پسر رو می‌بینه و می‌گه: «نمی‌تونم عملش کنم، این پسرمه!» چطور؟ | جراح **مادرشه**. | "ناپدری" / "خواب بوده" |
| 27 | آسون (چیستان) | اون چیه که هرچی ازش برداری، بزرگ‌تر می‌شه؟ | **چاله** | — |
| 28 | آسون (چیستان) | اون چیه که دندون داره ولی گاز نمی‌گیره؟ | **شونه** | کلید / اره |
| 29 | آسون (چیستان) | اون چیه که شب و روز راه می‌ره ولی هیچ‌وقت به جایی نمی‌رسه؟ | **عقربه‌ی ساعت** | — |
| 30 | متوسط (چیستان) | اون چیه که مال توئه، ولی بقیه بیشتر از خودت ازش استفاده می‌کنن؟ | **اسمت** | گوشیت |

---

## Second format: the story riddle (answer in the same video, 45–80 s)

The reference reel v29 tells a lateral-thinking story, stops for «قبل از جواب، تو کامنت بگو»,
then reveals the answer and ends with «باهوش‌ها، کامنت کنید». Its CTA is cheeky in a way that
works in Farsi too: «اینجا هر روز یه معما می‌ذاریم. اگه دوست نداری، فالو نکن، جا رو برای یکی دیگه
باز بذار.» Use it 1–2 times a week between the daily chain episodes. Don't remake v29's
smuggler story itself; use other classics:

| # | Story | Answer |
|---|---|---|
| S1 | یه راننده‌ی تاکسی خلاف جهت یه خیابون یک‌طرفه می‌ره، از جلوی پلیس رد می‌شه و پلیس هیچی نمی‌گه. چرا؟ | **پیاده بود.** |
| S2 | مردی ماشینش رو هل می‌ده تا جلوی یه هتل، و همون لحظه می‌فهمه ورشکست شده. چی شده؟ | داره **مونوپولی** بازی می‌کنه. |
| S3 | یه مرد ساعت ده شب عروس و داماد رو گرفت، نصفه‌شب گذاشتشون زیر آب، صبح آویزونشون کرد. ظهر عروس و داماد اومدن ازش تشکر کردن. چطور؟ | **عکاس عروسیه**: عکس گرفت، تو تاریکخونه ظاهرشون کرد و آویزون کرد خشک بشن. (Not the "wife" version, which reads as violence.) |
| S4 | دو تا دختر تو یه روز، یه ساعت، از یه پدر و مادر به دنیا اومدن، ولی دوقلو نیستن. چطور؟ | **سه‌قلو** (یا بیشتر) هستن. |

Full scripts: `episodes/s1-ranande-taxi.md`, `s2-monopoly.md`, `s3-akkas-aroosi.md`, `s4-se-ghoolo.md`.

## Formats around the daily riddle

- **جمعه‌ها: «توضیح داده شده»** — the riddle with the most wrong comments that week, solved
  visually step by step (Monty Hall and the missing ten thousand tomans are guaranteed hits).
- **«دوئل»** — two riddles side by side, "most people get only one right".
- **Comment-driven sequel** — pin the funniest wrong answer and read it in the next episode
  («آقای X گفت ۱۱. آقای X، بیا بشین.»), always kind, never humiliating.
- **Collab with داور تویی** — a rules riddle («کرنر مستقیم به دروازه‌ی خودی چی می‌شه؟») in both
  channels on the same day.
