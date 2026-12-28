/* Explicit, device-only copy of a publicly released book. */
(() => {
"use strict";
const CACHE="camille-arde-offline-v1", DATA="/livros/.arde-offline-data-v1.json";
const ASSETS=["/livros/arde-offline.html","/livros/arde-offline-source.js?v=1","/livros/literary-reader-v4.css?v=portrait1","/por-que-ainda-arde/reader.css?v=7","/livros/reader-state-v4.js?v=arde1","/livros/literary-reader-v4.js?v=arde-criatura2","/por-que-ainda-arde/reader.js?v=4","/criatura/assets/bodoni.woff","/criatura/assets/autora-35957.webp","/por-que-ainda-arde/assets/cinzas.webp"];
const absolute=path=>new URL(path,location.origin).href;
const valid=rows=>Array.isArray(rows)&&rows.length===40&&rows.every((row,i)=>row.page_number===i+1&&typeof row.body==="string");
async function ready(){if(!(await caches.keys()).includes(CACHE))return false;const c=await caches.open(CACHE);const hits=await Promise.all([DATA,...ASSETS].map(path=>c.match(absolute(path))));if(!hits.every(Boolean))return false;try{return valid(await hits[0].json())}catch{return false}}
async function save(){
  if(!window.ArdeRelease)throw Error("Leitura indisponível.");
  // The public database release policy, rather than the browser clock, authorizes this copy.
  const rows=await window.ArdeRelease.pages();
  if(!valid(rows))throw Error("Edição incompleta ou não liberada.");
  const responses=await Promise.all(ASSETS.map(async path=>{
    const r=await fetch(absolute(path),{cache:"reload",credentials:"same-origin"});
    if(!r.ok||r.type==="opaque"||r.redirected)throw Error("Arquivo de leitura indisponível.");
    if(path.endsWith(".html")&&!r.headers.get("content-type")?.includes("text/html"))throw Error("Página inválida.");
    return [absolute(path),r];
  }));
  const c=await caches.open(CACHE);
  // Publish the manifest only after every resource was saved.
  await c.delete(absolute(DATA));
  try{await Promise.all(responses.map(([path,r])=>c.put(path,r)));
    await c.put(absolute(DATA),new Response(JSON.stringify(rows),{headers:{"Content-Type":"application/json; charset=utf-8"}}));
    if(!await ready())throw Error("Cópia incompleta.");
  }catch(error){await c.delete(absolute(DATA));throw error}
}
window.ArdeOffline={ready,save,remove:()=>caches.delete(CACHE)};
const entry=document.getElementById('ardeOfflineSavedEntry');if(entry){const refresh=()=>ready().then(saved=>{entry.hidden=!saved}).catch(()=>{entry.hidden=true});refresh();window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})}
})();
