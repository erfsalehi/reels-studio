import React,{useEffect,useRef,useState} from "react";

const paths={
  refresh:"M20 5v6h-6 M4 19v-6h6 M20 11a8 8 0 0 0-14-5M4 13a8 8 0 0 0 14 5",
  search:"M16 16l5 5M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0",
  clock:"M12 7v5l3 2M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0",
  chevron:"m15 4-8 8 8 8",edit:"M3 21l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L4 16zM14 6l4 4",
  download:"M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5",
  schedule:"M9 21H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4M2 9h18M7 2v4M15 2v4M22 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0M17 14.5V17l2 1",
  cross:"M5 5l14 14M19 5L5 19",check:"m5 12 4 4L19 6",expand:"M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  volume:"M3 9v6h4l5 4V5L7 9zM15 8q4 4 0 8M18 5q7 7 0 14",
  silent:"M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6", copy:"M9 9h12v12H9zM5 16H3V3h12v2",
  chart:"M4 21V10m8 11V3m8 18v-6", note:"M4 3h16v18H4zM8 8h8M8 12h8M8 16h5",
  link:"M14 3h7v7M21 3L10 14M10 4H4v16h16v-6",
};
export function Icon({name,size=21}){
 return <svg aria-hidden="true" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
 {name==="instagram"?<><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.65"/><circle cx="18" cy="6.3" r="1.3" fill="currentColor" stroke="none"/></>:name==="play"?<path d="M5 3.8q0-2 1.8-1l14 8.2q1.8 1 0 2l-14 8.2q-1.8 1-1.8-1z" fill="currentColor" stroke="none"/>:name==="pause"?<path strokeWidth="4" d="M7 5v14M17 5v14"/>:<path d={paths[name]}/>}
 </svg>
}
export const fa=n=>String(n).replace(/[0-9]/g,x=>"۰۱۲۳۴۵۶۷۸۹"[x]);
export const timer=n=>fa([Math.floor(n/60),Math.floor(n%60)].map(n=>String(n).padStart(2,"0")).join(":"));
export const dateOf=n=>new Intl.DateTimeFormat("fa-IR",{month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(n);
export const stamp=p=>p.stale?"نیاز به بازبینی":p.state==="working"?"در حال انتشار":p.state==="check"?"بررسی انتشار":p.state==="scheduled"?(p.due<=Date.now()?"در انتظار ارسال":dateOf(p.due)):p.chosen?"انتخاب برای ساخت":null;
export function media(p,k){return "/media/"+p.id+"/"+k+"?v="+(p.qa?.rev||p.revision)}
export const metricNames={views:"بازدید",likes:"پسند",comments:"نظر",shares:"اشتراک‌گذاری",saves:"ذخیره",follows:"دنبال‌کنندهٔ جدید"};
export function Video({item:p}){
 const ref=useRef(null),container=useRef(null);
 const [playing,setPlaying]=useState(false),[at,setAt]=useState(0),[muted,setMuted]=useState(false),[problem,setProblem]=useState("");
 const toggle=()=>{const v=ref.current;if(v.paused)v.play().catch(()=>setProblem("ویدیو در این مرورگر پخش نشد. فایل را دریافت کن."));else v.pause()};
 const full=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(container.current.requestFullscreen)container.current.requestFullscreen();else ref.current.webkitEnterFullscreen?.()};
 return <div ref={container} className="video" dir="ltr">
   <video ref={ref} poster={media(p,"poster")} src={media(p,"video")} aria-label={p.title} muted={muted} onClick={toggle} playsInline preload="metadata"
     onPlay={()=>{setPlaying(true);setProblem("")}} onPause={()=>setPlaying(false)} onTimeUpdate={e=>setAt(e.target.currentTime)}
     onError={()=>setProblem("پخش ویدیو ممکن نیست. فایل را دریافت کن.")}/>
   {!playing&&<button className="centerPlay" aria-label="پخش ریل" onClick={toggle}><Icon name="play" size={40}/></button>}
   {problem&&<div className="playError">{problem}</div>}
   <div className="transport">
     <button aria-label={playing?"مکث":"پخش"} onClick={toggle}><Icon name={playing?"pause":"play"}/></button>
     <bdi>{timer(at)} / {timer(Math.round(p.seconds))}</bdi>
     <input type="range" min="0" max={p.seconds} step=".05" value={at} aria-label="زمان پخش" onChange={e=>{ref.current.currentTime=+e.target.value;setAt(+e.target.value)}}/>
     <button aria-label={muted?"وصل صدا":"قطع صدا"} onClick={()=>setMuted(v=>!v)}><Icon name={muted?"silent":"volume"}/></button>
     <button aria-label="تمام صفحه" onClick={full}><Icon name="expand"/></button>
   </div>
 </div>;
}
export function Audit({qa,retry}){
 return <><div className="checks">{[["picture","تصویر"],["voice","گویندگی"],["art","کاور"]].map(([key,title])=>
   <span key={key} title={key==="voice"&&qa?.scenes?fa(qa.scenes)+" صحنه با صدای اصلی تطبیق داده شد":title}>
   <i className={!qa?"wait":qa[key]?"pass":"fail"}><Icon name={!qa?"clock":qa[key]?"check":"cross"} size={16}/></i>{title}</span>)}</div>
   {qa&&!qa.ok&&<div className="issue">{qa.errors.join(" · ")} <button className="textBtn" onClick={retry}>بررسی دوباره</button></div>}</>
}

export function Dialog({title,close,children}){
 const ref=useRef();
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[]);
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}><div className="modal">
 <div className="modalHeading"><h2>{title}</h2><button aria-label="بستن" className="iconOnly" onClick={close}><Icon name="cross"/></button></div>
 {children}</div></dialog>
}

export function Files({p,notice}){
 const items={video:"ویدیوی MP4",cover:"کاور اینستاگرام",caption:"فایل کپشن",srt:"زیرنویس SRT",script:"متن گویندگی"};
 return <div className="files">{Object.entries(items).map(([k,label])=>{
    if(!p.assets.includes(k)&&!(k==="caption"&&p.caption)&&!(k==="script"&&p.script))return null;
    return <a key={k} className="outline" href={media(p,k)+"&download=1"} download><Icon name="download"/>{label}</a>})}
    <button className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(p.caption);notice("کپشن کپی شد.")}catch{notice("کپی انجام نشد.")}}}><Icon name="copy"/>کپی کپشن</button></div>
}
