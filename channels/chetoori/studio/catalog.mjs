import {existsSync, readFileSync, readdirSync, statSync, realpathSync} from "node:fs";
import {join,dirname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {parse} from "yaml";
import {films} from "../film-list.mjs";

export const channel=fileURLToPath(new URL("../",import.meta.url));
export const root=join(channel,"../..");
export const output=join(root,"out/chetoori");
export const account="halachi.farsi";
export const folder=join(output,".halachi");
export const history={
  "34":"DhC4EkpOspA","03":"DhBaNIHuLyt","02":"DhBGDmjOLzj","01":"Dg_JtyquJF_",silo:"Dg_IoCGuton"
};
const superseded=new Set(["15","28"]);
const preferred=["35","33","27","25","24","26","04","05","07","22"];
const read=(path)=>readFileSync(path,"utf8");
const first=(paths)=>paths.find(p=>p&&existsSync(p)&&statSync(p).isFile());
const safe=(path,base)=>!path || realpathSync(path).startsWith(realpathSync(base)+sep);
const unwrap=(s)=>s?.split("·").at(-1).trim().replace(" (نسخه دوم)","");

export function library(){
 const archive=join(channel,"episodes");
 const names=readdirSync(archive).filter(d=>/^\d{2,3}-/.test(d));
 const dirs=new Map(names.map(name=>[name.split("-")[0],join(archive,name)]));
 const ids=new Set([...Object.keys(history),...dirs.keys()]);
 const items=[];
 for(const id of ids){
   if(superseded.has(id))continue;
   const slug=id==="silo"?"silo-fa":"chetoori-"+id;
   const dir=join(root,"reels",slug), saved=dirs.get(id);
   const archivePath=saved&&join(saved,"reel.yaml");
   const yaml=first([archivePath,join(dir,"reel.yaml")]);
   if(!yaml)continue;
   const spec=parse(read(yaml));
   if(spec.slug!==slug)throw Error("شمارهٔ فیلم‌نامه نادرست است "+id);
   const meta=saved&&join(saved,"post.json");
   const standalone=meta&&existsSync(meta)?JSON.parse(read(meta)):undefined;
   const post=standalone??films.find(f=>f.id===id);
   if(post&&post.id!==id)throw Error("شمارهٔ کپشن نادرست است "+id);
   const pub=join(output,"instagram"), extras=join(output,"9-reels/extras");
   const video=first([join(dir,"out",slug+".mp4")]);
   const cover=first([join(pub,id+".jpg"),join(extras,id+".jpg"),join(output,"studio",id+".jpg"),history[id]&&join(dir,"out/cover.jpg")]);
   const srt=first([join(pub,id+".srt"),join(extras,id+".srt")]);
   const copy=first([join(pub,id+"-reel-caption.txt"),join(pub,id+"-caption.txt"),join(extras,id+"-caption.txt")]);
   const caption=post?.copy ?? (copy?read(copy).trim():"");
   const title=post?.title.join(" ")||unwrap(spec.title);
   const script=spec.beats.map(b=>b.vo).join("\n\n");
   const paths={video,cover,srt};
   if(!safe(video,dir)||!safe(cover,root)||!safe(srt,root))throw Error("مسیر فایل خارج از پروژه است.");
   const editPath=join(dir,"edit.json");
   const track=existsSync(editPath)&&JSON.parse(read(editPath)).vo;
   const audio=track&&/^audio\/[a-z0-9_-]+\.wav$/i.test(track)?first([join(dir,track)]):null;
   const time=first([join(dir,"timing.json")]);
   const caps=first([join(dir,"audio/captions.json")]);
   const released=first([join(pub,id+"-manifest.json")]);
   const manifest=released?JSON.parse(read(released)):undefined;
   const ready=!!(video&&cover&&post);
   items.push({id,title,script,caption,paths,audio,time,caps,yaml,slug,scene:spec.scene,dir,
     signature:manifest?.sha256,ready,hasPost:!!post,hasCover:!!cover,hasVideo:!!video,
     seconds:time?JSON.parse(read(time)).total_s:undefined,
     logline:spec.logline || spec.hook, historical:history[id]||null});
 }
 // The unused ancient-Iran pitches remain distinguishable from production scripts.
 const ideas=read(join(channel,"iran-ancient.md")).split(/^## /m).slice(1);
 for(const [index,idea] of ideas.entries()){
   if(index===3)continue; // Already produced as episode 33.
   const [heading,...parts]=idea.trim().split("\n\n");
   items.push({id:"idea"+(index+1),title:heading.split(" | ")[0].replace(/^\S+ /,""),logline:heading.split(" | ")[1],script:parts.join("\n\n"),idea:true,paths:{},caption:""});
 }
 const rank=it=>it.idea?15+Number(it.id.at(-1)):it.historical?1000+["34","03","02","01","silo"].indexOf(it.id):
      preferred.includes(it.id)?preferred.indexOf(it.id):it.ready?-Number(it.id):980-Number(it.id);
 return items.sort((a,b)=>rank(a)-rank(b));
}

export function fingerprint(item){
 const hash=createHash("sha256");
 for(const path of [item.paths.video,item.paths.cover,item.audio,item.time,item.caps,item.yaml]){
   if(!path){ hash.update("-"); continue; }
   const s=statSync(path,{bigint:true});
   hash.update(JSON.stringify([path,String(s.ino),String(s.mtimeNs),String(s.ctimeNs),String(s.size)]));
 }
 return hash.update(item.signature||"").digest("hex");
}
