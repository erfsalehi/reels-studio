// Build a local copy deck and release plan. No network or publishing actions.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { parse } from "yaml";
import assert from "node:assert/strict";

const root=fileURLToPath(new URL(".",import.meta.url));
const dest=join(root,"../../out/chetoori");
const folder=join(dest,"instagram");
mkdirSync(folder,{recursive:true});
const display="حالا چی؟ | انیمیشن فارسی";
const bio=`سام یه نقشه داره، نُقل یه فکر دیگه 🐾
هر بار یه دردسر تازه، توی یه انیمیشن کوتاه
از «بادگیر» شروع کن 👇`;
const posts=[
 {id:"01",title:"بادگیر",caption:`تابستونِ یزده، کولر نداری، پنجره رو هم که باز می‌کنی فقط خاک میاد تو. حالا چی؟ 🥵

به پرچم بالای بوم دقت کن. سام جوابش رو اون بالا پیدا می‌کنه، نُقل هم خنک‌ترین جای خونه رو!

تو کدوم شهر بادگیر دیدی؟

چطوری ساختنش؟ · ۱
#بادگیر #یزد #معماری_ایرانی #انیمیشن_فارسی #حالا_چی`,
  story:"کدوم زودتر خنک‌ترین جای خونه رو پیدا می‌کنه؟",options:["سام","نُقل"]},
 {id:"02",title:"قنات",caption:`آخرین قطره‌ی آب روستا افتاد توی کاسه‌ی نُقل. آبِ بعدی پای کوهه، اونم زیرِ زمین. چطور بدون پمپ می‌رسونیش اینجا؟ 💧

این بار با یه قطره می‌ریم زیرِ زمین، از چاه مادر تا دمِ خونه.

قبل از دیدن جواب حدس بزن اون چاه‌های ردیف وسط راه به چه دردی می‌خورن.

چطوری ساختنش؟ · ۲
#قنات #آب #معماری_ایرانی #انیمیشن_فارسی #حالا_چی`,
  story:"برای آوردن آب از پای کوه تا روستا، پمپ لازمه؟",options:["حتماً","بستگی به شیب داره"]},
 {id:"03",title:"یخچال خشتی",caption:`وسطِ تیر، توی کویر، برات یخِ زمستون رو آوردن. کجا نگهش داشتن که هنوز آب نشده؟ 🧊

با سام از شبِ یخبندون تا ظهرِ تابستون می‌ریم. حواست به لیوان شربت هم باشه!

برای قسمت بعد کدوم رو می‌خوای؟ کیک عروسی اون‌طرف دره یا معمای نونِ گمشده؟

چطوری ساختنش؟ · ۳
#یخچال_خشتی #کویر #معماری_ایرانی #انیمیشن_فارسی #حالا_چی`,
  story:"قصه‌ی بعدی رو تو انتخاب کن",options:["کیک اون‌طرف دره","دزد ساعت شش"]},
];
const fa=(s)=>String(s).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[d]);
const escape=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const scripts=readdirSync(join(root,"episodes")).filter(d=>/^\d+-/.test(d)).sort().map(d=>{
 const s=parse(readFileSync(join(root,"episodes",d,"reel.yaml"),"utf8"));
 return {id:d.slice(0,2),title:s.title.split("·").at(-1).trim(),idea:s.logline};
});
assert(existsSync(join(dest,"studio/scenarios.html")),"Run scripts.mjs first");
const intro=`نام پیشنهادی
${display}

نام کاربری پیشنهادی
@halachitoon

گزینه‌های جایگزین
@halachi.toon
@halachi.farsi

آزاد بودن نام‌های کاربری تأیید نشده است.

متن بیو
${bio}`;
writeFileSync(join(folder,"profile.txt"),intro+"\n");
const cards=posts.map(({id,title,caption,story,options},i)=>{
 const video=id+" - "+title+".mp4",cover="studio/"+id+".jpg";
 for(const file of [video,cover])assert(existsSync(join(dest,file)),file+" missing");
 const f=id+"-caption.txt";
 writeFileSync(join(folder,f),caption+"\n");
 return `<article><a class="poster" href="../${encodeURIComponent(video)}"><img src="../${cover}" alt="${title}"><span>▶ پخش ویدیو</span></a>
 <div><small>روز ${fa(1+i*2)} · آمادهٔ انتشار</small><h2>${title}</h2>
 <p class="copy">${escape(caption)}</p><div class="links"><a href="${f}">متن کپشن</a><a href="../${cover}">تصویر جلد</a></div>
 <aside><b>نظرسنجی استوری</b> · ${story}<br>${options.join("　 /　 ")}</aside></div></article>`;
}).join("");
const list=scripts.map(({id,title,idea})=>`<li><a href="../studio/scenarios.html#ep${id}"><b>${fa(id)}　${escape(title)}</b><span>${escape(idea)}</span></a></li>`).join("");
const html=`<!DOCTYPE html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>حالا چی؟ | برنامهٔ شروع اینستاگرام</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f1e7;color:#153542;font:17px/1.82 Tahoma,"Geeza Pro",Arial,sans-serif}main{max-width:980px;width:94%;margin:32px auto}a{color:#006965;text-decoration:none}a:hover{text-decoration:underline}
header,article,section{border-radius:23px;margin-bottom:20px;padding:clamp(20px,4vw,36px)}header{color:#fff7e0;background:#0b3841;display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:center}h1,h2,p{margin:0}h1{font-size:44px;line-height:1.55}header a,header strong{color:#ffd47d}header p{padding:7px 0;white-space:pre-line}.bio{padding-right:20px;border-right:1px solid #ffffff3b}header small{color:#b4d7cf}small{font-size:14px;color:#0b736b}section,article{background:#fffefa;border:1px solid #e8dfcb}
article{display:grid;grid-template-columns:minmax(180px,29%) 1fr;gap:30px;align-items:start}.poster{background:#0b3841;border-radius:16px;overflow:hidden;text-align:center;display:block;color:white}.poster img{width:100%;display:block}.poster span{display:block;font-size:15px;padding:8px}article h2{font-size:29px}h2{font-size:23px}.copy{white-space:pre-wrap;user-select:all;line-height:1.74}
.links{display:flex;gap:12px;margin:17px 0}.links a{background:#e5f4ed;border-radius:9px;padding:4px 14px;font-size:15px}aside{font-size:15px;border-right:3px solid #dfa434;padding-right:12px}ul{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:18px 30px}li{border-top:1px solid #e8dfcb;padding-top:12px}li span{color:#36515b;display:block;font-size:15px}section p{padding-top:8px}.status{margin:22px 4px;font-size:16px}
@media(max-width:680px){header,article,ul{grid-template-columns:1fr}main{margin-top:14px}.bio{border:none;padding:0}.poster{width:195px;margin:auto}.links{flex-wrap:wrap}}
</style><main><header><div><strong>پیشنهاد نام صفحه</strong><h1>حالا چی؟</h1><bdi dir="ltr">@halachitoon</bdi> · انیمیشن فارسی<br><small>آزاد بودن این نام کاربری هنوز تأیید نشده.</small></div>
<div class="bio"><strong>بیوی پیشنهادی</strong><p>${bio}</p><a href="profile.txt">متن پروفایل و نام‌های جایگزین ←</a></div></header>
<p class="status">برنامهٔ پیشنهادی هفتهٔ اول · این سه ویدیو آماده‌اند. هنوز هیچ پستی منتشر یا زمان‌بندی نشده است.</p>
${cards}<section><h2>بعد از سه ریل اول</h2>
<p>بین «عروسی اون‌طرف دره» و «دزدِ ساعت شش» رأی بگیرید. برنده را اول بسازید. پس از آماده‌شدن دو ویدیوی بعدی، با دو ریل در هفته ادامه دهید. برای آشنایی مخاطب با قصه‌های احساسی، «چای قطار هفت» را بعد از این دو بگذارید.</p>
<p><strong>${fa(scripts.length)} فیلم‌نامه برای تولید</strong> · هر عنوان، متن و راهنمای صحنهٔ آن قصه را باز می‌کند.</p><ul>${list}</ul></section></main></html>`;
writeFileSync(join(folder,"index.html"),html);
console.log(posts.length+" ready videos and "+scripts.length+" script links in "+folder);
