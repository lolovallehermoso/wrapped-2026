"use strict";
for(const el of document.querySelectorAll("[data-rating]")){
 const name=el.dataset.rating;
 for(let i=1;i<=5;i++){
  const lab=document.createElement("label"), input=document.createElement("input"), sp=document.createElement("span");
  input.type="radio";input.name=name;input.value=i;input.required=true;input.setAttribute("aria-label",i+" de 5");
  sp.textContent=i;lab.append(input,sp);el.append(lab);
 }
}
const form=document.getElementById("feedbackForm"), status=document.getElementById("feedbackStatus"), send=document.getElementById("sendFeedback");
form.addEventListener("submit",async e=>{
 e.preventDefault();if(!form.reportValidity())return;
 if(form.getAttribute("aria-busy")==="true")return;
 const data=new FormData(form);
 const payload={role:data.get("role")||null,service_rating:Number(data.get("service_rating")),value_rating:Number(data.get("value_rating")),priorities:data.getAll("priorities"),suggestion:String(data.get("suggestion")||"").trim()||null};
 status.classList.remove("error");status.textContent="Guardando tu opinión…";send.disabled=true;form.setAttribute("aria-busy","true");
 try{
  const cfg=window.WRAPPED_BACKEND;
  if(!cfg||!cfg.url||!cfg.key)throw Error("Configuración de conexión no disponible");
  const result=await fetch(cfg.url+"/rest/v1/wrapped_2026_feedback",{method:"POST",headers:{"apikey":cfg.key,"Content-Type":"application/json","Prefer":"return=minimal"},body:JSON.stringify(payload)});
  if(!result.ok)throw Error("HTTP "+result.status);
  form.reset();status.textContent="¡Gracias! Tu opinión quedó registrada y será tenida en cuenta para las próximas mejoras de LOLO.";send.textContent="Opinión enviada";send.disabled=true;
 }catch(err){
  status.textContent="No pudimos registrar tu opinión. Revisá tu conexión e intentá de nuevo.";status.classList.add("error");send.disabled=false;
 }finally{form.removeAttribute("aria-busy")}
});
function showReport(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(typeof film!=="undefined")film.pause();
 document.getElementById("informe").scrollIntoView({behavior:"smooth",block:"start"});
 document.getElementById("reportTitle").focus({preventScroll:true});
}
document.getElementById("endReport").addEventListener("click",showReport);
document.getElementById("topReport").addEventListener("click",e=>{e.preventDefault();showReport()});
