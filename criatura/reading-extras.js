(() => {
'use strict';
const $=id=>document.getElementById(id);
const sections=[...document.querySelectorAll('.reading-page > .reading-chapter')];
const chapterMap=new Map(sections.map(sec=>{
 const id=Number(sec.id.slice(4));
 const title=sec.querySelector('h1')?.textContent?.trim()||'Página em branco';
 const words=sec.querySelectorAll('p');
 const count=[...words].reduce((n,p)=>n+(p.textContent.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)||[]).length,0);
 return [id,{id,title,count}];
}));
const label=id=>chapterMap.get(id)?.title||'Trecho da obra';
const minutes=words=>Math.max(1,Math.ceil(words/200));
const notebook=$('notebookDialog'),chapterSelect=$('noteChapter'),noteText=$('noteText'),noteStatus=$('noteStatus'),savedNotes=$('savedNotes'),favoriteList=$('favoriteList');
const tabs={notes:$('notesTab'),favorites:$('favoritesTab')};
const quoteDialog=$('quoteDialog'),canvas=$('quoteCanvas'),ctx=canvas.getContext('2d'),download=$('quoteDownload'),share=$('quoteShare'),copy=$('quoteCopy'),quoteStatus=$('quoteStatus');
let current=0,notes={},activePanel='notes',activeQuote=null,activeFile=null,quoteReturn=null,notebookOpener=null,activeDrawing=0;
const noteKey='criatura-private-notes-v1';
try{const v=JSON.parse((window.ReaderData||localStorage).getItem(noteKey)||'{}');if(v&&typeof v==='object'&&!Array.isArray(v))for(const [id,value] of Object.entries(v))if(chapterMap.has(Number(id))&&typeof value==='string')notes[id]=value.slice(0,4000)}catch{}
function persist(id){
 try{const api=window.ReaderData||localStorage;const latest=JSON.parse(api.getItem(noteKey)||'{}');const next=latest&&typeof latest==='object'&&!Array.isArray(latest)?latest:{};if(Object.hasOwn(notes,id))next[id]=notes[id];else delete next[id];api.setItem(noteKey,JSON.stringify(next));notes=next;noteStatus.textContent='Anotação salva neste navegador.';return true;}
 catch{noteStatus.textContent='Não foi possível salvar. A anotação ficará apenas nesta sessão.';return false;}
}
for(const {id,title} of chapterMap.values()){
 if(id===13||id===16)continue;
 const o=document.createElement('option');o.value=id;o.textContent=id>=17?'Além das páginas · '+title:title;chapterSelect.append(o);
}
function choosePanel(name){
 activePanel=name;
 $('notesPane').hidden=name!=='notes';$('favoritesPane').hidden=name!=='favorites';
 for(const [k,b] of Object.entries(tabs))b.setAttribute('aria-pressed',String(k===name));
 if(name==='favorites')renderFavorites();else renderNotes();
}
tabs.notes.onclick=()=>choosePanel('notes');tabs.favorites.onclick=()=>choosePanel('favorites');
function setNoteChapter(id){
 if(![...chapterSelect.options].some(o=>Number(o.value)===id))id=0;
 chapterSelect.value=String(id);noteText.value=notes[id]||'';
 noteStatus.textContent='As alterações são salvas automaticamente.';
 $('deleteNote').hidden=!noteText.value.trim();
}
function action(text,fn,subtle=false){
 const el=document.createElement('button');el.type='button';el.className=subtle?'reading-text-button':'reading-secondary';el.textContent=text;el.onclick=fn;return el;
}
function entry(title,text){
 const article=document.createElement('article');article.className='reading-entry';
 const heading=document.createElement('h3');heading.textContent=title;
 const p=document.createElement('p');p.textContent=text;
 article.append(heading,p);return article;
}
function openChapter(id){
 notebook.close();const select=$('chapter');
 select.value=String(id);select.dispatchEvent(new Event('change'));
}
function renderNotes(){
 savedNotes.replaceChildren();
 const items=Object.entries(notes).filter(([_,text])=>text.trim());
 if(!items.length)return;
 const heading=document.createElement('h3');heading.className='reading-list-heading';heading.textContent='Minhas anotações';savedNotes.append(heading);
 for(const [id,text] of items.sort((a,b)=>Number(a[0])-Number(b[0]))){
  const article=entry(label(Number(id)),text.length>155?text.slice(0,155)+'…':text);
  article.append(action('Continuar escrevendo',()=>{setNoteChapter(Number(id));noteText.focus();},true));
  savedNotes.append(article);
 }
}
chapterSelect.onchange=()=>setNoteChapter(Number(chapterSelect.value));
noteText.addEventListener('input',()=>{
 const id=chapterSelect.value,text=noteText.value;
 if(text.trim())notes[id]=text;else delete notes[id];
 $('deleteNote').hidden=!text.trim();persist(id);renderNotes();
});
$('deleteNote').onclick=()=>{
 if(!confirm('Apagar esta anotação?'))return;
 delete notes[chapterSelect.value];noteText.value='';$('deleteNote').hidden=true;persist(chapterSelect.value);renderNotes();noteText.focus();
};
function renderFavorites(){
 favoriteList.replaceChildren();
 const items=window.CriaturaHighlights?.list()||[];
 if(!items.length){const p=document.createElement('p');p.className='reader-private';p.textContent='Ainda não há trechos favoritos. Selecione uma frase e use o marca-texto para guardá-la aqui.';favoriteList.append(p);return;}
 for(const item of items){
  const article=entry(label(item.chapter),'“'+item.text+'”');article.classList.add('favorite-entry');
  const options=document.createElement('div');options.className='favorite-actions';
  options.append(action('Criar cartão',()=>{quoteReturn='favorites';notebook.close();openQuote(item);}),action('Abrir capítulo',()=>openChapter(item.chapter),true),action('Remover marca',()=>{window.CriaturaHighlights.remove(item);renderFavorites();},true));
  article.append(options);favoriteList.append(article);
 }
}
window.addEventListener('criatura:highlights-changed',()=>{if(notebook.open&&activePanel==='favorites')renderFavorites()});
$('readingNotebook').onclick=()=>{
 notebookOpener=$('readingNotebook');setNoteChapter(current);choosePanel('notes');notebook.showModal();
};
$('notebookClose').onclick=()=>notebook.close();
notebook.addEventListener('close',()=>{if(!quoteDialog.open&&!document.body.classList.contains('concentration-mode'))notebookOpener?.focus({preventScroll:true})});
function closeOutside(dialog){dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()})}
closeOutside(notebook);closeOutside(quoteDialog);
const estimate=$('readingTime');
function updateTime(position){
 current=position.chapter;
 const record=chapterMap.get(current);
 if(position.lastPage||position.percent===100||!record?.count||current===16||current===13){estimate.hidden=true;return;}
 const page=Math.max(0,Number(position.page)||0),count=Math.max(1,Number(position.count)||1);
 const fraction=Math.min(1,page/count);
 const remaining=minutes(record.count*(1-fraction));
 estimate.textContent='≈ '+remaining+' min para terminar '+(current>=1&&current<=12?'este capítulo':'esta seção');
 estimate.title='Estimativa de leitura a 200 palavras por minuto; varia conforme o seu ritmo.';
 estimate.hidden=false;
}
window.addEventListener('criatura:reading-position',e=>updateTime(e.detail));
for(const button of $('tocList').querySelectorAll('button[data-chapter]')){
 const i=Number(button.dataset.chapter),rec=chapterMap.get(i);if(!rec?.count||i===16)continue;
 const span=document.createElement('span');span.className='toc-time';span.textContent=minutes(rec.count)+' min';span.title='Tempo estimado';button.append(span);
}
function setFocus(on){
 document.body.classList.toggle('concentration-mode',on);$('focusExit').hidden=!on;
 $('focusEnter').setAttribute('aria-pressed',String(on));
 if(on)$('focusExit').focus({preventScroll:true});else $('readingNotebook').focus({preventScroll:true});
}
$('focusEnter').onclick=()=>{notebook.close();setFocus(true)};
$('focusExit').onclick=()=>setFocus(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('concentration-mode')){e.preventDefault();setFocus(false)}});
function clean(text){return String(text||'').replace(/\s+/g,' ').trim()}
function wrap(text,maxWidth){
 const result=[];let line='';
 for(const word of text.split(' ')){
  if(ctx.measureText(word).width>maxWidth){
   if(line){result.push(line);line='';}
   let fragment='';for(const ch of word){if(fragment&&ctx.measureText(fragment+ch).width>maxWidth){result.push(fragment);fragment=ch;}else fragment+=ch;}line=fragment;
  }else if(line&&ctx.measureText(line+' '+word).width>maxWidth){result.push(line);line=word;}else line+=(line?' ':'')+word;
 }
 if(line)result.push(line);return result;
}
function drawCard(data){
 const w=canvas.width,h=canvas.height;
 const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#1b1a18');grad.addColorStop(1,'#302b25');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#9c8966';ctx.lineWidth=2;ctx.strokeRect(46,46,w-92,h-92);
 ctx.strokeStyle='#5e5240';ctx.lineWidth=1;ctx.strokeRect(57,57,w-114,h-114);
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#eee7d7';ctx.font='86px Bodoni, Georgia, serif';ctx.fillText('Criatura',w/2,170);
 ctx.strokeStyle='#a48a60';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(w/2-70,250);ctx.lineTo(w/2+70,250);ctx.stroke();
 ctx.fillStyle='#c6b491';ctx.font='28px Georgia, serif';
 if(data.chapter!==null&&chapterMap.has(data.chapter)){
  const lines=wrap(label(data.chapter),820);lines.slice(0,2).forEach((line,i)=>ctx.fillText(line,w/2,296+i*34));
 }
 let size=57,lines;const q='“'+data.text+'”';
 do{ctx.font='italic '+size+'px Georgia, serif';lines=wrap(q,830);if(lines.length*size*1.42<=680)break;size-=3;}while(size>=34);
 ctx.fillStyle='#f0e9dc';ctx.font='italic '+size+'px Georgia, serif';const lh=size*1.42,center=690;
 lines.forEach((line,i)=>ctx.fillText(line,w/2,center+(i-(lines.length-1)/2)*lh));
 ctx.strokeStyle='#a48a60';ctx.beginPath();ctx.moveTo(w/2-48,1110);ctx.lineTo(w/2+48,1110);ctx.stroke();
 ctx.fillStyle='#eee7d7';ctx.font='38px Bodoni, Georgia, serif';ctx.fillText('Camille Martins de Almeida',w/2,1168);
 ctx.font='23px Arial, sans-serif';ctx.fillStyle='#b8aa8e';ctx.fillText('bycamillemartins.github.io/criatura',w/2,1231);
 canvas.setAttribute('aria-label','Cartão de Criatura: '+data.text+', Camille Martins de Almeida');
}
function openQuote(detail){
 const full=clean(detail.text);if(!full)return;
 const cut=full.length>430;let text=cut?full.slice(0,427).replace(/\s+\S*$/,'').trim()+'…':full;
 if(!text.trim())text=full.slice(0,427)+'…';
 if(!detail.anchor&&detail.id&&Number.isInteger(detail.a)&&Number.isInteger(detail.b))detail={...detail,anchor:detail};
 activeQuote={text,chapter:Number.isInteger(detail.chapter)?detail.chapter:null,url:detail.anchor?'https://bycamillemartins.github.io/criatura/ler.html?modo=celular&trecho='+encodeURIComponent(detail.anchor.id+':'+detail.anchor.a+':'+detail.anchor.b)+'#cap-'+detail.anchor.chapter:'https://bycamillemartins.github.io/criatura/'};
 activeFile=null;quoteStatus.textContent='';$('quoteTextFallback').hidden=true;share.hidden=true;
 $('quoteNotice').textContent=cut?'Trecho abreviado para caber no cartão. Salve a imagem para compartilhar.':'Salve a imagem para compartilhar onde quiser.';
 drawCard(activeQuote);quoteDialog.showModal();const generation=++activeDrawing;
 const prepare=()=>{if(generation!==activeDrawing)return;drawCard(activeQuote);canvas.toBlob(blob=>{
  if(!blob||generation!==activeDrawing)return;activeFile=new File([blob],'Criatura-citacao.png',{type:'image/png'});
  try{share.hidden=!(navigator.share&&navigator.canShare?.({files:[activeFile]}))}catch{share.hidden=true}
 },'image/png')};
 if(document.fonts?.ready)document.fonts.ready.then(prepare,prepare);else prepare();
}
window.addEventListener('criatura:quote-request',e=>{quoteReturn=null;openQuote(e.detail)});
$('quoteClose').onclick=()=>quoteDialog.close();
quoteDialog.addEventListener('close',()=>{activeDrawing++;if(quoteReturn==='favorites'){quoteReturn=null;choosePanel('favorites');notebook.showModal()}});
download.onclick=()=>{
 const a=document.createElement('a');a.download='Criatura-citacao.png';a.href=canvas.toDataURL('image/png');document.body.append(a);a.click();a.remove();quoteStatus.textContent='Imagem pronta para salvar.';
};
share.onclick=async()=>{if(!activeFile)return;try{await navigator.share({files:[activeFile],title:'Criatura',text:activeQuote.text+'\n'+activeQuote.url});window.dispatchEvent(new CustomEvent('criatura:quote-shared',{detail:{chapter:activeQuote.chapter}}));}catch(e){if(e.name!=='AbortError')quoteStatus.textContent='Você também pode baixar a imagem e compartilhá-la.'}};
copy.onclick=async()=>{
 if(!activeQuote)return;
 const text='“'+activeQuote.text+'”\n— Camille Martins de Almeida, Criatura\n'+activeQuote.url;
 try{await navigator.clipboard.writeText(text);quoteStatus.textContent='Citação copiada.';window.dispatchEvent(new CustomEvent('criatura:quote-shared',{detail:{chapter:activeQuote.chapter}}));}
 catch{const t=$('quoteTextFallback');t.value=text;t.hidden=false;t.focus();t.select();quoteStatus.textContent='Selecione e copie o texto abaixo.';}
};
})();
