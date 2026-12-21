import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tsImport } from "tsx/esm/api";
import { parse } from "yaml";
import assert from "node:assert/strict";
const { loadReelData, briefGates, beatsGates } = await tsImport("../../src/lib/gates.ts", import.meta.url);
const { scriptWords } = await tsImport("../../src/lib/timing.ts", import.meta.url);
const { storyboard } = await tsImport("../../src/three/chetoori/schema.ts", import.meta.url);
const root = fileURLToPath(new URL(".", import.meta.url));
const dest = join(root, "../../out/chetoori/studio");
mkdirSync(dest, { recursive: true });
const dir = join(root, "episodes");
const selection = new Set(process.argv.slice(2));
for (const id of selection) assert(/^\d{2,3}$/.test(id), "Use episode numbers, e.g. 28 29 30 31");
const filename = selection.size ? "scenarios-" + [...selection].sort().join("-") : "scenarios";
const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const effects = {
  tap: "ضربه",
  clack: "تق‌تق",
  dust: "خاک",
  puff: "پُف",
  wind: "باد",
  sweep: "حرکت سریع",
  chime: "زنگ روشن",
  pluck: "ساز زهی",
  plink: "تک‌نت",
  drop: "قطره",
  purr: "صدای گربه",
  build: "ساخت‌وساز",
  water: "آب",
  ice: "یخ",
  finish: "موسیقی پایان",
};
const books = [],
  used = new Set();
