import { copyFileSync, constants, existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { parse } from "yaml";
import { tsImport } from "tsx/esm/api";
import { singlePost } from "./single-post.mjs";
import { films } from "./film-list.mjs";

const { loadReelData, briefGates, beatsGates, voGates, editGates, assetsGates } = await tsImport(
  "../../src/lib/gates.ts",
  import.meta.url,
);
const { deliveryReady } = await tsImport("../../src/lib/qa.ts", import.meta.url);
const root = fileURLToPath(new URL("../../", import.meta.url));
const single = singlePost(process.argv[2]);
if (process.argv[2] && !single) throw Error("No individual post for " + process.argv[2]);
const dest = join(root, single ? "out/chetoori" : "out/chetoori/9-reels"),
  info = join(dest, single ? "instagram" : "extras");
mkdirSync(info, { recursive: true });
const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const pad = (n) => String(n).padStart(2, "0");
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
function subStamp(frame) {
  const ms = Math.round((1000 * frame) / 30);
  return "00:" + pad(Math.floor(ms / 60000)) + ":" + pad(Math.floor(ms / 1000) % 60) + "," + String(ms % 1000).padStart(3, "0");
}
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
function videoInfo(path) {
  return JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", path]));
}
const manifest = (single ? [single] : films).map(({ id, copy, title, prompt }, i) => {
  const dir = join(root, "reels", "chetoori-" + id),
    data = loadReelData(dir);
  const checks = [briefGates, beatsGates, voGates, editGates, assetsGates].flatMap((fn) => fn(data));
  for (const check of checks) if (check.status === "fail") throw Error(id + " " + check.detail);
  const spec = parse(readFileSync(join(dir, "reel.yaml"), "utf8"));
  const timing = data.timing.value,
    edit = data.edit.value;
  const file = single ? id + " - " + title.join(" ").replaceAll("ِ", "") + ".mp4" : pad(i + 1) + " - " + spec.title.split("·").at(-1).trim() + ".mp4";
  const movie = join(dir, "out", "chetoori-" + id + ".mp4");
  assert(existsSync(movie) && existsSync(join(info, id + ".jpg")), id + " missing media or cover");
  assert(statSync(movie).mtimeMs >= statSync(join(dir, "timing.json")).mtimeMs, id + " is stale");
  const probe = videoInfo(movie),
    v = probe.streams.find((s) => s.codec_type === "video"),
    a = probe.streams.find((s) => s.codec_type === "audio");
  assert(
    deliveryReady(v) &&
      v.width === 1080 &&
      v.height === 1920 &&
      v.r_frame_rate === "30/1" &&
      Number(v.nb_frames) === timing.total_frames,
  );
  assert(a.codec_name === "aac" && a.sample_rate === "48000" && Math.abs(Number(a.duration) - timing.total_s) < 0.06);
  const dst = join(dest, file);
  copyFileSync(movie, dst, constants.COPYFILE_FICLONE);
  const digest = sha(movie);
  assert.equal(sha(dst), digest);
  const lines = edit.overlays.filter((o) => o.type === "translation" && !o.detail);
  for (const [k, line] of lines.entries()) assert.equal(line.from + line.frames, lines[k + 1]?.from ?? timing.total_frames);
  const subs = lines
    .map((o, j) =>
      [j + 1, subStamp(o.from) + " --> " + subStamp(o.from + o.frames), o.words.map((w) => w.text).join(" ")].join("\n"),
    )
    .join("\n\n");
  writeFileSync(join(info, id + ".srt"), subs + "\n");
  writeFileSync(join(info, id + "-caption.txt"), copy + "\n");
  const name = title.join(" ");
  const script = spec.beats
    .map(
      (b, j) =>
        "### " +
        fa(j + 1) +
        " · " +
        b.label +
        " · " +
        fa(subStamp(timing.beats[j].start_frame).slice(3, 8)) +
        "\n\n" +
        b.vo +
        "\n\n*" +
        b.on_screen +
        "*",
    )
    .join("\n\n");
  writeFileSync(join(info, id + "-script.md"), "# " + name + "\n\n" + script + "\n");
  console.log("Verified", file, timing.total_frames, lines.length, "phrases");
  return { id, name, file, prompt, copy, script, frames: timing.total_frames, seconds: timing.total_s, sha256: digest };
});
if (single) {
  writeFileSync(join(info, single.id + "-manifest.json"), JSON.stringify(manifest[0], null, 2) + "\n");
  process.exit(0);
}
writeFileSync(
  join(info, "manifest.json"),
  JSON.stringify(
    manifest.map(({ script, copy, ...item }) => item),
    null,
    2,
  ) + "\n",
);
writeFileSync(
  join(info, "four-stories.md"),
  "# چهار قصهٔ تازه\n\n" +
    manifest
      .slice(0, 4)
      .map((b) => "## " + b.name + "\n\n" + b.script)
      .join("\n\n") +
    "\n",
);
const frameCount = manifest.reduce((sum, m) => sum + m.frames, 0);
const duration = (seconds) => fa(pad(Math.floor(Math.round(seconds) / 60)) + ":" + pad(Math.round(seconds) % 60));
const tiles = (a, b) =>
  manifest
    .slice(a, b)
    .map(
      ({ id, name, file, prompt, seconds, copy }, j) => `
<article>
  <a class="thumb" href="${encodeURIComponent(file)}" aria-label="پخش ${escape(name)}">
    <img alt="${escape(name)}" width="1080" height="1920" src="extras/${id}.jpg">
    <span dir="ltr">▶　${duration(seconds)}</span>
  </a>
  <div class="info">
    <small>فیلم‌نامهٔ ${fa(id)}</small>
    <h3><a href="${encodeURIComponent(file)}">${escape(name)}</a></h3>
    <div><a href="extras/stories.html#s${id}">فیلم‌نامه</a><a href="extras/${id}.jpg">جلد</a><a href="extras/${id}.srt">زیرنویس</a></div>
    <details><summary>کپشن پیشنهادی</summary><p>${escape(copy)}</p><a href="extras/${id}-caption.txt">فایل متنی</a></details>
  </div>
</article>`,
    )
    .join("");
const page = `<!doctype html>
<html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>حالا چی؟ · ۹ انیمیشن فارسی</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0a1c29;color:#f9f0d7;font:17px/1.76 Tahoma,"Geeza Pro",Arial,sans-serif}
main{width:min(1160px,93%);margin:38px auto 80px}h1,h2,h3,p{margin:0}a{color:inherit;text-decoration:none}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #264958;padding-bottom:24px}
h1{font-size:clamp(34px,6vw,67px);line-height:1.28;color:#ffd069}header b{color:#8ce4da}header p{font-size:16px}
h2{font-size:clamp(23px,3vw,31px);margin:30px 0 15px}h2 i{font-style:normal;color:#66daca;margin-left:12px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;align-items:start}
article{overflow:hidden;border-radius:20px;background:#102e3e;border:1px solid #285064}
.thumb{position:relative;display:block}.thumb img{width:100%;height:auto;display:block}
.thumb span{position:absolute;bottom:15px;left:15px;background:#051320dc;color:white;font:600 14px/1.5 Arial;border-radius:23px;padding:7px 13px;border:1px solid #7acdb94d}
.thumb:hover span,.thumb:focus-visible span{background:#ffcf61;color:#0b2433}
.info{padding:12px 19px 16px}.info small{color:#97bfc4}.info div{display:flex;gap:16px;flex-wrap:wrap;font-size:14px;color:#84e0d0;margin:6px auto 12px}
h3{font-size:19px;line-height:1.6}a:hover{color:#ffd069}details{border-top:1px solid #345060;padding-top:10px;font-size:15px}
summary{cursor:pointer;color:#ffdc91}details p{white-space:pre-line;user-select:all;line-height:1.75;margin:10px 0}details a{color:#77dbc8}
@media(min-width:1080px){.archive{grid-template-columns:repeat(5,1fr);gap:14px}.archive .info{padding-inline:13px}} @media(max-width:930px){.grid{grid-template-columns:repeat(3,1fr)}}@media(max-width:710px){.grid{grid-template-columns:1fr 1fr;gap:12px}.info{padding:10px 13px}h3{font-size:17px}.info div{gap:9px}}@media(max-width:430px){.grid{grid-template-columns:1fr}main{width:89%;margin-top:22px}}
</style>
<main><header><div><h1>حالا چی؟</h1><p>برای پخش هر فیلم روی جلدش بزن.</p></div><div><b>۹ انیمیشن فارسی · <bdi dir="ltr">${duration(frameCount / 30)}</bdi></b><p>گویندگی فارسی و زیرنویس هماهنگ با تصویر</p></div></header>
<h2><i>۰۱</i>چهار قصهٔ تازه</h2><div class="grid">${tiles(0, 4)}</div>
<h2><i>۰۲</i>پنج قصه از آرشیو</h2><div class="grid archive">${tiles(4, 9)}</div>
</main></html>`;
writeFileSync(join(dest, "index.html"), page);
const storyLinks = manifest.map(({ id, name }) => `<a href="#s${id}">${fa(id)} · ${escape(name)}</a>`).join("");
const blocks = manifest
  .map(({ id, name, file, script, seconds }, i) => {
    const cuts = script
      .split(/^### /m)
      .filter(Boolean)
      .map((s) => {
        const [stamp, voice, action] = s.trim().split("\n\n");
        return `<section><b>${escape(stamp)}</b><p>${escape(voice)}</p><aside>${escape(action.slice(1, -1))}</aside></section>`;
      })
      .join("");
    return `<article id="s${id}"><header><img src="${id}.jpg" alt=""><div><a href="#top">فهرست قصه‌ها ↑</a><br><small>${i < 4 ? "قصهٔ تازه" : "از آرشیو"} · قسمت ${fa(id)} · <bdi dir="ltr">${duration(seconds)}</bdi></small><h2>${escape(name)}</h2>
 <a href="../${encodeURIComponent(file)}">تماشای ویدیو</a> · <a href="${id}-script.md">فایل متن</a></div></header>${cuts}<a href="#top">بازگشت به فهرست ↑</a></article>`;
  })
  .join("");
const book = `<!DOCTYPE html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>حالا چی؟ · فیلم‌نامه و راهنمای تصویر</title>
<style>
body{background:#f7f0e2;color:#132b3b;font:18px/1.94 Tahoma,"Geeza Pro",Arial,sans-serif;margin:0}main{width:min(92%,860px);margin:28px auto}
nav, article{background:#fffdfa;padding:clamp(16px,4vw,36px);border:1px solid #e8dfcd;border-radius:20px;margin-bottom:26px}
nav{background:#0b3141;color:#f8eaca}a{color:#0b675c;text-decoration:none}a:hover{text-decoration:underline}nav a{display:block;color:#ffdd85;font-size:16px;padding:4px}
h1,h2,p{margin:0}p{margin:6px 0}article header{display:flex;align-items:center;gap:22px;margin-bottom:24px}header img{width:125px;border-radius:14px}small{color:#586c78}
section{padding:18px 0;border-top:1px solid #e4dccf;break-inside:avoid}aside{font-size:15px;color:#516471;padding-right:12px;border-right:3px solid #e6a543}b{color:#0b675c;font-size:16px}
@media screen{main:has(article:target) nav,main:has(article:target) article:not(:target){display:none}main:has(article:target){margin-top:0}}
@media(max-width:570px){header img{width:88px}h2{font-size:22px}body{font-size:17px}}@media print{body{background:white}nav,a{display:none}article{break-before:page;border:0}}
</style><main><nav id="top"><h1>حالا چی؟</h1><p>متن گویندگی و راهنمای تصویر · ترتیب زمان‌ها مطابق نسخهٔ نهایی فیلم است.</p><h3>چهار قصهٔ تازه</h3>${storyLinks.replace('<a href="#s04">', '<h3>پنج قصهٔ آرشیوی</h3><a href="#s04">')}</nav>${blocks}</main></html>`;
writeFileSync(join(info, "stories.html"), book);
console.log("Total frames", frameCount, "duration", frameCount / 30, "seconds");
