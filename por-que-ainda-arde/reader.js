(() => {
"use strict";
const slug="por-que-ainda-arde",title="Por que ainda arde?",gate=document.getElementById("gate"),status=document.getElementById("gate-status"),retry=document.getElementById("retry"),root=document.getElementById("reader");
const startAtCover=new URLSearchParams(location.search).get("resume")!=="1";
if(startAtCover&&"scrollRestoration" in history)history.scrollRestoration="manual";
let loading=false,mounted=false,stop;
function compactHeader(){
 const header=root.querySelector(".lit-header"),top=header.querySelector(".lit-topline"),menu=header.querySelector(".lit-more"),controls=menu.querySelector(".lit-more-controls"),tools=header.querySelector(".lit-tools");
 const toc=tools.querySelector('[data-act="toc"]'),mark=tools.querySelector('[data-act="mark"]'),notebook=tools.querySelector('[data-act="notebook"]');
 top.insertBefore(toc,menu);controls.prepend(mark,notebook);tools.remove();
 controls.append(header.querySelector(".lit-memory"),header.querySelector(".lit-estimate"));
 const track=header.querySelector(".lit-track"),progress=document.createElement("div"),number=document.createElement("span");
 progress.className="arde-progress-row";number.className="arde-progress-number";number.setAttribute("aria-hidden","true");
 track.before(progress);progress.append(track,number);
 const refresh=()=>{number.textContent=(track.getAttribute("aria-valuenow")||"0")+"%";};refresh();new MutationObserver(refresh).observe(track,{attributes:true,attributeFilter:["aria-valuenow"]});
 header.classList.add("arde-compact");
 document.addEventListener("click",e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&menu.open&&!root.querySelector("dialog[open]")){menu.open=false;menu.querySelector("summary").focus({preventScroll:true})}});
 const cover=root.querySelector("#lit-page-1 img");if(cover){cover.loading="eager";cover.fetchPriority="high";}
 if(startAtCover)requestAnimationFrame(()=>window.scrollTo(0,0));
}
async function mount(){
 if(loading||mounted)return;loading=true;retry.hidden=true;status.textContent="Carregando a edição...";
 try {
  const rows=await ArdeRelease.pages();
  if(!rows.length){status.textContent="A leitura integral ainda não está liberada. Voltaremos a consultar o lançamento automaticamente.";return}
  if(rows.length!==40||rows.some((r,i)=>r.page_number!==i+1||typeof r.body!=="string"))throw new Error("Edição incompleta.");
  const api=window.ReaderData||localStorage;
  const store={get:k=>api.getItem(slug+"-"+k+"-v1"),set:(k,v)=>api.setItem(slug+"-"+k+"-v1",v)};
  gate.hidden=true;
  LiteraryReader.mount(root,{slug,title,rows,frontCount:5,label:"Primeira edição · 40 páginas",store,startAtCover});
  compactHeader();
  mounted=true;stop?.();
 }catch(error){root.hidden=true;gate.hidden=false;status.textContent="Não foi possível carregar o livro. Confira sua conexão e tente novamente.";retry.hidden=false}
 finally{loading=false}
}
retry.addEventListener("click",mount);
stop=ArdeRelease.watch((released,error)=>{
 if(mounted)return;
 if(released){mount();return}
 if(error){status.textContent="Não foi possível consultar o lançamento. Tente novamente.";retry.hidden=false;}
 else status.textContent="Aguardando a confirmação da leitura pelo servidor.";
});
})();
