import React,{useEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Icon,Video,Audit,Dialog,Files,timer,fa,dateOf,media,stamp,metricNames} from "./ui.jsx";

const sections={queue:"صف انتشار",scripts:"سناریوها",history:"منتشرشده‌ها"};
const profile="https://www.instagram.com/halachi.farsi/";
const clean=s=>s.toLowerCase().replace(/ك/g,"ک").replace(/ي/g,"ی").replace(/[\s\u064b-\u065f\u200c]/gu,"");
async function api(url,body){
 const res=await fetch(url,body?{method:"POST",headers:{"Content-Type":"application/json","X-Halachi":document.querySelector("meta[name=halachi]").content},body:JSON.stringify(body)}:{});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||"درخواست انجام نشد.");
 return data;
}

function Library({items,selection,onSelect,name,query,setQuery}){
 return <aside className="library panel">
 <label className="search"><Icon name="search" size={23}/><input aria-label="جست‌وجو" value={query} placeholder={"جست‌وجو در "+name+"…"} onChange={e=>setQuery(e.target.value)}/>
 {query&&<button aria-label="پاک کردن جست‌وجو" onClick={()=>setQuery("")}><Icon name="cross" size={17}/></button>}</label>
 <div className="scrollList">
  {items.map(p=><button key={p.id} className={"item"+(p.id===selection?" selected":"")} aria-pressed={p.id===selection} onClick={()=>onSelect(p.id)}>
    {p.assets.includes("cover")?<img src={media(p,"cover")} alt=""/>:<span className="paper"><Icon name="note" size={30}/></span>}
    <span className="summary"><b>{p.title}</b><small>
      {stamp(p)?<span className="status">{stamp(p)}</span>:p.seconds?<><Icon name="clock" size={17}/><bdi>{timer(Math.round(p.seconds))}</bdi></>:p.idea?"طرح ایران باستان":"فیلم‌نامه"}</small></span>
    <Icon name="chevron" size={18}/>
  </button>)}
  {!items.length&&<p className="empty">{query?"نتیجه‌ای پیدا نشد.":"فعلاً موردی نیست."}</p>}
 </div></aside>
}

function Script({p,apply}){
 const text=p.script.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1");
 return <article className="panel script">
  <h2>{p.title}</h2><p className="intro">{p.logline}</p>
  <div className="prose">{text.split("\n\n").map((part,i)=><p key={i}>{part}</p>)}</div>
  <div className="row"><button className={p.chosen?"outline":"primary"} onClick={()=>apply("choose")}>{p.chosen?"حذف از فهرست ساخت":"انتخاب برای ساخت"}</button>
  <a className="outline" href={media(p,"script")} download><Icon name="download"/>دریافت متن</a></div>
  <small>انتخاب، این طرح را برای ساخت بعدی نشانه‌گذاری می‌کند. هزینه‌ای ندارد.</small>
 </article>
}

function History({p,open}){
 return <><a href={p.link} className="textBtn" target="_blank" rel="noreferrer"><Icon name="link" size={18}/>مشاهدهٔ ریل در اینستاگرام</a>
 <div className="metrics">{Object.entries(metricNames).map(([k,label])=><div key={k}><small>{label}</small><b>{p.stats?.[k]!=null?p.stats[k].toLocaleString("fa-IR"):"—"}</b></div>)}</div>
 <small>{p.stats?"آخرین ثبت دستی، "+dateOf(p.stats.at):"هنوز آماری ثبت نشده. این بخش بر اساس ثبت دستی است."}</small>
 <button className="outline" onClick={()=>open("stats")}><Icon name="chart"/>ثبت آمار</button>
 <button className="outline" onClick={()=>open("files")}><Icon name="download"/>دریافت فایل‌ها</button></>
}
function Review({p,caption,setCaption,open,apply,busy}){
 const dirty=caption!==p.caption,valid=caption.trim()&&[...caption].length<=2200;
 const draft=p.state==="draft";
 return <section className="panel review">
 {p.assets.includes("video")?<Video key={p.id+p.qa?.rev} item={p}/>:<p className="issue">فایل پیدا نشد.</p>}
 <div className="metadata">
   <div><h2>{p.title}</h2><div className="facts"><bdi>۱۰۸۰×۱۹۲۰</bdi><i/><bdi>{timer(Math.round(p.seconds))}</bdi></div></div>
   {p.link?<History p={p} open={open}/>:<>
    <Audit qa={p.qa} retry={()=>apply("audit")}/>
    <div className="field"><label htmlFor="caption">کپشن</label><div className="area">
      <textarea key={p.id} id="caption" value={caption} onChange={e=>setCaption(e.target.value)} readOnly={!draft} spellCheck={false}/>
      <small dir="ltr" className={!valid?"bad":""}>{fa([...caption].length)} / ۲۲۰۰</small>
    </div></div>
    {!draft&&<div className="notice">{stamp(p)}{p.state==="scheduled"&&!p.stale?" · پس از رسیدن موعد، اجرای انتشار با Codex است.":""} {p.note}</div>}
    <div className="row">
      {draft?<button className="outline" onClick={()=>apply("save",{caption})} disabled={!valid||busy}><Icon name="edit"/>ذخیره{dirty?" *":""}</button>:
        <button className="outline" onClick={()=>open("posted")}><Icon name="link"/>ثبت لینک</button>}
      <button className="outline" onClick={()=>open("files")}><Icon name="download"/>دریافت فایل‌ها</button>
    </div>
    {draft?<button className="primary" disabled={busy||!p.qa?.ok||!valid} onClick={()=>open(dirty?"saveFirst":"schedule")}><Icon name="schedule" size={25}/>{p.qa?"تأیید و زمان‌بندی":"بررسی فایل‌ها…"}</button>
      :<button className="outline" onClick={()=>open("cancel")}>{p.state==="scheduled"?"لغو زمان‌بندی":"بررسی و بازگشت به پیش‌نویس"}</button>}
   </>}
 </div></section>
}

