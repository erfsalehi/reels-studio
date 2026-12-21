# راز زیر سیلو

نسخهٔ فارسی [ویدیوی ارسالی کاربر از @yesjcxo](https://www.instagram.com/reels/Dg4xyf2imJ3/) برای بازبینی داخلی. هر ۲۱۲۷ فریم تصویر اصلی استفاده شده‌ است. صدای انگلیسی کنار گذاشته شده و گفتار فارسی و افکت‌های تازه به تصویر اضافه شده‌اند. تغییرات بصری شامل رنگ، زیرنویس و نُه برچسب فارسی است. ابعاد و سازوکارهای نمایش‌داده‌شده بخشی از روایت اصلی هستند. مجوز بازنشر عمومی اثر اصلی بررسی نشده است.

## Rebuild locally

The source is a local video dependency, excluded from Git. Keep the 720×1280, 30 fps original at `assets/reference.mp4` (SHA-256 `a5ee5c9c309a8fee8481fb869fdd5dba73a2525975896913afd7f930be2a3ecb`). Run these commands in the repository root.

```sh
node reels/silo-fa/sync.mjs
node reels/silo-fa/farm.mjs
node reels/silo-fa/edit.mjs
node reel.mjs check silo-fa
node reels/silo-fa/review.mjs 0 305 361 645 880 1158 1418 1602 1665 1728 2048
node reel.mjs render silo-fa
```

The timing pass always reads the untouched local Persian take from `renders/take/voice.wav` and `renders/take/words.json`. It matches the sixteen `source_s` cues with independent tempo adjustments, then delegates the cut and caption timings to the studio CLI. For a new paid recording, use `node reel.mjs vo silo-fa` and save its fresh `audio/vo.wav` and `audio/vo_words.json` as those two take files before syncing. If the script changes, adjust the phrase lengths in `edit.mjs` to match the new narration.

The translation plates are opaque throughout each interval. Label and caption interiors animate independently so no English words flash during transitions. Existing reels do not need these options.
