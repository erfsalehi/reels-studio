# سی روز وقت داری — "You have 30 days"

**Premise.** A fictional character has 30 days to reach a look, a shape or a state before a
deadline they can't move. Viewers vote the plan for each block of days; the next episode shows
the result, with a narrator who is merciless about the look and kind about the person.

Handle ideas: `@30.rooz.vaght` · `@ta.khastegari` · `@glowup.irani`

---

## Episode template (45–70 s)

| t | Beat | On screen |
|---|---|---|
| 0–1 s | **The look, right now** | Full-body hero shot. HUD top-left: «روز ۸ از ۳۰ · تغییر ۱۲٪ · بودجه ۱.۲ میلیون». |
| 1–8 s | **Result of last vote** | «۷۱٪ گفتید باشگاه.» Cut to him at the gym, wrecked. Progress bar ticks up a few percent. |
| 8–35 s | **The days** | Montage of 3–5 days, each with a day stamp and one sarcastic line. Fake phone inserts: the chat with the person he catfished, the family group, the mirror. |
| 35–45 s | **Setback or surprise** | Something that raises the stakes (she moved the date up, the barber's cousin "can do it cheaper"). |
| 45–55 s | **Vote card** | Split screen, two plans, each with a sarcastic caption. «کامنت کن A یا B.» |

**Tone rules — this is what keeps the sarcasm fun and not cruel:**

- Joke about **choices, situations and stuff** (the haircut, the filter, the 2009 jeans, the
  aunt's comments), never about features someone can't change (skin colour, height, disability,
  ethnicity).
- The character is always in on the joke and always gets a win by the finale.
- No real people, no real influencers' faces, no before/after of real bodies.
- Health: no crash diets, pills or dangerous shortcuts as "winning" choices. When the audience
  votes for the reckless option, show the funny consequence and the safe correction.

**Production:** one toon character in Blender with **shape keys** for each axis of change
(belly, posture, hair length, beard, skin glow, wardrobe swap), driven by a single
"progress" value per episode. Day 0 and day 30 are sculpted once; everything in between is a
slider, so the change is exact and consistent across 10+ episodes.

---

## Series files

Full scripts, with facts (1405 Tehran prices, health line), branch maps, both openings per
episode, endings and vote-dependent lines, are in `series/`. Where they differ from the outlines
below, the series file wins.

| # | File | Episodes | Budget / stake |
|---|---|---|---|
| 1 | [`series/01-catfish.md`](series/01-catfish.md) | 7 + finale | ۲۰ میلیون · the café in Tajrish |
| 2 | [`series/02-ta-eid.md`](series/02-ta-eid.md) | 5 + finale | 1 Esfand → turn of the year 1406 (29 Esfand, 23:54) · Aunt Pari |
| 3 | [`series/03-pride-ta-khastegari.md`](series/03-pride-ta-khastegari.md) | 5 + finale | ۴۰ میلیون (= one full respray) · Mr. Salehi |
| 4 | [`series/04-otagh-daneshjooei.md`](series/04-otagh-daneshjooei.md) | 5 + finale | ۳۰۰ میلیون deposit · Mr. Tavakoli (includes the bleach + acid safety beat) |
| 5 | [`series/05-aks-profile.md`](series/05-aks-profile.md) | 4 + finale | the 10-year reunion · the 1395 photo |

## Series 1 — کت‌فیش (The catfish)

**Setup.** کاوه، ۲۷ ساله، سه ماهه با شیرین چت می‌کنه. عکس‌هایی که فرستاده؟ عکس‌های پسرخاله‌شه:
مربی بدن‌سازی، ریش مرتب، کت چرمی. شیرین پیام می‌ده: «۳۰ روز دیگه برمی‌گردم تهران. کافه‌ی
تجریش، ساعت ۶.» کاوه الان: شکم، ریش نامرتب، یه شلوار جین مدل ۸۸ و صفر تجربه‌ی باشگاه.
**HUD:** روز ۱ از ۳۰ · شباهت به عکس‌ها ۴٪ · بودجه ۲۰ میلیون تومن

| Ep | Vote | Sarcastic captions on the card |
|---|---|---|
| 1 | **A** همین امروز اعتراف کن · **B** ۳۰ روز تلاش کن شبیه عکس‌ها بشی | A: «صداقت. چیزی که تو سه ماه یادت رفته بود.» · B: «پسرخاله‌ات ۸ ساله باشگاه می‌ره. تو ۳۰ روز داری. موفق باشی قهرمان.» |
| 2 | **A** باشگاه محل (ماهی ۲ میلیون) · **B** ورزش تو خونه با یوتیوب | A: «آینه‌ی باشگاه آماده‌ی دیدنت نیست.» · B: «فرش خونه هم آماده نیست.» |
| 3 | **A** ریش رو بذار بمونه · **B** بزنش از ته | A: «ریش؛ تنها چیزی که بدون باشگاه رشد می‌کنه.» · B: «زیرش یه چونه‌ی دوم منتظرته.» |
| 4 | **A** آرایشگاه بالا شهر · **B** پسرخاله‌ی آرایشگرِ مامان | A: «نصف بودجه برای ۲۰ دقیقه.» · B: «مجانی. با ضمانت پشیمونی.» |
| 5 | **A** لباس نو بخر · **B** کت چرمی پسرخاله رو قرض بگیر | A: «۹۰٪ بودجه.» · B: «فقط اگه دکمه‌اش بسته بشه.» |
| 6 | Twist: پسرخاله می‌فهمه. **A** راستش رو بهش بگو · **B** خفه‌اش کن با یه شام | — |
| 7 | Twist: شیرین می‌گه یه هفته زودتر میاد. **A** قرار رو عقب بنداز · **B** با همین وضع برو | — |
| 8 | **Finale:** the café. Ending decided by the running vote count: honesty route («راستش، اون عکس‌ها مال من نبود.» — she laughs: her profile photos were her sister's) or the sitcom-disaster route. | — |

## Series 2 — تا عید (Until Nowruz)

**Setup.** مریم، ۳۰ ساله. ۳۰ روز تا عید و دید و بازدید. خاله‌ها و عمه‌ها هر سال همون جمله رو
می‌گن: «چقدر عوض شدی!» (و منظورشون تعریف نیست). امسال مریم می‌خواد همه‌ی جمله‌هاشون رو
از قبل خنثی کنه — ظاهر، لباس، جواب حاضرجوابی، حتی جواب «پس کی عروسی؟».
**HUD:** روز ۱ از ۳۰ · تا سال تحویل ۲۹ روز · آمادگی برای عمه ۸٪

- Votes mix look and attitude: **A** موهای کوتاه · **B** همون مدل همیشگی، فقط مرتب ·
  **A** لباس سفارشی از خیاط · **B** حراج پاساژ · **A** جواب مؤدبانه · **B** جواب کوبنده.
- The running gag: a counter of the aunt's predicted lines, ticked off one by one.
- Finale: the Nowruz visit, edited like a boss fight («عمه، فاز ۲»).

## Series 3 — پراید تا خواستگاری (A Pride before the khastegari)

**Setup.** رضا ۳۰ روز دیگه با خانواده می‌ره خواستگاری. پدر عروس ماشین‌بازه. ماشین رضا: یه پراید
۸۴ که درش با طناب بسته می‌شه، سقفش یه جای ضربه‌ی تگرگ داره و بوقش آهنگ «تولد» می‌زنه.
**HUD:** روز ۱ از ۳۰ · آبروی ماشین ۳٪ · بودجه ۴۰ میلیون

- Votes: **A** صافکاری و رنگ · **B** فقط کارواش و خوشبوکننده · **A** رینگ اسپرت ·
  **B** باتری نو که صبح روشن بشه · **A** ماشین بابا رو قرض بگیر · **B** با اسنپ برو و بگو
  «ماشین تو تعمیرگاهه».
- The car is the transformation subject — no body jokes, all the sarcasm lands on the Pride.
  Very shareable, very Iranian, zero risk of hurting anyone.

## Series 4 — اتاق دانشجویی (The student flat)

**Setup.** چهار هم‌خونه‌ی دانشجو، ۳۰ روز تا بازدید صاحبخونه (و پس گرفتن ودیعه). فرش یه رنگی
داره که تو هیچ کاتالوگی نیست.
**HUD:** روز ۱ از ۳۰ · تمیزی ۲٪ · ودیعه در خطر: ۱۰۰٪

- Each roommate is a type (the gamer, the one who cooks only eggs, the one who is "studying",
  the one nobody has seen since Mehr). Votes assign chores and who to blame.
- Room transformation is cheap to animate (props on/off, dirt texture fading).

## Series 5 — عکس پروفایل (The profile photo)

**Setup.** بابک ۱۰ سال پیش یه عکس پروفایل گذاشته که هنوز عوضش نکرده. ۳۰ روز دیگه دورهمی
ده‌سالگیِ فارغ‌التحصیلی. همه با همون عکس می‌شناسنش. هدف: شبیه عکس خودش بشه.
- Mirror of the catfish story, gentler: he catfished everyone with his own past.

---

## How the reference glow-up reel opens (v8)

The first 20 s do three things: the deadline and the stake in one line, a public humiliation that
raised the stakes (everyone filmed it), then a fast inventory of "what we're working with",
one deadpan joke per item. It closes: «۳۰ روز. یه قرار. شانس صفر. مگه اینکه تو کمک کنی.» →
the vote. Use that shape for episode 1 of every series here.

## Recurring voice lines (the narrator's sarcasm library)

- «اینستاگرام بهش پیشنهاد داد: "صفحه‌هایی که شاید دوست داشته باشی: باشگاه‌های نزدیک شما".»
- «جواب پیام رو ۱۱ بار نوشت، ۱۱ بار پاک کرد. آخرش فرستاد: "باشه 👍".»

Use one or two per episode, never more:

- «روز سوم. باشگاه هنوز سر جاشه. کاوه هم.»
- «پیشرفت امروز: یک درصد. پیشرفت شکم: بدون تغییر، مثل همیشه وفادار.»
- «این شلوار جین از زمان نوکیا ۱۱۰۰ باهاشه.»
- «آرایشگر گفت: "مدل کره‌ای می‌زنم." نتیجه: مدل پسرخاله‌ی کره‌ای.»
- «اپلیکیشن فیلتر گفت: "با این صورت کاری از من برنمیاد."»
- «۲۰ تا شنا رفت. ۱۷ تاش رو فرش انجام داد.»
- «مامانش گفت خیلی خوب شدی. مامان‌ها رأی‌شون حساب نیست.»
