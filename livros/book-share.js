(()=>{'use strict';
const canonical=document.querySelector('link[rel="canonical"]'),meta=document.querySelector('meta[property="og:image"]');
if(!canonical||!meta)return;
const url=canonical.href,slug=new URL(url).pathname.split('/').filter(Boolean)[0],title=({criatura:'Criatura',linger:'Linger',voronova:'Voronova'})[slug];if(!title)return;
const fullTitle=title+' — Camille Martins de Almeida',message=({criatura:'Leia gratuitamente Criatura.',linger:'Conheça Linger.',voronova:'Conheça Voronova.'})[slug];
const status=document.getElementById('shareStatus'),button=document.getElementById('shareLink')||document.getElementById('share');
const supportsFiles=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&typeof File==='function';
let file=null,loading=false,failed=false;
function prepare(){if(!supportsFiles||loading||file)return;loading=true;fetch(meta.content,{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('cover');return r.blob()}).then(b=>{if(!b.size||!b.type.startsWith('image/'))throw Error('cover');file=new File([b],slug+'-capa.jpg',{type:'image/jpeg'});failed=false}).catch(()=>{failed=true}).finally(()=>{loading=false})}
prepare();
function say(target,message){if(target)target.textContent=message}
async function onlyLink(target){try{if(navigator.share){await navigator.share({title:fullTitle,text:message,url});return}if(navigator.clipboard){await navigator.clipboard.writeText(url);say(target,'Link copiado.');return}}catch(e){if(e.name==='AbortError')return}say(target,url)}
async function share(target){let canSend=false;try{canSend=!!(supportsFiles&&file&&navigator.canShare({files:[file]}))}catch{}if(canSend){try{await navigator.share({files:[file],title:fullTitle,text:message+'\n'+url});say(target,'');return}catch(e){if(e.name==='AbortError')return;say(target,'O aplicativo não aceitou a imagem. Compartilhando o link do livro.');return onlyLink(target)}}if(supportsFiles&&loading&&!failed){say(target,'Preparando a capa. Toque em Compartilhar novamente em instantes.');return}return onlyLink(target)}
if(button){button.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();share(status)},true);const copy=document.createElement('button');copy.type='button';copy.className=button.className;copy.textContent='Copiar link';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(url);say(status,'Link copiado.')}catch{say(status,url)}});button.after(copy)}
document.addEventListener('click',e=>{const b=e.target.closest('.vor-keepsake button');if(!b)return;e.preventDefault();e.stopImmediatePropagation();share(b.parentElement.querySelector('[role="status"]'))},true);
})();