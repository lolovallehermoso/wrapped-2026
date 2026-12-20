"use strict";
const TOTAL=91927130, PART=4194304;
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
 const url=new URL(event.request.url);
 if(url.origin!==self.location.origin||!url.pathname.endsWith("/media/wrapped.mp4"))return;
 event.respondWith((async()=>{
  const range=event.request.headers.get("range");
  let start=0,end=TOTAL-1;
  if(range){
   const m=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+TOTAL}});
   if(!m[1])start=Math.max(0,TOTAL-Number(m[2]));else{start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]))}
   if(start>=TOTAL||start>end)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+TOTAL}});
  }
  const headers={"Content-Type":"video/mp4","Accept-Ranges":"bytes","Content-Length":String(end-start+1),"Cache-Control":"no-store"};
  if(range)headers["Content-Range"]="bytes "+start+"-"+end+"/"+TOTAL;
  if(event.request.method==="HEAD")return new Response(null,{status:range?206:200,headers});
  let cursor=start;
  const stream=new ReadableStream({
   async pull(controller){
    try{
     if(cursor>end){controller.close();return}
     const i=Math.floor(cursor/PART),a=cursor-i*PART,b=Math.min(PART,end-i*PART+1);
     const path=new URL("part-"+String(i).padStart(2,"0")+".bin",self.registration.scope);
     const res=await fetch(path);if(!res.ok)throw Error("Media part "+i+" unavailable");
     const bytes=new Uint8Array(await res.arrayBuffer());if(bytes.length<b)throw Error("Incomplete media part");
     controller.enqueue(bytes.subarray(a,b));cursor=i*PART+b;if(cursor>end)controller.close();
    }catch(e){controller.error(e)}
   }
  });
  return new Response(stream,{status:range?206:200,headers});
 })());
});
