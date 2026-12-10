# داور تویی — "You're the ref"

**Premise.** Derby day at a packed stadium: **پرسپولیس (red) vs استقلال (blue)**. You are the
referee, seen first-person (hands, whistle, watch, cards). Every episode freezes on a situation
that is in the Laws of the Game but almost never happens, so almost nobody knows the answer.
Viewers vote, the next episode reveals the correct decision with the Law number, then starts the
next one.

Handle ideas: `@davar.toei` · `@soot.e.akhar` (سوت آخر) · `@darbi.davar`

All 36 rulings below were checked against the **IFAB Laws of the Game 2026/27** on theifab.com
(2026-12-06), and re-checked line by line against the Law text, the two new protocols (throw-in and
goal-kick countdown; off-field treatment) and IFAB's own FAQ answers on 2026-12-10. The Laws change every 1 July: re-check any episode that airs after July 2027.

---

## Episode template (35–50 s)

| t | Beat | On screen |
|---|---|---|
| 0.0–4 s | **Verdict of last episode** | Recap card: «قسمت قبل — رأی شما: A ۵۸٪ · B ۲۹٪ · C ۱۳٪» → slam «جواب درست: B» + «قانون ۳ · بند ۷». One sentence why. |
| 4–7 s | **Hook** | Scoreboard bug «پرسپولیس ۱ – ۱ استقلال · ۹۰+۴», crowd roar, your hand on the whistle. Caption: «دربی. دقیقه‌ی نود. همه چشم‌شون به توئه.» |
| 7–30 s | **The incident** | Toon 3D on the reusable stadium set. Slow-motion at the key touch. Replay with dashed ball path, numbered steps (۱، ۲، ۳), red circle on the culprit. |
| 30–38 s | **Pressure** | Players surrounding you, the VAR voice in your ear (waveform), both benches shouting. Watch shows ۹۰+۵. |
| 38–45 s | **Vote card** | Three coloured options, each with the scoreline it produces. The spoken close is fixed: one short question for the episode, then «کامنت کن A، B یا C. جواب، قسمت بعد.» |

Rules for writers:

- Every option must be something a smart fan would actually pick. One option is "what TV
  pundits would say", one is the literal Law, one is the "common sense" answer.
- The **wrong** options must look reasonable; the twist is the point. No filler: an option that
  only restates another one ("offside" next to "indirect free kick"), or that nobody would argue
  for, is replaced. Good wrong answers come from the old Law, from a previous episode's ruling
  applied where it doesn't fit, or from what one of the captains is shouting.
- **Answer key:** over the 36 episodes each letter is correct 12 times and never more than twice
  in a row (see the key under "The 36 episodes"). A new episode takes the letter the key gives it;
  reorder the options to fit, don't change the ruling.
- **The close is always the same**, so it becomes the channel's signature: one short question
  that is the episode's own, then «کامنت کن A، B یا C. جواب، قسمت بعد.» (the wording episodes 1
  and 2 were produced with).
