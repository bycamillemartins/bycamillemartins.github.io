(()=>{'use strict';
const books={criatura:'Criatura',linger:'Linger',voronova:'Voronova'},files=new Map();
const slug=location.pathname.includes('linger')?'linger':location.pathname.includes('voronova')?'voronova':'criatura';
if(navigator.share&&navigator.canShare&&typeof File==='function')fetch('/livros/assets/share-'+slug+'.jpg?v=20261226',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(b=>{if(b.size&&b.type.startsWith('image/'))files.set(slug,new File([b],slug+'-capa.jpg',{type:'image/jpeg'}))}).catch(()=>{});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-farewell-share]');if(!b)return;
 const slug=b.dataset.farewellShare,title=books[slug];if(!title)return;
 const url='https://bycamillemartins.github.io/'+slug+'/',status=b.closest('.reader-farewell')?.querySelector('[role="status"]'),name=title+' — Camille Martins de Almeida';
 const file=files.get(slug);let can=false;try{can=!!(file&&navigator.canShare({files:[file]}))}catch{}
 try{if(navigator.share){if(can){await navigator.share({files:[file],title:name,text:title+'\n'+url})}else await navigator.share({title:name,url});return}
 if(navigator.clipboard){await navigator.clipboard.writeText(url);if(status)status.textContent='Link copiado.';return}}catch(err){if(err.name==='AbortError')return;try{if(navigator.clipboard){await navigator.clipboard.writeText(url);if(status)status.textContent='Link copiado.';return}}catch{}}
 if(status)status.textContent=url;
});
})();