function Approval({p,account,apply,busy}){
 const [checked,check]=useState(false),[now,setNow]=useState(false),[when,setWhen]=useState("");
 const due=now?"now":new Date(when).getTime();
 return <form onSubmit={e=>{e.preventDefault();apply("approve",{caption:p.caption,rev:p.qa.rev,account,when:due,confirm:checked})}}>
   <div className="approve"><img src={media(p,"cover")} alt="کاور انتشار"/><div><h3>{p.title}</h3>
   <bdi>@{account}</bdi><p>{p.caption}</p></div></div>
   <div className="modes">
     <label><input type="radio" name="mode" checked={!now} onChange={()=>setNow(false)}/>زمان مشخص</label>
     <label><input type="radio" name="mode" checked={now} onChange={()=>setNow(true)}/>اولین اجرای بعدی</label>
   </div>
   {!now&&<><input aria-label="زمان انتشار" className="entry" type="datetime-local" dir="ltr" required value={when} onChange={e=>setWhen(e.target.value)}/>
     <small>ساعت دستگاه · <bdi>{Intl.DateTimeFormat().resolvedOptions().timeZone}</bdi>{when?" · "+dateOf(due):""}</small></>}
   <p className="subtle">این تأیید در صف محلی ذخیره می‌شود. انتشار در Chrome در اولین اجرای Codex بعد از موعد انجام می‌شود. اجرای دوره‌ای باید در Codex فعال باشد.</p>
   <label className="confirm"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/>ویدیو و صدا را بررسی کردم و اجازه می‌دهم همین ریل با این کاور و کپشن در <bdi>@{account}</bdi> منتشر شود.</label>
   <button type="submit" className="primary" disabled={busy||!checked||!now&&!(due>Date.now())}>تأیید نهایی و ثبت در صف</button>
   <button type="button" className="textBtn" onClick={()=>apply("manual")}>قبلاً منتشر کردم، لینک دارم</button>
 </form>
}

function ActionDialog({action,p,open,apply,busy,notice,account,error}){
 const titles={files:"دریافت فایل‌ها",stats:"ثبت آمار ریل",schedule:"تأیید و زمان‌بندی",saveFirst:"کپشن ذخیره نشده",cancel:"لغو تأیید",posted:"ثبت لینک ریل",info:"حساب انتشار"};
 const close=()=>open("");
 const [link,setLink]=useState(""), [checked,check]=useState(false);
 const locked=p.state!=="scheduled";
 return <Dialog title={titles[action]} close={close}>
   {action==="schedule"&&<Approval {...{p,account,busy,apply}}/>}
   {action==="files"&&<Files p={p} notice={notice}/>}
   {action==="saveFirst"&&<><p>پیش از تأیید، کپشن جدید را ذخیره کن.</p><button className="primary" onClick={close}>بازگشت به ویرایش</button></>}
   {action==="cancel"&&<><p>{locked?"اول در اینستاگرام مطمئن شو این ریل ارسال نشده و هیچ ارسالی در جریان نیست.":"این قسمت به پیش‌نویس برمی‌گردد و از صف زمان‌بندی خارج می‌شود."}</p>
    {locked&&<label className="confirm"><input type="checkbox" checked={checked} onChange={e=>check(e.target.checked)}/>بررسی کردم، ارسال نشده و عملیات متوقف است.</label>}
    <button className="primary" disabled={busy||locked&&!checked} onClick={()=>apply("cancel",{checkedUnpublished:checked})}>برگشت به پیش‌نویس</button></>}
   {action==="posted"&&<><p>فقط اگر «{p.title}» را روی همین پیج دیدی، لینک مستقیمش را ثبت کن.</p>
    <input type="url" className="entry" dir="ltr" placeholder="https://www.instagram.com/reel/…" aria-label="لینک مستقیم" value={link} onChange={e=>setLink(e.target.value)}/>
    <button className="primary" disabled={!link||busy} onClick={()=>apply("posted",{link,confirm:true})}>ثبت در منتشرشده‌ها</button></>}
   {action==="stats"&&<form onSubmit={e=>{e.preventDefault();apply("stats",Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v?Number(v):null])))}}>
    <p>{p.title}</p><div className="metrics">{Object.entries(metricNames).map(([k,v])=><label key={k}>{v}<input className="entry" type="number" min="0" name={k} defaultValue={p.stats?.[k]??""}/></label>)}</div>
    <button className="primary" disabled={busy}>ذخیرهٔ آمار</button></form>}
   {action==="info"&&<><a className="textBtn" href={profile} target="_blank" rel="noreferrer"><Icon name="instagram"/><bdi>@{account}</bdi></a>
    <p>این صف فقط برای «حالا چی؟» است. بعد از تأیید تو، Codex می‌تواند در Chrome ریل را منتشر کند. ورود به حساب در Chrome و اجرای خودکار در Codex جداگانه انجام می‌شوند.</p>
    <p>ویدیوها، پیش‌نویس‌ها و آمار روی این دستگاه ذخیره می‌شوند. فهرست منتشرشده‌ها از سوابق ثبت‌شده است و با اینستاگرام همگام‌سازی زنده ندارد.</p></>}
   {error&&<div className="issue" role="alert">{error}</div>}
 </Dialog>
}

