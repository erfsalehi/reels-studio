import { DatabaseSync } from "node:sqlite";
import { mkdirSync, copyFileSync, writeFileSync, constants, readFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID, createHash } from "node:crypto";
import { account, folder, fingerprint, library } from "./catalog.mjs";
import { inspect, digest } from "./audit.mjs";

export class Problem extends Error {}
function need(ok,msg){ if(!ok) throw new Problem(msg); }
function captionOK(s){
 return typeof s==="string"&&s.trim().length>0&&[...s].length<=2200&&!s.includes("\0");
}
const sha=s=>createHash("sha256").update(s).digest("hex");
export function linkOf(value){
 const found=typeof value==="string"&&value.trim().match(/^https:\/\/(?:www\.)?instagram\.com\/(?:halachi\.farsi\/)?(?:p|reel)\/([A-Za-z0-9_-]{5,32})\/?(?:\?[^#\s]*)?$/);
 need(found,"لینک مستقیم ریلِ حالا چی؟ را وارد کن.");
 return "https://www.instagram.com/reel/"+found[1]+"/";
}
export class Queue {
 constructor(base=folder, items=library()){
   this.base=base;
   mkdirSync(base,{recursive:true,mode:0o700});
   this.db=new DatabaseSync(join(base,"studio.sqlite"));
   this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY, caption TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER DEFAULT 0,
      due INTEGER, approved TEXT, lease TEXT, note TEXT, published TEXT UNIQUE, stats TEXT, chosen INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS audits (id TEXT PRIMARY KEY, result TEXT);
    CREATE TABLE IF NOT EXISTS events (id TEXT, time INTEGER, action TEXT, info TEXT);
    CREATE UNIQUE INDEX IF NOT EXISTS no_repeat_asset ON posts(json_extract(approved,'$.videoHash')) WHERE state IN ('scheduled','working','check','published');
   `);
   this.load(items);
 }
 load(items=library()){
   this.items=new Map(items.map(item=>[item.id,item]));
   const insert=this.db.prepare("INSERT OR IGNORE INTO posts(id,caption,state,published) VALUES (?,?,?,?)");
   for(const item of items){
     insert.run(item.id,item.caption,item.historical?"published":"draft",item.historical?linkOf("https://www.instagram.com/reel/"+item.historical):null);
   }
 }
 close(){this.db.close()}
 row(id){ const row=this.db.prepare("SELECT * FROM posts WHERE id=?").get(id); need(row&&this.items.has(id),"این قسمت در فهرست حالا چی؟ نیست."); return row; }
 transaction(fn){
   this.db.exec("BEGIN IMMEDIATE");
   try{const result=fn();this.db.exec("COMMIT");return result}
   catch(err){this.db.exec("ROLLBACK");throw err}
 }
 update(id,action,fields){
   const names=Object.keys(fields);
   this.db.prepare("UPDATE posts SET revision=revision+1,"+names.map(k=>k+"=?").join(",")+" WHERE id=?").run(...Object.values(fields),id);
   this.db.prepare("INSERT INTO events VALUES(?,?,?,?)").run(id,Date.now(),action,JSON.stringify(fields));
 }
 auditFor(item){
   const data=this.db.prepare("SELECT result FROM audits WHERE id=?").get(item.id);
   if(!data)return null;
   const q=JSON.parse(data.result);
   return q.rev===fingerprint(item)?q:null;
 }
 async audit(item,force=false){
   need(item.ready,"خروجی کامل نیست.");
   const previous=this.auditFor(item);
   if(!force && previous?.ok) return previous;
   let result;
   try{result=await inspect(item)}
   catch{result={rev:fingerprint(item),ok:false,errors:["خواندن رسانه یا فایل‌های مرجع ناموفق بود. ویدیو، صدا، کاور و FFmpeg را بررسی کن."]}}
   this.db.prepare("INSERT OR REPLACE INTO audits VALUES(?,?)").run(item.id,JSON.stringify(result));
   return result;
 }
 list(){
   return [...this.items.values()].map(item=>{
     const row=this.row(item.id);
     const qa=item.ready&&!row.published?this.auditFor(item):null;
     const approved=row.approved&&JSON.parse(row.approved);
     const stale=!!approved && !row.published&&(!qa?.ok||qa.rev!==approved.rev);
     return {id:item.id,title:item.title,script:item.script,logline:item.logline,
       state:row.state,stale,caption:row.caption,revision:row.revision,due:row.due,link:row.published,
       note:row.note,chosen:!!row.chosen,stats:row.stats?JSON.parse(row.stats):null,idea:!!item.idea,
       group:row.published?"history":item.ready||row.state!=="draft"?"queue":"scripts",
       assets:Object.keys(item.paths).filter(k=>!!item.paths[k]),seconds:item.seconds,
       qa:qa&&{rev:qa.rev,ok:qa.ok,picture:qa.picture,art:qa.art,voice:qa.voice,errors:qa.errors,scenes:qa.scores?.length}};
   });
 }
 change(id,op,data){
   return this.transaction(()=>{
     const item=this.items.get(id), row=this.row(id);
     need(data.revision===row.revision,"این قسمت تغییر کرده. صفحه را به‌روز کن.");
     if(op==="choose"){
       need(!item.ready&&row.state==="draft","این مورد یک طرح نیست.");
       this.update(id,op,{chosen:row.chosen?0:1});return;
     }
     if(op==="stats"){
       need(row.published,"هنوز منتشر نشده.");
       const values={};
       for(const key of ["views","likes","comments","saves","shares","follows"]){
         const value=data[key];
         if(value==null||value==="")continue;
         need(Number.isSafeInteger(value)&&value>=0,"آمار باید عدد صحیح و مثبت یا صفر باشد.");
         values[key]=value;
       }
       need(Object.keys(values).length,"حداقل یک عدد وارد کن.");
       this.update(id,op,{stats:JSON.stringify({...JSON.parse(row.stats||"{}"),...values,at:Date.now()})});
       return;
     }
     if(op==="posted"){
        need(!row.published && !item.idea && data.confirm===true,"انتشار این مورد تأیید نشده است.");
        const link=linkOf(data.link);
        need(!this.db.prepare("SELECT id FROM posts WHERE published=?").get(link),"این لینک قبلاً ثبت شده است.");
        this.update(id,op,{state:"published",published:link,lease:null,note:null});return;
     }
     if(op==="cancel"){
        need(row.state==="scheduled"||(["check","working"].includes(row.state)&&data.checkedUnpublished===true),"وضعیت ارسال را بررسی کن.");
        this.update(id,op,{state:"draft",due:null,approved:null,lease:null,note:null});return;
     }
     need(row.state==="draft"&&item.ready,"فقط پیش‌نویس آماده را می‌توان تغییر داد.");
     if(op==="save"){
        need(captionOK(data.caption),"کپشن باید ۱ تا ۲۲۰۰ نویسه باشد.");
        this.update(id,op,{caption:data.caption}); return;
     }
     need(op==="approve"&&data.confirm===true&&data.account===account,"حساب یا تأیید نهایی درست نیست.");
     need(captionOK(row.caption)&&row.caption===data.caption,"اول کپشن را ذخیره کن.");
     const qa=this.auditFor(item);
     need(qa?.ok&&qa.rev===data.rev,"این نسخه دوباره باید بررسی شود.");
     const due=data.when==="now"?Date.now():data.when;
     need(Number.isSafeInteger(due)&&due>=Date.now()-1000&&due<=8.64e15,"زمان آینده را انتخاب کن.");
     const approved=JSON.stringify({account,rev:qa.rev,videoHash:qa.videoHash,coverHash:qa.coverHash,captionHash:sha(row.caption),at:Date.now()});
     need(!this.db.prepare("SELECT id FROM posts WHERE json_extract(approved,'$.videoHash')=?").get(qa.videoHash),"این ویدیو قبلاً در صف قرار گرفته است.");
     this.update(id,op,{state:"scheduled",approved,due,note:null});
   });
 }
 due(now=Date.now()){
   return this.db.prepare("SELECT id,due FROM posts WHERE state='scheduled' AND due<=? ORDER BY due,id").all(now);
 }
 async take(onlyId){
   const job=this.transaction(()=>{
     if(this.db.prepare("SELECT 1 FROM posts WHERE state='working'").get())return null;
     for (const {id} of this.due()) {
       if(onlyId!==undefined && onlyId!==id)continue;
       const item=this.items.get(id);
       if(!item?.ready){this.update(id,"missing",{state:"check",note:"فایل‌های انتشار در دسترس نیستند."});continue}
       const row=this.row(id), a=JSON.parse(row.approved);
       if(!this.auditFor(item)?.ok||a.rev!==fingerprint(item)||a.account!==account||sha(row.caption)!==a.captionHash){
         this.update(id,"changed",{state:"check",note:"فایل یا کپشن تغییر کرده است. تأیید دوباره لازم است."});continue;
       }
       const lease=randomUUID();
       this.update(id,"claim",{state:"working",lease});
       return {id,lease,caption:row.caption,account,approval:a};
     }
     return null;
   });
   if(!job)return null;
   try{
     const dir=join(this.base,"packages",job.lease);
     mkdirSync(dir,{recursive:true,mode:0o700});
     const item=this.items.get(job.id);
     for(const kind of ["video","cover"]){
       const file=join(dir,kind==="video"?"reel.mp4":"cover.jpg");
       copyFileSync(item.paths[kind],file,constants.COPYFILE_EXCL|constants.COPYFILE_FICLONE);
     }
     writeFileSync(join(dir,"caption.txt"),job.caption,{encoding:"utf8",flag:"wx",mode:0o600});
     return await this.verify(job.id,job.lease);
   }catch(error){
     this.issue(job.id,job.lease,"بسته با نسخهٔ تأییدشده فرق دارد یا قابل خواندن نیست.");throw error;
   }
 }
 active(id,lease){
   const row=this.row(id);
   need(lease&&row.lease===lease&&row.state==="working","این مجوز فعال نیست.");
   return row;
 }
 async verify(id,lease){
   const row=this.active(id,lease),a=JSON.parse(row.approved);
   const dir=join(this.base,"packages",lease);
   const video=join(dir,"reel.mp4"),cover=join(dir,"cover.jpg");
   const caption=readFileSync(join(dir,"caption.txt"),"utf8");
   need(a.account===account&&a.captionHash===sha(caption)&&row.caption===caption&&
     await digest(video)===a.videoHash&&await digest(cover)===a.coverHash,"بستهٔ انتشار با تأیید قبلی یکی نیست.");
   this.active(id,lease);
   return {id,lease,account,video,cover,caption,seconds:this.items.get(id).seconds};
 }
 issue(id,lease,note){
   this.transaction(()=>{
     this.active(id,lease);
     this.update(id,"issue",{state:"check",lease:null,note:note||"نتیجهٔ انتشار نامشخص است. قبل از تلاش دوباره پروفایل را ببین."});
   });
 }
 posted(id,lease,link){
   const row=this.active(id,lease);
   this.change(id,"posted",{revision:row.revision,confirm:true,link});
 }
}