for (const name of readdirSync(dir)
  .filter((n) => /^\d+-/.test(n))
  .sort()) {
  if (selection.size && !selection.has(name.split("-")[0])) continue;
  const folder = join(dir, name),
    data = loadReelData(folder);
  const checks = [...briefGates(data), ...beatsGates(data)];
  for (const g of checks) assert.equal(g.status, "pass", name + " " + g.id + " " + g.detail);
  const spec = parse(readFileSync(join(folder, "reel.yaml"), "utf8"));
  const id = name.split("-")[0];
  assert.equal(spec.slug, "chetoori-" + id);
  assert(!used.has(id));
  used.add(id);
  let last,
    words = 0;
  const shots = spec.beats.map((b, i) => {
    const w = scriptWords({ beats: [b] });
    const start = Math.round(words / 2.5);
    words += w.length;
    assert(b.on_screen && b.label && b.vo);
    assert.equal(b.view[0][0], 0);
    assert.equal(b.view.at(-1)[0], 1);
    if (last) assert.deepEqual(b.view[0].slice(1), last);
    last = b.view.at(-1).slice(1);
    b.view.forEach(([u, x, y, z], k) => assert([u, x, y, z].every(Number.isFinite) && z > 0 && (!k || u > b.view[k - 1][0])));
    assert(w.length / 2.5 / (b.cuts + 1) <= 4);
    const sound = b.cues
      .map(([k, a]) => {
        assert(w[k] && effects[a] && Number.isInteger(k));
        return effects[a] + " روی «" + w[k].text.replace(/[!؟،.«»…]/g, "") + "»";
      })
      .join(" و ");
    return { ...b, start, sound, words: w.map((_, k) => k * 12) };
  });
  storyboard.parse({ scene: spec.scene, beats: shots });
  const seconds = Math.round(words / 2.5);
  books.push({ id, title: spec.title.split("·").at(-1).trim(), path: name, logline: spec.logline, shots, seconds, words });
  console.log(id, shots.length + " beats", words + " words", seconds + "s estimated");
}
if (selection.size) assert.equal(books.length, selection.size, "An episode number was not found");
const clipTime = (s) => fa(String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"));
const nav = books.map((b) => `<a href="#ep${b.id}"><i>${fa(b.id)}</i><span>${escape(b.title)}</span></a>`).join("");
const stories = books
  .map(
    (b) => `<article id="ep${b.id}">
  <header><span>قسمت ${fa(b.id)}</span><span>حدود ${fa(b.seconds)} ثانیه</span><span>${fa(b.words)} کلمه</span></header>
  <h2>${escape(b.title)}</h2>
  <div class="lead">${escape(b.logline)}</div>
  <section>${b.shots.map((s) => `<p>${escape(s.vo)}</p>`).join("")}</section>
  <details><summary>تصویر و صدا · ${fa(b.shots.length)} نما</summary>
  ${b.shots.map((s) => `<div class="shot"><time dir="ltr">${clipTime(s.start)}</time><div><strong>${escape(s.label)}</strong><div>${escape(s.on_screen)}</div><small>${escape(s.sound)}</small></div></div>`).join("")}</details>
  <footer><a href="#contents">برگشت به فهرست ↑</a></footer>
</article>`,
  )
  .join("");
const html = `<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>چطوری ساختنش؟ | فیلم‌نامه‌ها</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:24px}body{margin:0;color:#122d38;background:#f6f2e9;font:18px/2 Tahoma,"Geeza Pro",Arial,sans-serif}
main{width:min(920px,92%);margin:38px auto 70px}nav,article{margin:0 0 34px;border-radius:22px;padding:clamp(22px,5vw,56px)}
nav{background:#0b3641;color:#fff4d9}nav h1{font-size:clamp(31px,5vw,49px);line-height:1.55;margin:5px 0 8px}nav p{color:#d1e4dc;font-size:16px;margin:0 0 25px}
nav strong{font-size:15px;color:#ffcb6b}.index{display:grid;grid-template-columns:1fr 1fr;gap:0 26px}
a{color:inherit;text-decoration:none}.index a{display:flex;align-items:center;gap:13px;border-top:1px solid #ffffff26;min-height:54px;font-size:16px}.index a:hover{color:#ffcb6b}
i{font-style:normal;color:#ffcb6b;font-size:14px}article{background:#fffefa;border:1px solid #e6decb;box-shadow:0 6px 15px #101f2205}
header{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;font-size:14px;color:#536361}header span:first-child{background:#0a6664;color:white;font-weight:bold;border-radius:9px;padding:1px 12px}
h2{font-size:clamp(26px,4vw,36px);margin:17px 0 9px;line-height:1.55}.lead{border-right:4px solid #e39b34;padding:0 15px;color:#10665e;font-weight:bold;line-height:1.85}
section{margin:24px 0}section p{margin:0 0 12px}details{border-block:1px solid #ddd6c9}summary{cursor:pointer;padding:12px 0;color:#085d5c;font-weight:bold;font-size:16px}
.shot{display:grid;grid-template-columns:60px 1fr;gap:8px;font-size:16px;padding:13px 0;border-top:1px solid #ece7de}time{color:#8f5106;text-align:right}small{color:#0a6664}footer{margin-top:20px;font-size:14px;color:#52686a}
@media(max-width:680px){.index{grid-template-columns:1fr}main{margin-top:16px}body{font-size:17px}.index a{min-height:48px}}
@media print{body{font-size:12pt;background:white}main{width:100%;margin:0}article,nav{break-before:page;border:0;padding:0;box-shadow:none;background:white;color:black}nav p,i,nav strong{color:#135652}footer,details{display:none}.index a{min-height:40px}}
</style>
<main><nav id="contents"><strong>فیلم‌نامه‌های فارسی · ${fa(books.length)} داستان تازه</strong><h1>چطوری ساختنش؟</h1>
<p>برای خواندن متن گویندگی روی عنوان بزنید. پایین هر داستان، جزئیات تصویر و صدا را باز کنید. زمان‌ها تقریبی‌اند.</p><div class="index">${nav}</div></nav>${stories}</main></html>`;
writeFileSync(join(dest, filename + ".html"), html);
const md =
  "# چطوری ساختنش؟\n\n" +
  books.map((b) => "## " + fa(b.id) + " · " + b.title + "\n\n" + b.shots.map((s) => s.vo).join("\n\n")).join("\n\n");
writeFileSync(join(dest, filename + ".md"), md + "\n");
const total = books.reduce((n, b) => n + b.shots.length, 0);
console.log("PASS", books.length, "scripts", total, "shots", dest);
