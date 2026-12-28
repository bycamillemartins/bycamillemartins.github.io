(() => {
 "use strict";
 const $ = id => document.getElementById(id);
 const theme = $("theme");
 function setTheme(value) { document.documentElement.dataset.theme=value;theme.textContent=value==="dark"?"☀":"☾";theme.setAttribute("aria-label",value==="dark"?"Ativar tema claro":"Ativar tema escuro");try{localStorage.setItem("arde-site-theme",value)}catch(_){} }
 setTheme(document.documentElement.dataset.theme);
 theme.addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
 $("share").addEventListener("click", async () => {
 const url="https://bycamillemartins.github.io/por-que-ainda-arde/";
 try { if(navigator.share) await navigator.share({title:"Por que ainda arde?",text:"Camille Martins de Almeida",url}); else {await navigator.clipboard.writeText(url);$("share-status").textContent="Link copiado.";}} catch(e){if(e.name!=="AbortError")$("share-status").textContent="Não foi possível compartilhar. Link: "+url;}
 });
 let open=false;
 function tick(){if(open)return;const s=Math.max(0,Math.ceil((ArdeRelease.RELEASE-Date.now())/1000));$("hours").textContent=String(Math.floor(s/3600)).padStart(2,"0");$("minutes").textContent=String(Math.floor(s%3600/60)).padStart(2,"0");$("seconds").textContent=String(s%60).padStart(2,"0")}
 tick(); const clock=setInterval(tick,1000);
 ArdeRelease.watch((released,error)=>{
 if(released){open=true;clearInterval(clock);$("countdown").hidden=true;$("release-date").textContent="Lançado em 27 de dezembro de 2026";$("release-status").textContent="A leitura integral está disponível.";let saved;try{saved=JSON.parse((window.ReaderData||localStorage).getItem("por-que-ainda-arde-position-v1")||"null")}catch(_){}$("read").hidden=false;$("read").href="./ler.html?start=1";$("resume").href="./ler.html?resume=1";$("resume").hidden=!(saved&&(saved.page>1||saved.fraction>.05));return}
 $("release-status").textContent=error?"Não foi possível consultar o lançamento. Tentaremos novamente.":Date.now()>=ArdeRelease.RELEASE?"Aguardando a confirmação do lançamento pelo servidor.":"A leitura integral será liberada nesta data.";
 });
})();
