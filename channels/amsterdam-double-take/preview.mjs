import { readFileSync, readdirSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { parse } from "yaml";
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const svg = readFileSync(new URL("./transfer.svg", import.meta.url), "utf8");
const episodes = readdirSync("reels")
  .filter((n) => /^ams-double-take-\d+$/.test(n))
  .sort()
  .map((n) => parse(readFileSync("reels/" + n + "/reel.yaml", "utf8")));
const out = "out/amsterdam-double-take";
mkdirSync(out, { recursive: true });
const library = "Codex Driven Videos/Amsterdam Double Take";
const files = readdirSync(out);
const id = (e) => e.slug.slice(-2);
const film = (e) => files.find((f) => f.startsWith(id(e) + "-") && f.endsWith(".mp4"));
const versions = (e) => {
  const original=film(e);
  if(!original)return "";
  const alt="cinema/"+original.replace(/\.mp4$/, "-3D.mp4");
  if(!existsSync(out+"/"+alt))return '<a class="watch" href="'+encodeURIComponent(original)+'">Watch episode '+id(e)+' ▶</a>';
  return '<a class="watch" href="'+encodeURI(alt)+'">Watch in 3D ▶</a> <a href="'+encodeURIComponent(original)+'">Original poster cut ▶</a>';
};
const batch = (e) => Number(id(e)) >= 7 && Number(id(e)) <= 14;
const status = (e) => (film(e) ? "Video" : existsSync("reels/" + e.slug + "/audio/vo.wav") ? "Voice recorded" : "Script");
const last = episodes.at(-1).slug.slice(-2);
const page = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Amsterdam Double Take · Season one</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f0df;color:#082f35;font:17px/1.49 'Helvetica Neue',Arial,sans-serif}
main{width:min(1120px,91vw);margin:auto}header,footer,.line,figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px}
header,footer,small,figcaption,.eyebrow{font:bold 12px/1.4 'Courier New',monospace;text-transform:uppercase;letter-spacing:.085em}
header{height:74px;border-bottom:2px solid}header b{font:900 20px/1 Arial;color:#df381d;letter-spacing:-.08em}
.hero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:4%;margin:36px 0 42px}.eyebrow{color:#ae3019}
h1,h2,h3,p,figure{margin:0}h1{font-size:clamp(50px,7vw,91px);line-height:.91;letter-spacing:-.072em;margin:19px 0 24px}h1 span{display:block;color:#e53e1b}
h2{font-size:35px;letter-spacing:-.045em}.lead{font-size:clamp(20px,2.1vw,27px);line-height:1.2;letter-spacing:-.04em;font-weight:600;max-width:412px}
.intro{max-width:430px;margin:17px 0 29px}.cta{font-size:16px;font-weight:bold;border-bottom:2px solid #e53e1b;text-decoration:none;padding:6px 0}
a{color:inherit;text-underline-offset:4px}svg{display:block;width:100%}figcaption{padding:10px 15px;background:#082f35;color:#f6f0df;font-size:11px}button{color:#ffcf57;background:transparent;border:1px solid;padding:5px 8px;cursor:pointer;font:inherit;text-transform:uppercase}
.deck,.tram{animation:side 9s ease-in-out -3.08s infinite}.tram{animation-name:roll}
@keyframes side{0%,21%{transform:translateX(0)}47%,79%{transform:translateX(384px)}100%{transform:translateX(0)}}
@keyframes roll{0%{transform:translateY(380px)}18%,51%{transform:translateY(0)}73%{opacity:1;transform:translateY(-410px)}74%{opacity:0;transform:translateY(-410px)}75%{opacity:0;transform:translateY(380px)}100%{transform:translateY(380px)}}
.paused .deck,.paused .tram{animation-play-state:paused}
.line{padding-bottom:12px;border-bottom:3px solid}.episode{border-bottom:1px solid #aeb8a9}summary{cursor:pointer;list-style:none;padding:22px 0;display:grid;grid-template-columns:55px 1fr 23% 24px;align-items:center;gap:9px}
summary::-webkit-details-marker{display:none}summary::after{content:"+";font:26px/1 Arial;text-align:right}details[open]>summary:after{content:"−";color:#c5371c}
summary:hover strong,a:hover{color:#c5371c}summary strong{font-size:clamp(20px,2.4vw,30px);letter-spacing:-.04em;line-height:1.15}summary em{font-size:14px;font-style:normal}summary small{color:#b33316;font-size:16px}
.content{padding:0 36px 29px 64px;display:grid;grid-template-columns:1.75fr 1fr;gap:7%}.content p{margin-bottom:13px}.script{font-size:19px;letter-spacing:-.013em}
.script p:first-child{font-weight:bold}.side{font-size:15px}.side b{display:block;margin-bottom:8px}.side small{display:block;color:#aa321a;margin:5px 0 11px}.side a{display:block;margin-bottom:10px}
.shots summary{display:flex;justify-content:space-between;border-top:1px solid;padding:10px 0;font-weight:bold;font-size:15px}
ol{font-size:15px;padding-left:22px}li{margin:12px 0}footer{margin:35px 0 55px}
@media(max-width:740px){header{height:60px;font-size:10px}.hero,.content{display:block}.hero{margin:25px 0}h1{font-size:15.5vw}.intro{margin:12px 0}.lead{font-size:22px}figure{margin-top:24px}h2{font-size:25px}.line small{font-size:9px}summary{grid-template-columns:31px 1fr 20px;gap:5px;padding:17px 0}summary em{grid-row:2;grid-column:2}summary::after{grid-column:3;grid-row:1}.content{padding:0 4px 20px}.script{font-size:17px}.side{margin-top:16px}footer{font-size:10px}}
@media(prefers-reduced-motion:reduce){.deck,.tram{animation-delay:-3.1s}}

nav{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
nav a,.filters button{font-size:15px;display:inline-block;color:inherit;text-transform:none;text-decoration:none;padding:9px 14px;border:1px solid #082f35;font-weight:600}
nav .watch,.filters button[aria-pressed=true]{color:#fff8df;background:#082f35}
nav a:hover,.filters button:hover{background:#e53e1b;color:white;border-color:#e53e1b}
.filters{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:16px 0;border-bottom:1px solid #aeb8a9}
input{max-width:100%;border:1px solid #758f84;padding:11px 12px;color:#082f35;background:#fff9e9;font:inherit;font-size:15px;flex:1}
em span{display:block;color:#a4341c;font:bold 11px/1.6 'Courier New',monospace;text-transform:uppercase;letter-spacing:1px}
.side p{white-space:pre-line}.episode{scroll-margin:20px}.side{overflow-wrap:anywhere}#nothing{padding:30px 0}
@media(max-width:740px){nav a,.filters button{font-size:13px;padding:8px}nav{gap:7px}.filters input{flex-basis:100%}em span{display:inline;margin-left:10px}}
</style>
<main><header><b>AD/T</b><span>Amsterdam &nbsp; / &nbsp; Season one</span><span>EN &nbsp; 01–${last}</span></header>
<section class="hero"><div><div class="eyebrow">Animated facts for locals</div><h1>Amsterdam<span>Double Take</span></h1>
<p class="lead">You pass it every day. Look again.</p>
<p class="intro">Why do trees need an underpass in Vondelpark? What’s beneath the café tables on the Singel? Explore the city one familiar place at a time.</p>
<nav>${versions(episodes[0])}
<a id="new" href="#library">Read scripts 07–14 &nbsp; ↓</a></nav></div>
<figure>${svg}<figcaption><span>01 &nbsp; De Hallen · Transfer platform<br>Motion study / schematic</span><button type="button" id="toggle">Pause</button></figcaption></figure></section>
<div class="line" id="library"><h2>Episode library</h2><small id="count">${episodes.length} episodes</small></div>
<div class="filters"><button data-mode="all" aria-pressed="true">All episodes</button><button data-mode="batch" aria-pressed="false">Scripts 07–14</button><button data-mode="film" aria-pressed="false">Videos</button><input id="find" type="search" aria-label="Search scripts" placeholder="Search a neighbourhood, place or fact"></div>
<p id="nothing" hidden>No matches. Try a different place or switch to all episodes.</p>
${episodes
  .map(
    (
      e,
    ) => `<details class="episode" id="ep-${id(e)}" data-film="${Boolean(film(e))}" data-batch="${batch(e)}"><summary><small>${id(e)}</small><strong>${escape(e.title.split(" · ")[1])}</strong><em>${escape(e.location)}<span>${status(e)}</span></em></summary>
<div class="content"><section class="script">${e.beats.map((b) => "<p>" + escape(b.vo) + "</p>").join("")}
<details class="shots"><summary>Shot directions</summary><ol>${e.beats.map((b) => "<li>" + escape(b.on_screen) + "</li>").join("")}</ol></details></section>
<aside class="side">${versions(e).replace('class="watch"','')}<small>Cover</small><b>${escape(e.cover)}</b><small>Location</small><b>${escape(e.location)} · ${escape(e.district)}</b><p>${escape(e.anchor)}</p><small>Instagram caption</small><p>${escape(e.caption)}</p><small>Fact check</small><p>${escape(e.notes)}</p>${Object.entries(
      e.sources,
    )
      .map(
        ([label, url]) =>
          '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + escape(label) + " ↗</a>",
      )
      .join("")}</aside></div></details>`,
  )
  .join("")}
<footer><span>Amsterdam Double Take</span><a href="#">Back to top ↑</a></footer></main>
<script>
const b=document.querySelector('#toggle');
function pause(yes){document.querySelector('figure').classList.toggle('paused',yes);b.textContent=yes?'Play':'Pause'}
pause(matchMedia('(prefers-reduced-motion: reduce)').matches);
b.onclick=()=>pause(b.textContent==='Pause');
const rows=Array.from(document.querySelectorAll('.episode'));
const tabs=Array.from(document.querySelectorAll('[data-mode]'));
const search=document.querySelector('#find');
let mode='all';
function filter(){
 let n=0;
 for(const row of rows){
   row.hidden=(mode!=='all'&&row.dataset[mode]!=='true')||!row.textContent.toLowerCase().includes(search.value.trim().toLowerCase());
   if(!row.hidden)n++;
 }
 document.querySelector('#count').textContent=n+' of '+rows.length;
 document.querySelector('#nothing').hidden=n!==0;
 tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.mode===mode)));
}
tabs.forEach(tab=>tab.onclick=()=>{mode=tab.dataset.mode;filter()});
search.oninput=filter;
function openEpisode(){
 const row=rows.find(r=>'#'+r.id===location.hash);
 if(row){mode='all';search.value='';filter();row.open=true;row.scrollIntoView()}
}
document.querySelector('#new').onclick=()=>{mode='batch';search.value='';filter();document.querySelector('#ep-07').open=true};
window.onhashchange=openEpisode;
filter();openEpisode();
</script></html>`;
writeFileSync(out + "/index.html", page);
mkdirSync(library, { recursive: true });
writeFileSync(library + "/index.html", page.replace(/href="(?:cinema\/)?(\d{2}-[^"]+\.mp4)"/g, 'href="Videos/$1"'));
