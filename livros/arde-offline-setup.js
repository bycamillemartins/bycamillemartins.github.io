(() => {
"use strict";
const save=document.getElementById("save"),open=document.getElementById("open"),remove=document.getElementById("remove"),status=document.getElementById("status");
async function refresh(){try{const saved=await ArdeOffline.ready();save.hidden=saved;open.hidden=remove.hidden=!saved;save.disabled=false;remove.disabled=false;status.textContent=saved?"Edição completa salva neste dispositivo.":"Conecte-se à internet para salvar a edição."}catch{save.disabled=true;status.textContent="O armazenamento offline não está disponível neste navegador."}}
async function worker(){
 if(!("serviceWorker" in navigator)||!("caches" in window))throw Error("Navegador incompatível.");
 await navigator.serviceWorker.register("/livros/sw.js",{scope:"/livros/"});
 if(!navigator.serviceWorker.controller)await Promise.race([new Promise(resolve=>navigator.serviceWorker.addEventListener("controllerchange",resolve,{once:true})),new Promise(resolve=>setTimeout(resolve,12000))]);
 if(!navigator.serviceWorker.controller)throw Error("Atualize esta página e tente novamente.");
}
save.addEventListener("click",async()=>{save.disabled=true;status.textContent="Salvando as 40 páginas e os recursos do leitor…";try{await worker();await ArdeOffline.save();await refresh()}catch(error){save.disabled=false;status.textContent=error.message==="Atualize esta página e tente novamente."?error.message:"Não foi possível salvar a edição completa. Confira a conexão e tente novamente."}});
remove.addEventListener("click",async()=>{remove.disabled=true;try{await ArdeOffline.remove();await refresh();status.textContent="Cópia removida. Seu progresso de leitura continua salvo."}catch{remove.disabled=false;status.textContent="Não foi possível remover a cópia."}});
refresh();
if("serviceWorker" in navigator)navigator.serviceWorker.register("/livros/sw.js",{scope:"/livros/"}).catch(()=>{});
})();
