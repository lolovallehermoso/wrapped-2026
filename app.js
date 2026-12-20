"use strict";
const $=id=>document.getElementById(id);
const film=$("film"), intro=$("intro"), app=$("app"), dialog=$("chapterDialog");
const titles=["Bienvenida","Nuestro impacto","Siempre presente","Una inteligencia más avanzada","Cada turista es diferente","El momento perfecto","Una agenda inteligente","Lolo toma la iniciativa","Impulsando la economía local","Lo que buscan los visitantes","Cada segundo cuenta","Detrás de cada respuesta","Un año de evolución","Gracias","Lo que viene"];
const starts=[0,15.3333,33.4167,49.0833,70.0417,88.7917,105.75,125.8333,150.7917,170.7917,189.5417,204.75,225,249.0833,259.5];
const total=272.2083333333333;
const ends=[...starts.slice(1),total];
let active=0, started=false, prepared=false, preparation, ending=false, pendingTime=null, lastTime=0, showCaptions=false;
const segments=[], menuItems=[];
const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const icon=(btn,t,title)=>{btn.textContent=t;btn.setAttribute("aria-label",title);};
for(let i=0;i<titles.length;i++){
 const segment=document.createElement("button");segment.className="segment";segment.title=titles[i];segment.setAttribute("aria-label","Capítulo "+(i+1)+": "+titles[i]);const fill=document.createElement("span");segment.append(fill);segment.onclick=()=>go(i,true);$("progress").append(segment);segments.push(segment);
 const row=document.createElement("button");row.className="chapter-item";row.innerHTML='<span class="chapter-index">'+String(i+1).padStart(2,"0")+'</span><span class="chapter-label">'+titles[i]+'</span><span class="chapter-duration">'+fmt(starts[i])+'</span>';row.onclick=()=>{dialog.close();go(i,true)};$("chapterList").append(row);menuItems.push(row);
}
function update(){
 const t=started?(pendingTime??film.currentTime??lastTime):0;
 active=Math.max(0,starts.findLastIndex(x=>x<=t+.002));
 $("chapterNo").textContent=String(active+1).padStart(2,"0")+" / "+titles.length;
 $("chapterTitle").textContent=titles[active];
 $("time").textContent=fmt(t)+" / "+fmt(total);
 for(let i=0;i<segments.length;i++){
  const x=Math.max(0,Math.min(1,(t-starts[i])/(ends[i]-starts[i])));
  segments[i].firstChild.style.width=(100*x)+"%";
  segments[i].setAttribute("aria-current",i===active?"true":"false");
  menuItems[i].setAttribute("aria-current",i===active?"true":"false");
 }
 $("prev").disabled=active===0;
 $("leftZone").disabled=active===0;
 $("next").disabled=active===titles.length-1;
 $("rightZone").disabled=active===titles.length-1;
 icon($("play"),!started||film.paused||ending?"▶":"Ⅱ",!started||film.paused||ending?"Reproducir":"Pausar");
}
function loading(message,onRetry=false){
 $("noticeText").textContent=message;$("retry").hidden=!onRetry;$("notice").hidden=false;
}
function hideLoading(){$("notice").hidden=true}
async function prepare(){
 if(prepared)return;
 if(preparation)return preparation;
 preparation=(async()=>{
   if(location.protocol==="file:"){film.src="wrapped.mp4"}
   else{
    if(!("serviceWorker" in navigator))throw Error("Este navegador no admite la reproducción desde el sitio.");
    await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller){
      await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("No se pudo iniciar el reproductor.")),12000);
       navigator.serviceWorker.addEventListener("controllerchange",()=>{clearTimeout(timer);resolve()},{once:true});
       if(navigator.serviceWorker.controller){clearTimeout(timer);resolve()}
      });
    }
    film.src=new URL("media/wrapped.mp4?v=3",location.href).href;
   }
   prepared=true;film.load();
 })();
 try{await preparation}finally{preparation=null}
}
async function play(){
 if(!started||ending){await go(0,true);return}
 try{await film.play()}catch(e){if(e.name!=="AbortError"){hideLoading();icon($("play"),"▶","Reproducir");}}
 update();
}
async function go(i,autoplay){
 i=Math.max(0,Math.min(titles.length-1,i));started=true;ending=false;intro.pause();
 $("welcome").hidden=true;$("ending").hidden=true;
 pendingTime=starts[i]+(i===0?0:.012);lastTime=pendingTime;update();
 loading("Cargando capítulo…");
 try{
  await prepare();if(film.readyState===0){
    await new Promise((resolve,reject)=>{const ok=()=>{clean();resolve()},bad=()=>{clean();reject(Error("No se pudo cargar el video."))},clean=()=>{film.removeEventListener("loadedmetadata",ok);film.removeEventListener("error",bad)};
      film.addEventListener("loadedmetadata",ok,{once:true});film.addEventListener("error",bad,{once:true});if(film.readyState>0)ok();
    });
  }
  if(pendingTime!==null){film.currentTime=pendingTime;pendingTime=null}
  if(autoplay){try{await film.play()}catch(e){if(e.name!=="AbortError")hideLoading()}}
  else film.pause();
  if(film.readyState>=2)hideLoading();
 }catch(e){loading("No se pudo cargar la presentación. "+e.message,true)}
 update();
}
function toggle(){if(!started||ending){go(0,true);return}if(film.paused)play();else film.pause();update()}
function step(d){if(!started){go(d>0?1:0,true);return}const n=active+d;if(n>=0&&n<titles.length)go(n,true)}
function menu(){if(dialog.open)return;dialog.showModal();menuItems[active].scrollIntoView({block:"nearest"})}
$("start").onclick=()=>go(0,true);$("restart").onclick=()=>go(0,true);$("retry").onclick=()=>go(active,true);
$("prev").onclick=()=>step(-1);$("next").onclick=()=>step(1);$("leftZone").onclick=()=>step(-1);$("rightZone").onclick=()=>step(1);$("play").onclick=toggle;
$("chaptersBtn").onclick=menu;$("endMenu").onclick=menu;$("closeMenu").onclick=()=>dialog.close();
dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
film.addEventListener("click",toggle);
for(const ev of ["timeupdate","play","pause","seeked","loadedmetadata"]){film.addEventListener(ev,()=>{lastTime=film.currentTime;update()});}
for(const ev of ["canplay","playing","seeked"]){film.addEventListener(ev,hideLoading)}
film.addEventListener("waiting",()=>{if(started&&!film.paused&&!ending)loading("Cargando capítulo…")});
film.addEventListener("error",()=>{if(started)loading("Hubo un problema al cargar el video.",true)});
film.addEventListener("ended",()=>{pendingTime=total;ending=true;$("ending").hidden=false;hideLoading();update()});
function mute(){film.muted=!film.muted;icon($("mute"),film.muted?"×":"♪",film.muted?"Activar sonido":"Silenciar");$("mute").setAttribute("aria-pressed",String(film.muted))}
$("mute").onclick=mute;$("volume").oninput=e=>{film.volume=Number(e.target.value);if(film.volume>0&&film.muted)mute()};
const track=film.addTextTrack("subtitles","Español","es");track.mode="hidden";
for(const c of (window.CAPTIONS||[])){track.addCue(new VTTCue(c[0],c[1],c[2]))}
$("cc").onclick=()=>{showCaptions=!showCaptions;track.mode=showCaptions?"showing":"hidden";$("cc").setAttribute("aria-pressed",String(showCaptions));$("cc").setAttribute("aria-label",showCaptions?"Desactivar subtítulos":"Activar subtítulos")};
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else if(app.requestFullscreen)await app.requestFullscreen();else if(film.webkitEnterFullscreen){if(!started)await go(0,true);film.webkitEnterFullscreen()}}catch{}}
$("full").onclick=fullscreen;
document.addEventListener("keydown",e=>{if(dialog.open||/INPUT|BUTTON|TEXTAREA/.test(e.target.tagName)&&e.key===" ")return;if(e.key==="ArrowRight"){e.preventDefault();step(1)}else if(e.key==="ArrowLeft"){e.preventDefault();step(-1)}else if(e.key===" "){e.preventDefault();toggle()}else if(e.key.toLowerCase()==="m")mute();else if(e.key.toLowerCase()==="f")fullscreen()});
let startX=0,startY=0;
$("stage").addEventListener("touchstart",e=>{startX=e.changedTouches[0].clientX;startY=e.changedTouches[0].clientY},{passive:true});
$("stage").addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;if(started&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)},{passive:true});
function tick(){if(started&&!film.paused)update();requestAnimationFrame(tick)}tick();update();
prepare().catch(e=>{console.warn(e)});
