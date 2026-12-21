// Shared visual language of the cross-section shorts. Older series retain their own framing.
export const details = {
  waterLibrary: ["نیمه‌شب کنار آبشار", "غار پشت آبشار", "جلوی پاشش آب", "از سقف تا رودخونه", "دو راه برای هوا", "با نیروی آبشار", "اهرم و قرقره", "برگهٔ امانت", "کتابخونهٔ پشت آبشار"],
  chaparRelay: ["چشم به بند قرمز", "دورهٔ هخامنشی", "همون سوار قبلی", "پاهای اسب رو ببین", "اسب تازه، سوار تازه", "ایستگاه به ایستگاه", "حتی در تاریکی", "آخرین ایستگاه", "از سارد تا شوش"],
  fenjan: ["سه تا لیس!", "دو باغ و یک قنات", "پیشِ میراب", "رازِ سوراخِ کاسه", "سنگ‌ریزهٔ اول", "فنجون دوم", "هر لیس، چند قطره", "مسیر آب عوض شد", "مزدِ دیشب"],
  bazaarLift: ["از بازار تا بام", "نرسیده به خونه", "دو سرِ یک طناب", "جلوی میوه‌فروشی", "باغچهٔ تشنه", "مخزنِ بالابر", "میوه بالا، آب پایین", "شرطِ ارسال رایگان"],
  aftab: ["فقط همین صندلی", "تهِ دره", "از قله تا میدان", "پنجرهٔ نونوایی", "یه دور دیگه", "آینهٔ موتوردار", "سه آینه، سه پرتو", "حالا چی؟"],
  chapar: ["نامه یا سوار؟", "راه شاهی", "ایستگاه اول", "روی اسب دوم", "تعویض سوار", "مسیر چاپارها", "بندِ قرمز", "دورهٔ هخامنشی", "فرستنده کیه؟"],
  sunseat: ["دو استکان چای یکسان", "شکاف بین قله‌ها", "آینه روی کوه", "پنجرهٔ نونوایی", "پایهٔ موتوردار", "ردیابی خورشید", "سه آینه، سه پرتو", "حالا چی؟"],
  falls: [
    "نیمه‌شب کنار آبشار",
    "غاری در دل کوه",
    "سپرِ پاشش آب",
    "راه خروج قطره‌ها",
    "ورودی و خروجی جدا",
    "نیرو از گردش آب",
    "سبد و قرقره",
    "اولین سفارش",
    "کتابخونهٔ پشت آبشار",
  ],
  tideoven: [
    "همون نشونیِ همیشگی",
    "جزر و مد",
    "بدنهٔ توخالی",
    "سمت راست پایین‌تره",
    "تنور در مرکز",
    "حرکت فقط بالا و پایین",
    "یک سر آزاد، یک سر ثابت",
    "صبح روز بعد",
    "نونوایی روی آب",
  ],
  spiral: [
    "به بادکنک دقت کن",
    "مسیر کوتاه‌تر",
    "چرخ‌ها درجا می‌زنن",
    "درّه و دریاچه",
    "راه بلند در جای کم",
    "شیب ملایم در دل کوه",
    "مسیر بالا و مسیر پایین",
    "دنبال چراغ قطار برو",
    "رازِ کوه",
  ],
  yalda: [
    "وسطِ برف",
    "روی شیب تپه",
    "گلخانهٔ گود",
    "ذخیرهٔ گرما در سنگ",
    "پشت تپه",
    "دو مسیر جدا",
    "گرما زیر ریشه‌ها",
    "گرده‌افشانی دستی",
    "هندونهٔ گِرد",
  ],
  cake: [
    "دو طرف دره",
    "سیم قدیمیِ باغ",
    "سهم ماهی!",
    "چرخش دور حلقه",
    "عروسک‌های قندی",
    "بندِ برگشت",
    "میزِ عروسی",
    "دو مسافر جا موندن",
  ],
  bagel: [
    "یک نون کم شده",
    "کی کنار سینیه؟",
    "شماره با کنجد",
    "جای نون‌ها عوض شد",
    "ردِ زنگوله",
    "دستهٔ سایه‌بون",
    "ناودونِ خشک",
    "فردا همین ساعت",
  ],
  rain: [
    "پردهٔ اول",
    "مشکلِ سینی",
    "دونه‌ها بین میخ‌ها",
    "لرزش ورق فلزی",
    "روی زمینهٔ تاریک",
    "مسیر برگشت پشت صحنه",
    "نامه باز شد",
    "پشت ردیف اول",
  ],
  elevator: [
    "از بازار تا بام",
    "سبد با بار",
    "وزنهٔ تعادل",
    "پایین کوه",
    "از سرچشمه",
    "کابین سنگین‌تر",
    "آبیاری بازار",
    "سفارش تازه",
  ],
  echo: [
    "سه نت از کوه",
    "امتحان صدا",
    "نوبتِ آب",
    "از کوچه تا آسیاب",
    "نیروی جریان آب",
    "میخ و تیغه",
    "دست‌خط مادربزرگ",
    "آخرین سه نت",
  ],
};
export function cutawayEdit(scene, beats, overlays, time, caps, spec) {
  const info = spec.beats.every(b => b.detail?.trim()) ? spec.beats.map(b => b.detail) : details[scene];
  if (!info) return null;
  if (beats.length !== info.length) throw Error("Check story labels for " + scene);
  overlays.length = 0;
  const base = { type: "translation", font: "Vazirmatn", direction: "rtl", x: 540 };
  for (const [i, b] of time.beats.entries()) {
    const duration = b.frames,
      head = i === 0 || i === time.beats.length - 1;
    const offset = scene === "sunseat"
      ? [0, .34, .29, .62, .57, .13, .19, .41][i]
      : head ? (i === 0 ? 0 : .57) : .32;
    const labelWord = spec.beats[i].label_word;
    const start = labelWord == null ? Math.round(duration * offset) : beats[i].words[labelWord];
    if (!Number.isInteger(start)) throw Error("Invalid label word in " + b.id);
    const length = Math.min(Math.round(duration * 0.42), head ? 98 : 84, duration - start - 2);
    const label = spec.beats[i].label;
    overlays.push({
      ...base,
      from: b.start_frame + start,
      frames: length,
      y: 335,
      width: Math.min(792, Math.max(head ? 552 : 408, Math.max(label.length * 31, info[i].length * 20) + 89)),
      height: head ? 157 : 139,
      fontSize: head ? 64 : 55,
      words: [{ at: 0, text: label }],
      detail: info[i],
    });
    beats[i].marker = [start, start + length];
    const words = caps.slice(...b.words);
    // Optional one-based phrase boundaries let a script keep short verbs with their subject.
    const ends = spec.beats[i].caption_ends;
    if (ends && (!Array.isArray(ends) || ends.at(-1) !== words.length ||
      ends.some((n,k) => !Number.isInteger(n) || n <= (ends[k-1] ?? 0)))) throw Error("Bad caption boundaries in " + b.id);
    const phrases = [];
    for (let j = 0; j < words.length;) {
      const from = j === 0 ? b.start_frame : Math.round(words[j].start * time.fps);
      const group = [];
      let letters = 0;
      const stop = ends?.[phrases.length];
      while (j < words.length && (ends ? j < stop : group.length < 3)) {
        const w = words[j],
          wlen = w.text.replace(/[\u064b-\u065f\u200c]/gu, "").length;
        if (!ends && group.length >= 2 && letters + wlen > 18) break;
        group.push({ text: w.text, at: Math.max(0, Math.round(w.start * time.fps) - from) });
        letters += wlen;
        j++;
        if (ends) continue;
        if (/[؟!،.…]$/u.test(w.text) || (words[j] && words[j].start - w.end > 0.32)) break;
      }
      phrases.push({ from, words: group, width: Math.max(318, Math.min(754, 182 + letters * 34)) });
    }
    for (const [j, g] of phrases.entries()) {
      const end = phrases[j + 1]?.from ?? b.start_frame + duration;
      overlays.push({ ...base, ...g, frames: end - g.from, height: 126, fontSize: 76, y: 1322, accent: "#ffdb78" });
    }
  }
  return { style: "none", font: "Vazirmatn" };
}
