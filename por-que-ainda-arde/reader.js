(() => {
"use strict";
const slug="por-que-ainda-arde",title="Por que ainda arde?",gate=document.getElementById("gate"),status=document.getElementById("gate-status"),retry=document.getElementById("retry"),root=document.getElementById("reader");
let loading=false,mounted=false,stop;
async function mount(){
 if(loading||mounted)return;loading=true;retry.hidden=true;status.textContent="Carregando a edição...";
 try {
  const rows=await ArdeRelease.pages();
  if(!rows.length){status.textContent="A leitura integral ainda não está liberada. Voltaremos a consultar o lançamento automaticamente.";return}
  if(rows.length!==40||rows.some((r,i)=>r.page_number!==i+1||typeof r.body!=="string"))throw new Error("Edição incompleta.");
  const api=window.ReaderData||localStorage;
  const store={get:k=>api.getItem(slug+"-"+k+"-v1"),set:(k,v)=>api.setItem(slug+"-"+k+"-v1",v)};
  gate.hidden=true;
  LiteraryReader.mount(root,{slug,title,rows,frontCount:5,label:"Primeira edição · 40 páginas",store});
  mounted=true;stop?.();
 }catch(error){root.hidden=true;gate.hidden=false;status.textContent="Não foi possível carregar o livro. Confira sua conexão e tente novamente.";retry.hidden=false}
 finally{loading=false}
}
retry.addEventListener("click",mount);
stop=ArdeRelease.watch((released,error)=>{
 if(mounted)return;
 if(released){mount();return}
 if(error){status.textContent="Não foi possível consultar o lançamento. Tente novamente.";retry.hidden=false;}
 else status.textContent="A leitura integral está protegida até a meia-noite de 28 de dezembro, horário de Brasília.";
});
})();
