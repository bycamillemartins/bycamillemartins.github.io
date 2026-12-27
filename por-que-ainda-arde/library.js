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
    if(count&&document.documentElement.dataset.page!=="estante")count.textContent="4 obras · 2 disponíveis";
    const dialog=document.getElementById("bookDetails");
    if(dialog?.open&&document.getElementById("detailTitle")?.textContent==="Por que ainda arde?"){const a=document.getElementById("detailRead");a.href=item.dataset.read;a.textContent="Começar leitura";}
  });
})();