function App(){
 const [data,setData]=useState(null), [tab,setTab]=useState("queue"),[selected,select]=useState(""),[query,search]=useState("");
 const [drafts,setDrafts]=useState({}), [action,modal]=useState(""), [msg,toast]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
 const timerRef=useRef(),counter=useRef(0);
 function notice(text){toast(text);clearTimeout(timerRef.current);timerRef.current=setTimeout(()=>toast(""),3200)}
 function open(name){setError("");modal(name)}
 async function sync(url="/api/state",body,quiet=false){
   const count=++counter.current;
   if(!quiet)setBusy(true);
   try{
     const fresh=await api(url,body);
     if(count!==counter.current)return false;
     setData(fresh);setError("");return true;
   }catch(e){if(count===counter.current)setError(e.message);return false}
   finally{if(!quiet)setBusy(false)}
 }
 useEffect(()=>{sync();return ()=>clearTimeout(timerRef.current)},[]);
 useEffect(()=>{
    if(action||busy||!data)return;
    const id=setInterval(()=>sync("/api/state",undefined,true),data.scanning?2000:15000);
    return ()=>clearInterval(id);
 },[data?.scanning,!!data,action,busy]);
 const items=(data?.items||[]).filter(p=>p.group===tab);
 const filtered=items.filter(p=>clean(p.title+" "+p.logline).includes(clean(query)));
 const p=filtered.find(p=>p.id===selected)||filtered[0];
 const draft=p&&drafts[p.id],caption=draft?.text??p?.caption;
 async function apply(op,fields={}){
   if(op==="manual")return open("posted");
   const ok=await sync("/api/"+p.id+"/"+op,{revision:op==="save"?draft?.revision??p.revision:p.revision,...fields});
   if(!ok)return;
   if(op==="save")setDrafts(old=>{const out={...old};delete out[p.id];return out});
   open("");notice(({save:"کپشن ذخیره شد.",choose:p.chosen?"انتخاب برداشته شد.":"به فهرست ساخت اضافه شد.",approve:"تأیید در صف محلی ثبت شد.",cancel:"به پیش‌نویس برگشت.",posted:"لینک ریل ثبت شد.",stats:"آمار ثبت شد.",audit:"بررسی تمام شد."})[op]);
 }
 const changeTab=t=>{setTab(t);search("");select("");setError("")};
 return <>
 <header><div className="headerInner">
   <div className="brand"><img src="/avatar.png" alt=""/><b>حالا چی؟</b></div>
   <nav>{Object.entries(sections).map(([t,name])=><button key={t} aria-current={tab===t?"page":undefined} onClick={()=>changeTab(t)}>{name}</button>)}</nav>
   <button dir="ltr" className="account" onClick={()=>open("info")}><Icon name="instagram" size={27}/>halachi.farsi<span/></button>
 </div></header>
 <div className="shell">
    <div className="toolbar"><h1>{sections[tab]} <small>{fa(items.length)}</small></h1>
    <button className="outline refresh" disabled={busy||data?.scanning} onClick={async()=>{if(await sync("/api/refresh",{}))notice("فهرست به‌روز شد.")}}>
       <Icon name="refresh"/>{data?.scanning?"در حال بررسی":"به‌روزرسانی"}</button></div>
   {error&&!action&&<div className="issue" role="alert">{error}</div>}
   {data&&<div className="layout">
     <Library items={filtered} selection={p?.id} onSelect={select} name={sections[tab]} query={query} setQuery={search}/>
     {p&&(tab==="scripts"?<Script key={p.id} {...{p,apply}}/>:
       <Review key={p.id} {...{p,open,apply,busy,caption}} setCaption={text=>setDrafts(old=>({...old,[p.id]:{text,revision:old[p.id]?.revision??p.revision}}))}/>)}
   </div>}
 </div>
 {action&&(p||action==="info")&&<ActionDialog key={action} {...{p:p||{},action,open,apply,busy,notice,error,account:data?.account||"halachi.farsi"}}/>}
 {msg&&<div className="toast" role="status">{msg}</div>}
 </>;
}
createRoot(document.getElementById("root")).render(<App/>);
