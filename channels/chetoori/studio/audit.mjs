import {createHash} from "node:crypto";
import {createReadStream,readFileSync} from "node:fs";
import {promisify} from "node:util";
import {execFile} from "node:child_process";
import {checkVideo} from "../../../src/lib/qa.ts";
import {fingerprint} from "./catalog.mjs";
const exec=promisify(execFile);

export async function digest(path){
 const h=createHash("sha256");
 for await(const part of createReadStream(path))h.update(part);
 return h.digest("hex");
}
const read=path=>JSON.parse(readFileSync(path,"utf8"));
async function samples(path){
 const {stdout}=await exec("ffmpeg",["-nostdin","-v","error","-i",path,"-vn","-ac","1","-ar","6000","-f","f32le","pipe:1"],{encoding:"buffer",maxBuffer:12_000_000});
 return new Float32Array(stdout.buffer,stdout.byteOffset,Math.floor(stdout.length/4));
}
// Verify the actual narration against the rendered mix separately per scene.
// An AAC track with music but no voice must not be approved.
export function matchVoice(voice,mix,beats,offset=0){
 if(!beats?.length||!voice.length||!mix.length)return [];
 return beats.map(b=>{
   const start=Math.max(0,Math.ceil((b.start_s-offset)*6000));
   const end=Math.min(Math.floor((b.end_s-offset)*6000),voice.length);
   const shift=Math.round(offset*6000);
   let best=0;
   for(let lag=-120;lag<=120;lag++){
     let a=0,c=0,d=0;
     for(let i=start+122;i<end-122;i+=5){
       const v=voice[i],m=mix[i+lag+shift];
       a+=v*v; c+=m*m; d+=m*v;
     }
     if(a>0.005&&c>0.005)best=Math.max(best,d/Math.sqrt(a*c));
   }
   return {id:b.id,score:+best.toFixed(3)};
 });
}
export async function inspect(item){
 const rev=fingerprint(item);
 const errors=[];
 const {video,cover}=item.paths;
 const [videoHash,coverHash]=await Promise.all([digest(video),digest(cover)]);
 if(item.signature&&videoHash!==item.signature)errors.push("ویدیو با نسخهٔ تحویلی یکی نیست.");
 const timing=read(item.time);
 const checks=await checkVideo(video,{minS:Math.max(3,timing.total_s-.15),maxS:timing.total_s+.15});
 const failures=checks.filter(q=>q.passed===false);
 for(const q of failures)errors.push(q.name+" · "+q.detail);
 const picture=failures.length===0&&(!item.signature||item.signature===videoHash);
 const [audio,media,image]=await Promise.all([
   samples(item.audio),samples(video),
   exec("ffprobe",["-v","error","-select_streams","v:0","-show_entries","stream=width,height,codec_name","-of","json",cover])
 ]);
 const dimensions=JSON.parse(image.stdout).streams?.[0];
 const art=dimensions?.codec_name==="mjpeg"&&dimensions.width===1080&&dimensions.height===1920;
 if(!art)errors.push("کاور عمودی ۱۰۸۰ در ۱۹۲۰ لازم است.");
 const beats=timing.beats.filter(b=>b.words&&b.words[1]>b.words[0]);
 const scores=matchVoice(audio,media,beats,(timing.vo_start_frame||0)/timing.fps);
 const voice=scores.length>0&&scores.every(b=>b.score>=.56);
 if(!voice)errors.push("گفتار نامطمئن در صحنه‌های "+scores.filter(b=>b.score<.56).map(b=>b.id).join("، "));
 const caps=read(item.caps);
 const clean=s=>s.trim().replace(/\s+/gu," ");
 if(!caps.length || clean(caps.map(w=>w.text).join(" "))!==clean(item.script) ||
    !caps.every((w,i)=>w.start>=0 && w.end>w.start && w.end<=timing.total_s+.05 && (!i||w.start>=caps[i-1].start)))errors.push("زیرنویس با متن یا زمان‌بندی یکی نیست.");
 if(rev!==fingerprint(item))throw Error("فایل حین بررسی عوض شد.");
 return {rev,videoHash,coverHash,voice,art,picture,scores,errors,ok:!errors.length,at:Date.now()};
}
