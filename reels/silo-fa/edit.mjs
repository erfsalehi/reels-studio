import { readFileSync as read, writeFileSync as save } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const time = JSON.parse(read("timing.json")),
  caps = JSON.parse(read("audio/captions.json"));
if (time.total_frames !== 2127) throw Error("Run sync.mjs for the source frame count.");
const phrases = {
  raid: [3, 3, 2, 2, 2, 3, 3],
  floor: [3, 4, 2, 3, 2, 2, 2],
  candle: [2, 2, 3, 3, 2],
  air: [2, 2, 2, 2, 3],
  empty: [1, 3, 2, 2, 2],
  cone: [2, 3, 1, 3, 2, 3],
  hollow: [2, 2, 2, 2],
  sand: [4, 2, 2, 2, 2, 2, 3],
  smoke: [2, 3, 3, 2],
  pen: [3, 3, 3, 2, 3, 2],
  camp: [2, 2, 3, 1],
  tunnel: [3, 2, 3, 3],
  weight: [3, 3, 3, 1, 3, 2],
  heap: [3, 3, 2],
  room: [3, 2, 2, 3, 3, 2],
  vault: [2, 3, 2],
};
const groups = [];
for (const beat of time.beats) {
  let i = beat.words[0];
  for (const count of phrases[beat.id]) {
    const words = caps.slice(i, i + count);
    const from = i === 0 ? 0 : Math.round(words[0].start * time.fps);
    groups.push({ from, words: words.map((w) => ({ text: w.text, at: Math.round(w.start * time.fps) - from })) });
    i += count;
  }
  if (i !== beat.words[1]) throw Error("Check phrase boundaries in " + beat.id);
}
const common = { type: "translation", font: "Vazirmatn", direction: "rtl" };
// Source caption strip at 720x1280: old words sit at y=838. Include the
// bounce on the longest English words and keep the backing on during pauses.
const overlays = groups.map(({ from, words }, i) => {
  const until = groups[i + 1]?.from ?? time.total_frames;
  const wide = from < 2080 && until > 2021;
  return { ...common, from, frames: until - from, x: 540, y: 1258, width: wide ? 708 : 616, height: 140, fontSize: 77, words };
});
// First/last inclusive, centre and dimensions measured on the 720-pixel source.
// Allow the entire old fade to finish before lifting each plate.
const labels = [
  [292, 352, 360, 235, 365, 110, "میلهٔ ۱۲ فوتی", "حدود ۳٫۷ متر"],
  [354, 409, 360, 344, 286, 94, "کف کاذب", "پنهان زیر گندم‌ها"],
  [620, 670, 374, 307, 280, 96, "لولهٔ تنفس", "هوا از دریچهٔ سقف"],
  [877, 931, 360, 317, 277, 94, "قیف تخلیه", "کف شیب‌دار سیلو"],
  [1147, 1198, 360, 332, 305, 96, "لایهٔ ماسه", "صدایی شبیه زمین سفت"],
  [1394, 1456, 360, 345, 279, 94, "هواکش آغل", "هوای ورودی از خوکدونی"],
  [1575, 1636, 360, 235, 390, 110, "تونل ۶۰ فوتی", "حدود ۱۸ متر تا انبار"],
  [1647, 1696, 360, 381, 280, 97, "تونل فرار", "از زیر اردوگاه"],
  [1699, 1759, 360, 235, 407, 110, "۲۰ فوت گندم", "حدود ۶ متر بالای اتاق"],
];
for (const [from, last, x, y, w, h, text, detail] of labels) {
  overlays.push({
    ...common,
    x: x * 1.5,
    y: y * 1.5,
    width: w * 1.5,
    height: h * 1.5,
    from,
    frames: last - from + 1,
    words: [{ text, at: 0 }],
    fontSize: h > 100 ? 62 : 54,
    detail,
    accent: "#ffcf62",
  });
}
save(
  "edit.json",
  JSON.stringify(
    {
      shots: [
        {
          type: "video",
          src: "assets/reference.mp4",
          beat: time.beats.map((b) => b.id),
          grade: { brightness: 1.115, contrast: 1.048, saturation: 1.22 },
        },
      ],
      vo: "audio/vo.wav",
      voVolume: 1,
      sfx: [{ src: "audio/farm.wav", at: 0, volume: 0.62 }],
      captions: "audio/captions.json",
      caption: { style: "none", font: "Vazirmatn" },
      overlays,
    },
    null,
    2,
  ) + "\n",
);
console.log(groups.length, "phrases,", labels.length, "localized labels");
