import {createServer} from "node:http";
import {createReadStream, statSync, existsSync, readFileSync} from "node:fs";
import {randomBytes} from "node:crypto";
import {join} from "node:path";
import {build} from "esbuild";
import {channel, output, account} from "./catalog.mjs";
import {Problem} from "./queue.mjs";

const here=join(channel,"studio");
function media(req,res,file,mime,attachment){
  const size=statSync(file).size;
  const range=req.headers.range;
  res.setHeader("Content-Type",mime);
  res.setHeader("Accept-Ranges","bytes");
  if(attachment)res.setHeader("Content-Disposition","attachment; filename="+attachment);
  let start=0,end=size-1;
  if(range){
    const m=/^bytes=(\d*)-(\d*)$/.exec(range);
    if(m){
      start=m[1]?Number(m[1]):Math.max(size-Number(m[2]),0);
      if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
    }
    if(!m||start>end||start>=size){
      res.writeHead(416,{"Content-Range":"bytes */"+size});return res.end();
    }
    res.statusCode=206;
    res.setHeader("Content-Range",`bytes ${start}-${end}/${size}`);
  }
  res.setHeader("Content-Length",end-start+1);
  if(req.method==="HEAD")return res.end();
  const stream=createReadStream(file,{start,end});
  stream.on("error",()=>res.destroy());
  res.on("close",()=>stream.destroy());
  stream.pipe(res);
}

export async function server(q){
  const js=(await build({entryPoints:[join(here,"app.jsx")],bundle:true,jsx:"automatic",minify:true,write:false,platform:"browser",define:{"process.env.NODE_ENV":'"production"'}})).outputFiles[0].contents;
  const nonce=randomBytes(24).toString("hex");
  const shell=readFileSync(join(here,"index.html"),"utf8").replace("__NONCE__",nonce);
  let scanning=false;
  async function scan(force=false){
    if(scanning)return;
    scanning=true;
    try{
      for(const item of q.items.values()){
        if(item.ready&&q.row(item.id).state!=="published")await q.audit(item,force);
      }
    }catch(error){console.error("Audit:",error.message)}
    finally{scanning=false}
  }
  const srv=createServer(async(req,res)=>{
    const send=(status,body,type="application/json; charset=utf-8")=>{
      res.writeHead(status,{"Content-Type":type});
      res.end(type.startsWith("application/json")?JSON.stringify(body):body);
    };
    res.setHeader("Cache-Control","no-store");
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Cross-Origin-Resource-Policy","same-origin");
    res.setHeader("Content-Security-Policy","default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:");
    try{
      const host="127.0.0.1:"+srv.address().port;
      if(req.headers.host!==host||req.headers["sec-fetch-site"]==="cross-site"&&req.headers["sec-fetch-mode"]!=="navigate")return send(403,{});
      const {pathname,searchParams}=new URL(req.url,"http://"+host);
      const state=()=>send(200,{items:q.list(),scanning,account,now:Date.now()});
      if(req.method==="POST"){
        if(req.headers.origin!=="http://"+host||req.headers["x-halachi"]!==nonce||req.headers["content-type"]!=="application/json")return send(403,{});
        const chunks=[];let total=0;
        for await(const b of req){total+=b.length;if(total>24000)return send(413,{});chunks.push(b)}
        let body;
        try{body=JSON.parse(Buffer.concat(chunks).toString("utf8"))}catch{return send(400,{})}
        if(!body||typeof body!=="object")return send(400,{});
        if(pathname==="/api/refresh"){
          if(!scanning){q.load();void scan()}
          return state();
        }
        const cmd=pathname.match(/^\/api\/(\w+)\/(save|choose|approve|cancel|posted|stats|audit)$/);
        if(!cmd||!q.items.has(cmd[1]))return send(404,{});
        if(cmd[2]==="audit")await q.audit(q.items.get(cmd[1]),true);
        else q.change(cmd[1],cmd[2],body);
        return state();
      }
      if(!["GET","HEAD"].includes(req.method))return send(405,{});
      if(pathname==="/")return send(200,shell,"text/html; charset=utf-8");
      if(pathname==="/app.js")return send(200,js,"text/javascript; charset=utf-8");
      if(pathname==="/app.css")return send(200,readFileSync(join(here,"app.css")),"text/css; charset=utf-8");
      if(pathname==="/studio.woff2")return media(req,res,join(here,"fonts/vazirmatn.woff2"),"font/woff2");
      if(pathname==="/avatar.png")return media(req,res,join(output,"instagram/halachi-farsi.png"),"image/png");
      if(pathname==="/api/state")return state();
      const match=pathname.match(/^\/media\/(\w+)\/(video|srt|cover|caption|script|poster)$/);
      if(match){
        const [,id,kind]=match;
        const item=q.items.get(id);
        if(!item)return send(404,{});
        const ext={video:"mp4",cover:"jpg",srt:"srt",caption:"txt",script:"md"};
        const name="halachi-"+id+"-"+kind+"."+ext[kind];
        if(kind==="caption"||kind==="script"){
          res.setHeader("Content-Disposition","attachment; filename="+name);
          return send(200,kind==="script"?"# "+item.title+"\n\n"+item.script:q.row(id).caption,"text/plain; charset=utf-8");
        }
        if(kind==="poster"&&item.dir){
          const still=join(item.dir,"renders/shot_01/0001.png");
          if(existsSync(still))return media(req,res,still,"image/png");
          if(item.paths.cover)return media(req,res,item.paths.cover,"image/jpeg");
        }
        if(item.paths[kind]) return media(req,res,item.paths[kind],{video:"video/mp4",cover:"image/jpeg",srt:"text/plain; charset=utf-8"}[kind],searchParams.has("download")?name:null);
      }
      return send(404,{});
    }catch(err){
      if(res.headersSent)return res.destroy();
      if(!(err instanceof Problem))console.error(err.message);
      return send(err instanceof Problem?409:500,{error:err instanceof Problem?err.message:"مشکلی در خواندن پرونده پیش آمد. صفحه را به‌روز کن."});
    }
  });
  srv.on("listening",()=>void scan());
  return srv;
}
