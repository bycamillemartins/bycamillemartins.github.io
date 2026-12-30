(() => {
  const slug="por-que-ainda-arde";
  const item=document.querySelector('.shelf-item[data-slug="'+slug+'"]');
  if(!item)return;
  const count=document.getElementById("bookCount");
  ArdeRelease.watch((released,error)=>{
    if(!released)return;
    item.dataset.released="true";
    item.dataset.read="/por-que-ainda-arde/ler.html";
    item.dataset.formats="Leitura integral gratuita online";
    for(const el of document.querySelectorAll("[data-arde-status]"))el.textContent="Leitura gratuita";
    if(count&&document.documentElement.dataset.page!=="estante"&&!document.getElementById("bookSearch")?.value)count.textContent="4 obras · 3 disponíveis";
    const dialog=document.getElementById("bookDetails");
    if(dialog?.open&&document.getElementById("detailTitle")?.textContent==="Por que ainda arde?"){const a=document.getElementById("detailRead");let saved;try{saved=JSON.parse((window.ReaderData||localStorage).getItem("por-que-ainda-arde-position-v1")||"null")}catch(_){}const resume=!!(saved&&(saved.page>1||saved.fraction>.05));a.href=item.dataset.read+"?"+(resume?"resume=1":"start=1");a.textContent=resume?"Continuar leitura":"Começar leitura";}
  });
})();
