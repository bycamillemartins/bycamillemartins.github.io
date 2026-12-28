/* Offline reader: never requests another book or privileged data. */
(() => {
"use strict";
const path="/livros/.arde-offline-data-v1.json",cacheName="camille-arde-offline-v1";
async function pages(){
  if(!("caches" in window)||!(await caches.keys()).includes(cacheName))throw Error("Leitura não salva.");
  const cache=await caches.open(cacheName),hit=await cache.match(new URL(path,location.origin).href);
  if(!hit)throw Error("Leitura não salva.");
  const rows=await hit.json();
  if(!Array.isArray(rows)||rows.length!==40||rows.some((r,i)=>r.page_number!==i+1||typeof r.body!=="string"))throw Error("Edição incompleta.");
  return rows;
}
const retry=document.getElementById("retry");
function explain(){document.getElementById("gate-status").textContent="Esta leitura não está salva neste dispositivo. Volte à biblioteca e selecione Salvar leitura offline enquanto estiver conectado.";retry.hidden=true;}
window.ArdeRelease={pages,available:async()=>{try{await pages();return true}catch{return false}},watch(callback){let stopped=false;pages().then(()=>{if(!stopped)callback(true,null)},()=>{if(!stopped)explain()});return()=>{stopped=true}}};
})();
