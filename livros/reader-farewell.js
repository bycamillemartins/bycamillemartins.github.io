(()=>{'use strict';
const books={criatura:{title:'Criatura',paper:'#f0ede6',ink:'#36332f',line:'#aba397'},linger:{title:'Linger',paper:'#eaf0f2',ink:'#233d50',line:'#91a6b2'},voronova:{title:'Voronova',paper:'#f8edf0',ink:'#513540',line:'#c799ab'}};
const root='https://bycamillemartins.github.io/';
function publicUrl(slug){return root+slug+'/'}
function paintCard(canvas,book,slug,img){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponível');
 ctx.fillStyle=book.paper;ctx.fillRect(0,0,1080,1350);
 ctx.strokeStyle=book.line;ctx.lineWidth=2;ctx.strokeRect(40,40,1000,1270);
 ctx.textAlign='center';ctx.fillStyle=book.ink;
 ctx.font='30px Georgia';ctx.fillText('LEITURA CONCLUÍDA',540,125);
 const scale=Math.min(540/img.naturalWidth,730/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 ctx.save();ctx.shadowColor='#261e1b44';ctx.shadowBlur=22;ctx.shadowOffsetY=12;ctx.drawImage(img,(1080-w)/2,190+(730-h)/2,w,h);ctx.restore();
 ctx.font='70px Georgia';ctx.fillText(book.title,540,1012,950);
 ctx.font='31px Georgia';ctx.fillText('Camille Martins de Almeida',540,1067,940);
 ctx.strokeStyle=book.line;ctx.beginPath();ctx.moveTo(450,1110);ctx.lineTo(630,1110);ctx.stroke();
 ctx.font='26px Georgia';ctx.fillText('Meus parabéns. E meus sentimentos.',540,1165,940);
 ctx.font='24px Arial';ctx.fillText(publicUrl(slug).replace(/^https:\/\//,''),540,1240,940);
}
const css=document.createElement('style');css.textContent='#camille-farewell-card{box-sizing:border-box;width:min(92vw,420px);max-height:90vh;max-height:90dvh;padding:18px;border:1px solid currentColor;border-radius:8px;background:var(--paper,#f4efe5);color:var(--ink,#40382e);overflow:auto}#camille-farewell-card::backdrop{background:#0009}#camille-farewell-card h2{font:400 24px/1.2 Georgia,serif;margin:0 0 12px}#camille-farewell-card .farewell-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px}#camille-farewell-card .farewell-card-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#camille-farewell-card button{background:transparent;color:inherit;min-height:44px;border:1px solid currentColor;border-radius:4px;padding:8px 12px;font:14px/1.4 system-ui,sans-serif;cursor:pointer}#camille-farewell-card button:disabled{opacity:.55;cursor:wait}#camille-farewell-card button:focus-visible,#camille-farewell-card a:focus-visible{outline:2px solid currentColor;outline-offset:3px}#camille-farewell-card canvas{display:block;width:min(100%,250px);height:auto;margin:12px auto;border:1px solid currentColor}#camille-farewell-card [hidden]{display:none!important}#camille-farewell-card .farewell-card-status{font:13px/1.5 system-ui,sans-serif;overflow-wrap:anywhere;margin:8px 0}';document.head.append(css);
let dialog,request=0,blob=null,file=null,current=null,opener=null;
function canShare(f){try{return !!(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]}))}catch{return false}}
function makeDialog(){
 if(dialog)return dialog;
 dialog=document.createElement('dialog');dialog.id='camille-farewell-card';dialog.setAttribute('aria-labelledby','camille-farewell-title');
 dialog.innerHTML='<div class="farewell-card-head"><h2 id="camille-farewell-title">Cartão de conclusão</h2><button type="button" data-close aria-label="Fechar cartão">×</button></div><canvas width="1080" height="1350" role="img" aria-label="Cartão de leitura concluída" hidden></canvas><p class="farewell-card-status" role="status"></p><div class="farewell-card-actions"><button type="button" data-download disabled>Baixar cartão</button><button type="button" data-share hidden>Compartilhar</button><button type="button" data-link>Copiar link da obra</button></div>';
 document.body.append(dialog);
 const q=s=>dialog.querySelector(s),status=q('[role="status"]');
 q('[data-close]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{request++;blob=null;file=null;if(opener?.isConnected)opener.focus({preventScroll:true})});
 q('[data-download]').onclick=()=>{if(!blob||!current)return;const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=current+'-leitura-concluida.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
 q('[data-share]').onclick=async()=>{if(!current||!canShare(file))return;try{await navigator.share({files:[file],title:'Leitura concluída: '+books[current].title,text:publicUrl(current)})}catch(e){if(e.name!=='AbortError')status.textContent='O aplicativo não aceitou o cartão. Você ainda pode baixá-lo.'}};
 q('[data-link]').onclick=async()=>{if(!current)return;const url=publicUrl(current);try{if(navigator.clipboard){await navigator.clipboard.writeText(url);status.textContent='Link copiado.';return}}catch{}status.textContent=url};
 return dialog;
}
async function fallback(slug,b){const url=publicUrl(slug),status=b.closest('.reader-farewell,.vor-farewell')?.querySelector('[role="status"]');try{if(navigator.share){await navigator.share({title:books[slug].title,url});return}}catch(e){if(e.name==='AbortError')return}try{if(navigator.clipboard){await navigator.clipboard.writeText(url);if(status)status.textContent='Link copiado.';return}}catch{}if(status)status.textContent=url}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-farewell-share]');if(!b)return;const slug=b.dataset.farewellShare,book=books[slug];if(!book)return;
 const d=makeDialog();if(typeof d.showModal!=='function'){await fallback(slug,b);return}
 current=slug;opener=b;const id=++request,q=s=>d.querySelector(s),status=q('[role="status"]'),canvas=q('canvas');
 blob=null;file=null;canvas.setAttribute('aria-label','Cartão de leitura concluída de '+book.title);canvas.hidden=true;q('[data-download]').disabled=true;q('[data-share]').hidden=true;status.textContent='Preparando seu cartão…';if(!d.open)d.showModal();
 try{const img=new Image();img.src='/livros/assets/share-'+slug+'.jpg?v=20261226';if(typeof img.decode==='function')await img.decode();else await new Promise((resolve,reject)=>{if(img.complete&&img.naturalWidth)resolve();else{img.onload=resolve;img.onerror=reject}});if(id!==request)return;
 paintCard(canvas,book,slug,img);const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(id!==request)return;if(!image)throw Error('Imagem não disponível');
 blob=image;if(typeof File==='function')try{file=new File([image],slug+'-leitura-concluida.png',{type:'image/png'})}catch{}canvas.hidden=false;q('[data-download]').disabled=false;q('[data-share]').hidden=!canShare(file);status.textContent='Você terminou o livro. Meus parabéns. E meus sentimentos.';
 }catch{if(id===request)status.textContent='O cartão não conseguiu chegar até aqui. Você ainda pode copiar o link da obra.'}
});
})();