- The verdict always shows the Law number (credibility card, like the reference reel's "LAW 5").
- Rotate which team benefits. Track it: by episode 36 each club should be "robbed" about equally,
  or one fan base will decide the channel is biased.
- Use fictional players with numbers and nicknames (e.g. «شماره ۹ قرمز», «کاپیتان آبی»). No real
  players, no crests, no sponsors.
- Some episodes carry a **twist line** after the verdict («ولی اگه توپ می‌رفت تو چی؟») — that is
  the seed of a follow-up episode or a pinned-comment debate.

Voice: the reference referee reel (v28) is almost all **fast live dialogue** — the commentator,
players shouting at you, the VAR in your ear — with very little narration, and it closes with
«فقط یکی‌شون تو کتاب قانونه». Write the incident the same way: 70 % voices of the match,
30 % your inner monologue.

Persistent cast: **you** (the ref, never seen), **VAR** (calm voice), **کاپیتان قرمز** and
**کاپیتان آبی** (the only players allowed to approach you, per the 2025/26 captain-only rule),
the two head coaches on the touchline.

Voice cast (Gemini TTS, the default since episode 1). New episodes start from the channel template,
which carries these voices and their direction, plus the music, captions, palette and the persistent cast:
`node reel.mjs new davar-toei-NN --template channels/davar-toei/reel.yaml`.

| Role | Gemini voice | Direction, in short |
|---|---|---|
| Host / "you" (default) | Charon | punchy quiz-show host, warm, brisk |
| Commentator | Fenrir | live derby call: rising excitement, then disbelief |
| کاپیتان آبی | Orus | angry, in the referee's face, loud and fast |
| کاپیتان قرمز | Algenib | gruff, dismissive, waving it away |
| VAR | Schedar | calm, flat, over the earpiece radio |

The full direction lines are in [`reel.yaml`](reel.yaml); change a voice there, not per episode.

---

## The 36 episodes

Format: **situation** → options → ✅ correct decision → Law → twist.
"قرمز" = پرسپولیس, "آبی" = استقلال.

Answer key, episodes 1–36 (A 12 · B 12 · C 12, no letter more than twice in a row):
`BACA BBCB CAAC · BACA ABCC ABBA · CBAC BCAB ACBC`

**Full scripts:** [`episodes/01-nimkat-roo-khat.md`](episodes/01-nimkat-roo-khat.md) … `episodes/36-masdoom-ajool.md`.
Each has the Law paraphrase checked against the IFAB Laws of the Game 2026/27, a real case where
one exists, the beat script, the vote card, and the verdict block that opens the next episode.
The summaries below are the outline; where they differ, the episode file wins.

### ۱. نیمکت‌نشین روی خط
شوت مهاجم آبی داره می‌ره تو دروازه. یه بازیکن ذخیره‌ی پرسپولیس که کنار زمین گرم می‌کرد می‌دوه تو زمین و توپ رو روی خط دروازه با پا دفع می‌کنه.
- A: گل برای استقلال · B: پنالتی برای استقلال + کارت قرمز برای ذخیره · C: ضربه آزاد غیرمستقیم + کارت زرد
- ✅ **B.** Interference by a substitute → direct free kick / penalty at the place of interference (inside the penalty area → penalty). A substitute who enters without permission and denies a goal is sent off.
- Law 3.7, Law 12.4 (DOGSO)
- Twist → ep. 2

### ۲. ذخیره‌ای که دیر رسید
همون صحنه، ولی ذخیره فقط نوک پاش به توپ می‌خوره و توپ باز هم می‌ره تو گل.
- A: گل قبوله · B: پنالتی · C: گل مردوده، ضربه آزاد برای استقلال
- ✅ **A.** If the ball is going into the goal and the interference doesn't stop a defender playing it, the goal stands when the ball goes in, unless the interference was by the attacking team. The substitute is cautioned for entering without permission.
- Law 3.7, Law 12.4

### ۳. هوادار روی خط
یه هوادار استقلال از سکو می‌پره پایین و شوتِ گلِ پرسپولیس رو روی خط با سینه می‌گیره. توپ نمی‌ره تو.
- A: گل برای پرسپولیس · B: پنالتی برای پرسپولیس · C: توپ دوستانه برای دروازه‌بان استقلال
- ✅ **C.** A spectator is an outside agent: restart with a dropped ball. The ball was inside the penalty area, so it is dropped for the defending goalkeeper. No goal, no penalty — the fan "won". Sanctions on the club come from the federation, not the referee.
- Law 3.7, Law 8.2
- Twist: «پس هوادار می‌تونه جلوی گل رو بگیره؟!» → ep. 4

### ۴. هوادار خورد ولی رفت تو
همون هوادار، ولی فقط توپ رو لمس می‌کنه و توپ باز هم وارد دروازه می‌شه.
- A: گل قبوله · B: گل مردوده، توپ دوستانه · C: گل مردوده، ضربه آزاد غیرمستقیم برای پرسپولیس
- ✅ **A.** Same rule as ep. 2: ball going in, interference didn't stop a defender, interference not by the attacking team → goal.
- Law 3.7

### ۵. توپ به داور خورد
شوت از راه دور بازیکن قرمز به پشت تو (داور) می‌خوره، تغییر مسیر می‌ده و مستقیم می‌ره تو دروازه‌ی استقلال.
- A: گل قبوله، داور جزو زمینه · B: گل مردوده، توپ دوستانه · C: گل مردوده، ضربه دروازه
- ✅ **B.** When the ball touches a match official and goes directly into the goal, it is out of play; restart with a dropped ball.
- Law 9.1, Law 8.2
- Twist: if it had touched you and only bounced to a red player in midfield, play goes on (unless a promising attack starts or possession changes).

### ۶. توپ دوم از سکو
یه توپ اضافه از سکوها پرت می‌شه تو زمین، درست به توپ بازی می‌خوره و شوتِ گلِ استقلال رو از دروازه دور می‌کنه.
- A: پنالتی برای استقلال · B: توپ دوستانه · C: گل برای استقلال
- ✅ **B.** An extra ball/object that interferes with play → stop and restart with a dropped ball (goal only if the ball still went in).
- Law 5 (extra ball / object), Law 8.2

### ۷. سوت از سکو
یه هوادار تو سکوها با سوت می‌زنه. مدافع‌های پرسپولیس فکر می‌کنن تو سوت زدی و وایمیستن. مهاجم استقلال ادامه می‌ده و گل می‌زنه.
- A: گل قبوله، سوت داور نبوده · B: گل مردوده، ضربه آزاد غیرمستقیم برای پرسپولیس · C: گل مردوده، توپ دوستانه
- ✅ **C.** A spectator's whistle that interferes with play → stop, restart with a dropped ball.
- Law 5 (outside interference)

### ۸. اوت به گل
بازیکن پرسپولیس اوت بلند می‌زنه، توپ از بالای سر همه رد می‌شه و بدون لمس هیچ‌کس می‌ره تو دروازه‌ی استقلال.
- A: گل · B: ضربه دروازه برای استقلال · C: تکرار اوت
- ✅ **B.** A goal can't be scored directly from a throw-in: into the opponents' goal → goal kick; into the thrower's own goal → corner kick.
- Law 15

### ۹. دروازه‌بان پرتاب‌کن
دروازه‌بان استقلال توپ رو با دست از محوطه‌ی خودش پرت می‌کنه؛ توپ تا آن‌سر زمین می‌ره و از روی دروازه‌بان پرسپولیس وارد گل می‌شه.
- A: گل · B: هند حساب می‌شه، ضربه آزاد برای پرسپولیس · C: ضربه دروازه برای پرسپولیس
- ✅ **C.** If the goalkeeper throws the ball directly into the opponents' goal, a goal kick is awarded.
- Law 10.1
- Twist: had he **kicked** it out of his hands (drop-kick), it's a goal.

### ۱۰. دروازه‌بان دست‌لرزان
دروازه‌بان پرسپولیس می‌خواد توپ رو با دست بده به مدافع، توپ از دستش لیز می‌خوره و می‌ره تو دروازه‌ی خودش.
- A: گل برای استقلال · B: کرنر برای استقلال · C: گل نیست، ضربه دروازه برای پرسپولیس
- ✅ **A.** The throw rule only covers the **opponents'** goal; the ball wholly crossed his own line, so it's a goal.
- Law 10.1

### ۱۱. گل از سانتر شروع
بعد از گل، شروع مجدد با استقلاله. بازیکنش یه شوت از وسط زمین می‌زنه و می‌ره تو گل.
- A: گل · B: ضربه دروازه · C: تکرار شروع
- ✅ **A.** A goal may be scored directly against the opponents from the kick-off.
- Law 8.1
- Twist: if the kick-off goes directly into the kicker's **own** goal → corner kick to the opponents.

### ۱۲. هشت ثانیه
دقیقه‌ی ۹۰+۵، پرسپولیس ۱–۰ جلوئه. دروازه‌بانش توپ رو تو بغل گرفته و نه ثانیه نگه داشته.
- A: ضربه آزاد غیرمستقیم برای استقلال · B: کارت زرد و ادامه · C: کرنر برای استقلال
- ✅ **C.** Goalkeeper controlling the ball with the hands for more than 8 seconds → corner kick to the opponents. The referee counts the last five seconds with a raised hand. (New since 2025/26 — most fans still think it's an indirect free kick.)
- Law 12.3

### ۱۳. پنالتی دوپا
پنالتی‌زن پرسپولیس موقع شوت لیز می‌خوره؛ توپ اول به پای اتکاش و بعد به پای شوتش می‌خوره و می‌ره تو گل.
- A: گل · B: پنالتی تکرار می‌شه · C: ضربه آزاد غیرمستقیم برای استقلال
- ✅ **B.** Accidental double touch (both feet / non-kicking foot) and the ball goes in → retake. If it had **missed** → indirect free kick to the defenders. In a shoot-out, a miss is simply recorded as missed.
- Law 14.2, Law 10.3

### ۱۴. پنالتی پاس‌کاری
پنالتی‌زن استقلال به جای شوت، توپ رو آروم رو به جلو می‌زنه؛ هم‌تیمیش که پشت محوطه بوده می‌دوه و گل می‌زنه.
- A: گل قبوله · B: تکرار پنالتی · C: ضربه آزاد غیرمستقیم برای پرسپولیس
- ✅ **A.** The kick only has to go forward; the kicker can't touch it again until someone else does. A team-mate who stayed outside the area until the kick can run in and score.
- Law 14.1
- Twist: tapped **backwards** → indirect free kick, goal or not.

### ۱۵. فریب آخر
پنالتی‌زن پرسپولیس دویدنش رو کامل می‌کنه، کنار توپ می‌ایسته، دروازه‌بان شیرجه می‌زنه، بعد آروم توپ رو می‌زنه گوشه‌ی دیگه.
- A: گل · B: تکرار پنالتی · C: ضربه آزاد غیرمستقیم برای استقلال + کارت زرد
- ✅ **C.** Feinting during the run-up is allowed; feinting **once the run-up is complete** → indirect free kick, caution, goal or not.
- Law 14.2

### ۱۶. پنالتی در وقت اضافه
۹۰+۸، سوت پایان باید زده بشه ولی پنالتی برای استقلاله. توپ به تیرک می‌خوره، برمی‌گرده به کمر دروازه‌بان و می‌ره تو گل.
- A: گل، و سوت پایان · B: گل نیست؛ بعد از تیرک، ضربه تموم شده · C: گل، ولی بازی با ضربه‌ی شروع ادامه داره
- ✅ **A.** Time is extended until the penalty is completed. A rebound off the post and the goalkeeper is still part of the kick.
- Law 14.1
- Twist: if the rebound had gone back to the kicker and he scored → no goal; once any player other than the defending goalkeeper plays it, the kick is over and so is the match.

### ۱۷. گل با جوراب
کفش مهاجم پرسپولیس تو یه درگیری اتفاقی از پاش درمیاد. یه ثانیه بعد با همون پای بی‌کفش گل می‌زنه.
- A: گل قبوله، بدون کارت · B: گل مردوده، ضربه آزاد غیرمستقیم برای استقلال · C: گل قبوله + کارت زرد برای بازی بدون کفش
- ✅ **A.** A boot lost accidentally must be replaced by the next stoppage; if the player scores before that, the goal is awarded.
- Law 4

### ۱۸. کفش پرنده
مدافع استقلال که کفشش افتاده، کفش رو برمی‌داره و به سمت توپی که داره می‌ره تو گل پرتاب می‌کنه. کفش به توپ می‌خوره و توپ بیرون می‌ره.
- A: کرنر برای پرسپولیس · B: پنالتی برای پرسپولیس + کارت قرمز · C: توپ دوستانه
- ✅ **B.** Throwing an object at the ball → direct free kick where it hit the ball, a penalty inside the thrower's own area. Denying a goal with a free-kick offence → sending-off.
- Law 12.1, 12.4, 12.5
- Twist: blocking it with the boot **held in his hand** → also a penalty (contact with the ball with a held object).

### ۱۹. پای سرمربی
وینگر پرسپولیس کنار خط با توپ می‌دوه. سرمربی استقلال از کادر فنی پاش رو دراز می‌کنه و وینگر رو زمین می‌زنه.
- A: توپ دوستانه + اخراج سرمربی · B: اوت برای پرسپولیس + کارت زرد سرمربی · C: ضربه آزاد مستقیم برای پرسپولیس + اخراج سرمربی
- ✅ **C.** A team official interfering with an opponent → direct free kick (on the boundary line nearest the spot if it happened off the field). Entering/interfering with an opposing player is a sending-off for team officials.
- Law 3.7, Law 12.4 (team officials), Law 12.5

### ۲۰. دعوای خودی‌ها
توپ در جریانه. دو مدافع استقلال تو محوطه‌ی جریمه‌ی خودشون سر یه اشتباه با هم درگیر می‌شن و یکی به صورت اون یکی مشت می‌زنه.
- A: توپ دوستانه · B: ضربه آزاد غیرمستقیم برای پرسپولیس · C: پنالتی برای پرسپولیس + کارت قرمز
- ✅ **C.** A physical offence against a **team-mate** inside the field → direct free kick or penalty. Striking anyone is violent conduct → red. Yes: your own players fighting can give the other team a penalty.
- Law 12.5, Law 12.4 (violent conduct)

### ۲۱. خطا بیرون از زمین
مهاجم پرسپولیس و مدافع استقلال در رقابت سرعت، هر دو از خط دروازه بیرون می‌رن (پشت محوطه‌ی جریمه). مدافع اونجا، بیرون از زمین، مهاجم رو زمین می‌زنه.
- A: پنالتی برای پرسپولیس · B: فقط کارت برای مدافع؛ بازی با توپ دوستانه شروع می‌شه · C: هیچی؛ بیرون از زمین خطا حساب نیست
- ✅ **A.** An offence by a player against an opponent off the field while the ball is in play → free kick on the nearest boundary line; for a direct free kick offence inside the offender's penalty area that becomes a **penalty**.
- Law 12.5

### ۲۲. مدافع زرنگ
مدافع استقلال برای اینکه مهاجم رو آفساید نشون بده عمداً از پشت خط دروازه بیرون می‌ره. مهاجم پاس می‌گیره و گل می‌زنه.
- A: آفساید · B: گل قبوله + کارت زرد برای مدافع · C: گل قبوله، بدون کارت
- ✅ **B.** A defender who leaves the field without permission counts as standing on the goal line for offside until the next stoppage; deliberately leaving → caution at the next stoppage.
- Law 11.4

### ۲۳. مهاجم پنهان
مهاجم پرسپولیس برای فرار از آفساید از پشت دروازه بیرون می‌ره، بعد برمی‌گرده تو زمین و گل می‌زنه.
- A: گل · B: آفساید · C: کارت زرد و گل
- ✅ **B.** An attacker who stepped off and comes back into play is treated as standing on the goal line → offside.
- Law 11.4

### ۲۴. مهاجم توی تور
یه مهاجم استقلال بعد از یه برخورد، داخل دروازه (پشت خط) نشسته. هم‌تیمیش شوت می‌زنه و توپ از کنارش وارد گل می‌شه؛ دروازه‌بان هم دیدش رو از دست نداده.
- A: گل قبوله · B: آفساید، گل مردود · C: گل قبوله + کارت زرد برای مهاجمِ توی دروازه
- ✅ **A.** An attacker stationary inside the goal as the ball goes in → goal, unless he commits an offside offence (e.g. blocks the keeper's view) or a foul.
- Law 11.4

### ۲۵. ترفند سر
مدافع پرسپولیس توپ رو با پا بالا می‌زنه و با سر به دروازه‌بانش برمی‌گردونه. دروازه‌بان با دست می‌گیره.
- A: ادامه‌ی بازی؛ با سر آزاده · B: ضربه آزاد غیرمستقیم برای استقلال، بدون کارت · C: ضربه آزاد غیرمستقیم برای استقلال + کارت زرد مدافع
- ✅ **C.** A deliberate trick to get round the back-pass rule → indirect free kick and a caution, whether or not the keeper handles it.
- Law 12.2, Law 12.4

### ۲۶. توپ ترکید
شوت محکم مهاجم استقلال تو هوا به تیرک می‌خوره، توپ پاره می‌شه و توپِ بادخالی آروم می‌غلته تو گل.
- A: گل · B: توپ دوستانه با توپ جدید · C: ضربه دروازه
- ✅ **B.** A ball that becomes defective → stop, restart with a dropped ball.
- Law 2.2
- Twist: if it bursts **during a penalty**, on its way forward before touching anything → penalty retaken.

### ۲۷. دوازده نفر
پرسپولیس گل می‌زنه. قبل از شروع مجدد، داور چهارم می‌گه یه ذخیره بدون اینکه بازیکن تعویضی بیرون بره وارد شده — و پاس گل رو همون داده.
- A: گل مردوده، ضربه آزاد مستقیم برای استقلال · B: گل مردوده، توپ دوستانه · C: گل قبوله؛ اشتباه از داور چهارم بوده
- ✅ **A.** Extra person of the scoring team who interfered → goal disallowed, direct free kick from the extra person's position.
- Law 3.9
- Twist: if the extra man just stood there and did nothing → goal stands. If you only find out **after the kick-off** → the goal can't be cancelled; report it to the federation.

### ۲۸. ضربه دروازه و باد
باد شدید آزادی. ضربه دروازه‌ی دروازه‌بان استقلال تو هوا برمی‌گرده و بدون لمس کسی می‌ره تو دروازه‌ی خودش.
- A: گل برای پرسپولیس · B: تکرار ضربه دروازه · C: کرنر برای پرسپولیس
- ✅ **C.** If a goal kick enters the kicker's own goal directly → corner kick to the opponents.
- Law 16

### ۲۹. توپ دوستانه‌ی طلایی
بازی برای مصدومیت متوقف شده. توپ دوستانه برای پرسپولیس بیرون محوطه. بازیکن پرسپولیس بدون مکث شوت می‌زنه، توپ مستقیم می‌ره تو گل استقلال.
- A: گل · B: ضربه دروازه برای استقلال · C: تکرار توپ دوستانه
- ✅ **B.** A dropped ball that enters the goal without touching at least two players → goal kick (opponents' goal) or corner kick (own goal).
- Law 8.2

### ۳۰. ده به یازده
بازی به پنالتی کشیده. استقلال یه اخراجی داشته و ۱۰ نفره است، پرسپولیس ۱۱ نفر.
- A: یازده به ده؛ هر یازده نفر پرسپولیس می‌زنن · B: پرسپولیس یه نفر رو کنار می‌ذاره؛ داور انتخاب می‌کنه کی · C: پرسپولیس یه نفر رو کنار می‌ذاره؛ خودش انتخاب می‌کنه کی
- ✅ **C.** The team with more players must reduce to the same number and name who is excluded. (Yes — they get to drop their worst penalty taker.)
- Law 10.3

### ۳۱. دروازه‌بان مصدوم در پنالتی‌ها
وسط پنالتی‌ها، دروازه‌بان پرسپولیس مصدوم می‌شه. همه‌ی تعویض‌ها انجام شده.
- A: شماره‌ی ۱۸ که کنار گذاشته شده می‌تونه بیاد تو دروازه · B: فقط یکی از بازیکن‌های داخل زمین می‌تونه بره تو دروازه · C: دروازه‌بان ذخیره از نیمکت میاد؛ مصدومیت دروازه‌بان استثناست
- ✅ **A.** An injured keeper may be replaced by a player excluded to equalise numbers, or by a named substitute if subs remain (here all five are used, so no bench keeper). If neither exists, any eligible player may change places with the goalkeeper.
- Law 10.3

### ۳۲. اخراج در گرم‌کردن
بعد از تحویل لیست، کاپیتان استقلال تو گرم‌کردن به داور توهین می‌کنه و اخراج می‌شه.
- A: استقلال ۱۰ نفره بازی می‌کنه · B: یه ذخیره جاش میاد، از سهمیه‌ی تعویض کم نمی‌شه · C: یه ذخیره جاش میاد ولی یه تعویض می‌سوزه
- ✅ **B.** Sent off after the team list and before kick-off → replaced by a named substitute; the number of substitutions is not reduced (but the bench is one name shorter).
- Law 3.6

### ۳۳. جوانمردی یا قانون؟
بازیکن استقلال مصدوم شده؛ پرسپولیس توپ رو عمداً بیرون می‌زنه. استقلال اوت رو برنمی‌گردونه، حمله می‌کنه و گل می‌زنه.
- A: گل قبوله · B: گل مردوده · C: گل قبوله ولی بازیکن کارت زرد می‌گیره
- ✅ **A.** Returning the ball is a custom, not a Law. The referee can't cancel a legal goal for being unsporting. (The discussion episode: «قانون یا جوانمردی؟» — let the comments fight.)
- No Law requires it; Law 10.1 (goal scored)

### ۳۴. کرنر نامرئی
کرنرزن پرسپولیس فقط نوک پاش رو به توپ می‌زنه و دور می‌شه. هم‌تیمیش توپ رو برمی‌داره و دریبل‌زنان تا دروازه می‌ره و گل می‌زنه؛ استقلالی‌ها فکر می‌کردن کرنر هنوز زده نشده.
- A: تکرار کرنر؛ کرنر زده نشده بود · B: ضربه آزاد غیرمستقیم برای استقلال · C: گل قبوله
- ✅ **C.** The ball is in play when it is kicked and clearly moves. If it really moved, it's live — a trick, but a legal one.
- Law 17

### ۳۵. پنج ثانیه
۹۰+۳، استقلال ۱–۰ جلوئه. بازیکنش هی اوت رو لفت می‌ده. تو شمارش پنج ثانیه رو شروع می‌کنی و تموم می‌شه.
- A: کارت زرد و همون تیم اوت رو می‌زنه · B: اوت به پرسپولیس می‌رسه · C: ضربه آزاد غیرمستقیم برای پرسپولیس
- ✅ **B.** New in 2026/27: after a visible five-second countdown, the throw-in goes to the other team (caution only if the delay continues). For a goal kick, the same countdown gives the opponents a **corner**.
- Law 15, Law 16

### ۳۶. مصدوم عجول
مهاجم پرسپولیس کف زمین می‌افته، بازی برای درمان قطع می‌شه. بعد از شروع مجدد، فوراً می‌خواد برگرده تو زمین چون حمله‌ی خطرناکی در جریانه.
- A: تا توقف بعدی نمی‌تونه برگرده · B: با اجازه‌ی داور فوراً برمی‌گرده · C: باید یک دقیقه بعد از شروع مجدد صبر کنه
- ✅ **C.** A player whose injury stopped or delayed play must leave and may only come back one minute after play restarts (with permission, from the touchline while the ball is in play).
- Law 5

---

## Season arcs

- **Pairs that build on each other:** 1→2, 3→4, 9→10, 13 (penalty) → 30–31 (shoot-out),
  21→22→23 (the boundary-line trilogy).
- **Finale (ep. 37+):** a compilation «سخت‌ترین ۵ تا» re-asking the five episodes with the most
  wrong votes, then a live-style "referee exam" with 10 rapid questions.
- **Season 2 seeds:** handball cases, VAR protocol (what can and can't be reviewed after a
  restart), offside "interfering with an opponent", the captain-only rule, temporary dismissals
  in grassroots football, goalkeeper changes during a penalty.

## First episode to produce

Start with **ep. 1 (نیمکت‌نشین روی خط)**: it is the case the channel was conceived around, the
answer surprises (red card for a substitute), and it sets up ep. 2 in the same set. Because there
is no previous verdict, ep. 1 opens on a one-line intro instead: «هر هفته یه صحنه که حتی
گزارشگرها جوابش رو نمی‌دونن. داور تویی.»
