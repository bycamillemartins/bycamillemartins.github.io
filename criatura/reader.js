// Continuous reading is the default on every screen.
if (new URLSearchParams(location.search).get('modo')!=='livro'||matchMedia('(max-width:750px)').matches) {
(() => {
'use strict';
const body=document.body,header=document.querySelector('.reader-bar'),main=document.querySelector('.reading-page'),select=document.getElementById('chapter'),progress=document.querySelector('.progress'),bar=progress.firstElementChild;
const sections=[...main.querySelectorAll('.reading-chapter')],byId=new Map(sections.map(s=>[Number(s.id.slice(4)),s]));
const get=k=>{try{return (window.ReaderData||localStorage).getItem(k)}catch{return null}},put=(k,v)=>{try{(window.ReaderData||localStorage).setItem(k,v);return true}catch{return false}};
const gate=16,isAppendix=i=>i>=17&&byId.has(i);
const spoilerKey=new URLSearchParams(location.search).get('preview')==='1'?'criatura-preview-appendix-consent':'criatura-appendix-consent';let spoilers=false;try{spoilers=sessionStorage.getItem(spoilerKey)==='yes'}catch{}
const query=new URLSearchParams(location.search),restart=query.has('start'),position=window.CriaturaPosition;const shared=query.get('trecho')?.match(/^(\d+-\d+):(\d+):(\d+)$/);const sharedMark=shared?position?.anchor(shared[1],Number(shared[2]),Number(shared[3])):null;
if(restart){spoilers=false;try{sessionStorage.removeItem(spoilerKey)}catch{}}
function allow(i){return byId.has(i)&&(!isAppendix(i)||spoilers)}
function safe(i){return allow(i)?i:isAppendix(i)?gate:0}
function updateSections(){for(const [i,s] of byId)s.hidden=!allow(i)}
body.classList.add('mobile-reading');updateSections();
history.scrollRestoration='manual';
let font=Math.max(13,Math.min(24,Number(get('criatura-mobile-font')||get('criatura-font'))||16)),theme=get('criatura-mobile-theme')||get('criatura-theme')||'sepia';
if(!['sepia','light','dark'].includes(theme))theme='sepia';
const themeButton=document.getElementById('theme');
function apply(){
 body.dataset.paper=theme;body.classList.toggle('dark',theme==='dark');body.style.setProperty('--mobile-font',font+'px');
 put('criatura-mobile-font',font);put('criatura-mobile-theme',theme);put('criatura-theme',theme==='dark'?'dark':'light');
 const label=theme==='dark'?'Ativar modo claro':theme==='light'?'Ativar tema sépia':'Ativar modo escuro';
 themeButton.textContent=theme==='dark'?'☀':theme==='light'?'◐':'☾';themeButton.title=label;themeButton.setAttribute('aria-label',label);themeButton.setAttribute('aria-pressed',String(theme==='dark'));
}
apply();
const bookmarkButton=document.getElementById('bookmark'),resume=document.getElementById('resumeBookmark'),toc=document.getElementById('tocDialog'),tocList=document.getElementById('tocList'),toast=document.getElementById('readerToast');
document.getElementById('soundToggle').hidden=true;
bookmarkButton.classList.add('page-ribbon');bookmarkButton.setAttribute('type','button');main.prepend(bookmarkButton);
resume.classList.add('scroll-resume-bookmark');toc.insertBefore(resume,tocList);
let bookmark=null,toastTimer=0;
try{bookmark=JSON.parse(get('criatura-bookmark')||'null');if(bookmark&&(!byId.has(bookmark.chapter)||!Number.isFinite(bookmark.fraction)))bookmark=null}catch{}
function notice(text){toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,3000)}
function headerHeight(){return header.getBoundingClientRect().height}
function headerSize(){body.style.setProperty('--scroll-header-height',headerHeight()+'px')}
headerSize();if(typeof ResizeObserver==='function')new ResizeObserver(headerSize).observe(header);else window.addEventListener('resize',headerSize);
function line(){return (quiet?0:headerHeight())+16}
let quiet=false,prev=scrollY,travel=0,holdUntil=0;
 const show=document.createElement('button');show.type='button';show.className='criatura-show-tools';show.textContent='Mostrar menu';show.hidden=true;body.append(show);
 function reveal(hold=0){body.classList.remove('reader-auto-hide');header.inert=false;quiet=false;show.hidden=true;travel=0;holdUntil=performance.now()+hold}
 const busy=()=>body.classList.contains('concentration-mode')||!!document.querySelector('dialog[open]')||document.getElementById('highlightToggle').getAttribute('aria-pressed')==='true'||!getSelection()?.isCollapsed||!!header.querySelector(':focus-visible');
 addEventListener('scroll',()=>{const y=scrollY,delta=y-prev;prev=y;if(performance.now()<holdUntil){travel=0;return}if(delta< -4||y<120||busy()){reveal();return}if(delta>0)travel+=delta;if(travel>85&&!quiet){quiet=true;body.classList.add('reader-auto-hide');header.inert=true;show.hidden=false}},{passive:true});
 show.onclick=()=>{reveal(900);document.getElementById('tocOpen').focus({preventScroll:true})};
 document.addEventListener('selectionchange',()=>{if(!getSelection()?.isCollapsed)reveal(500)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&quiet){reveal(700);document.getElementById('tocOpen').focus({preventScroll:true})}});
 function maxScroll(){return Math.max(0,document.documentElement.scrollHeight-innerHeight)}
function readPosition(){
 const visible=sections.filter(s=>!s.hidden);let sec=visible[0],edge=line();
 for(const s of visible){if(s.getBoundingClientRect().top<=edge+2)sec=s;else break}
 if(scrollY>=maxScroll()-3&&visible.length&&scrollY>0)sec=visible[visible.length-1];
 const chapter=Number(sec.id.slice(4)),r=sec.getBoundingClientRect(),fraction=Math.max(0,Math.min(1,(edge-r.top)/Math.max(1,r.height)));
 return {chapter,fraction};
}
let positionPending=false,positionAtGesture=null;let current=0,fraction=0,initializing=true,scrollTimer=0,exactHold=null,manualY=null,manualAnchor=null,layingOut=false,layoutSeq=0,autoY=null,autoPct=null;
const compactTools=header.querySelector('details.compact-reader-tools');
function currentAnchor(chapter=current){return position?.capture(byId.get(chapter),chapter,{left:0,right:innerWidth,top:line(),bottom:innerHeight})}
function storedPct(){const raw=get('criatura-reading-percent-v1'),n=Number(raw);return raw!==null&&Number.isFinite(n)?Math.max(0,Math.min(100,n)):null}
function clearAuto(){autoY=null;autoPct=null}
function guardPosition(percent){autoY=percent===null?null:scrollY;autoPct=percent}
function settleLayout(token,percent){requestAnimationFrame(()=>{if(token!==layoutSeq)return;layingOut=false;guardPosition(percent);report()})}
function jumpAnchor(mark){if(!mark||!allow(mark.chapter))return false;reveal(1000);const sec=byId.get(mark.chapter),r=position?.rect(sec,mark);if(!r)return false;if(!layingOut)clearAuto();exactHold=mark;window.scrollTo({top:Math.max(0,Math.min(maxScroll(),scrollY+r.top-line()+2)),behavior:'instant'});requestAnimationFrame(report);return true}
function marked(){return !!bookmark&&bookmark.chapter===current&&Math.abs(bookmark.fraction-fraction)<.055}
function bookmarkState(){const yes=marked();bookmarkButton.setAttribute('aria-pressed',String(yes));const label=yes?'Remover marcador':'Marcar esta página';bookmarkButton.setAttribute('aria-label',label);bookmarkButton.title=label;resume.hidden=!bookmark}
function report(){
 if(initializing||layingOut)return;
 const pos=readPosition();current=pos.chapter;fraction=pos.fraction;select.value=String(current);
 const automatic=autoY!==null;
 // Preserve the established chapter and analytics identifiers for both readers.
 const pct=Math.min(99,Math.floor((current>=16?14:current+fraction)/16*100));
 const reachedEnd=current===15&&scrollY>0&&scrollY>=maxScroll()-3;
 const shown=automatic&&autoPct!==null?autoPct:reachedEnd?100:pct;
 bar.style.width=shown+'%';progress.setAttribute('aria-valuenow',shown);
 // Restoring the page or changing its layout must not replace the exact saved passage.
 if(!automatic&&(document.visibilityState!=='hidden'||positionPending)&&(!positionPending||positionAtGesture===get('criatura-exact-position-v1'))){
  positionPending=false;const url=new URL(location.href);url.hash='cap-'+current;if(url.searchParams.has('start'))url.searchParams.delete('start');
  history.replaceState(null,'',url.pathname+url.search+url.hash);
  if(!sharedMark){put('criatura-mobile-chapter',current);put('criatura-mobile-fraction',fraction);put('criatura-chapter',current);put('criatura-page',Math.round(fraction*1000));put('criatura-page-count',1001);if(current<16)put('criatura-reading-percent-v1',reachedEnd?100:pct);}
  if(manualY!==null&&Math.abs(scrollY-manualY)>6){manualY=null;manualAnchor=null}
  const savedExact=manualAnchor||exactHold||currentAnchor();if(savedExact&&!sharedMark)position?.set(savedExact);
 }
 positionPending=false;exactHold=null;bookmarkState();position?.decorate(main,sharedMark||bookmark?.anchor);
 window.dispatchEvent(new CustomEvent('criatura:reading-position',{detail:{chapter:current,page:Math.floor(fraction*10),count:11,percent:shown,lastPage:reachedEnd&&shown===100}}));
}
function jump(i,toFraction=0){reveal(1000);if(!layingOut)clearAuto();
 i=safe(i);const sec=byId.get(i);
 const r=sec.getBoundingClientRect(),amount=Math.max(0,Math.min(1,Number(toFraction)||0));
 const y=Math.max(0,Math.min(maxScroll(),scrollY+r.top+Math.min(amount,.98)*r.height-line()+1));
 window.scrollTo({top:y,behavior:'instant'});requestAnimationFrame(report);
}
function guardCurrent(){
 if(initializing||layingOut)return;
 clearTimeout(scrollTimer);
 if(storedPct()===null&&autoY===null)report();
 guardPosition(storedPct());
}
function preserveLayout(change){
 if(initializing){change();return}
 if(autoY===null&&!layingOut)report();
 const percent=storedPct(),savedChapter=Number(get('criatura-chapter')??get('criatura-mobile-chapter')),savedFraction=Number(get('criatura-mobile-fraction'))||0;
 const useSaved=(autoY!==null||layingOut)&&percent!==null&&allow(savedChapter);
 const pos=useSaved?{chapter:savedChapter,fraction:savedFraction}:readPosition(),savedAnchor=position?.get();
 const anchor=useSaved?(savedAnchor?.chapter===pos.chapter?savedAnchor:null):manualAnchor||currentAnchor(pos.chapter);
 const atEnd=pos.chapter===15&&(useSaved?percent===100:scrollY>=maxScroll()-3);
 const token=++layoutSeq;layingOut=true;clearTimeout(scrollTimer);change();
 requestAnimationFrame(()=>{if(token!==layoutSeq)return;if(atEnd){reveal(1000);window.scrollTo({top:maxScroll(),behavior:'instant'})}else if(!jumpAnchor(anchor))jump(pos.chapter,pos.fraction);settleLayout(token,percent)});
}
window.CriaturaComfort={layout:preserveLayout};
// Opening the fixed menu can move the viewport without the reader having moved.
header.addEventListener('pointerdown',guardCurrent,true);
header.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')guardCurrent()},true);
compactTools?.addEventListener('toggle',()=>{if(!initializing&&!layingOut&&autoY!==null)preserveLayout(()=>{})});
const readingGesture=e=>{if(!e.target?.closest?.('.reader-bar,dialog,[contenteditable="true"]'))clearAuto()};
addEventListener('wheel',readingGesture,{passive:true,capture:true});
addEventListener('touchmove',readingGesture,{passive:true,capture:true});
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&!e.target?.closest?.('button,input,textarea,select,a,summary,.reader-bar,dialog,[contenteditable="true"]'))clearAuto()},true);
const scrollbarGesture=e=>{if(e.clientX>=document.documentElement.clientWidth-3&&(e.target===document.documentElement||e.target===document.body))clearAuto()};
addEventListener('pointerdown',scrollbarGesture,true);
addEventListener('mousedown',scrollbarGesture,true);
function changeFont(delta){preserveLayout(()=>{font=Math.max(13,Math.min(24,font+delta));apply()})}
document.getElementById('dec').onclick=()=>changeFont(-1);
document.getElementById('inc').onclick=()=>changeFont(1);
themeButton.onclick=()=>preserveLayout(()=>{theme=({sepia:'dark',dark:'light',light:'sepia'})[theme];apply()});
bookmarkButton.onclick=()=>{
 if(marked()){bookmark=null;manualAnchor=null;manualY=null;put('criatura-bookmark','null');notice('Marcador removido.')}
 else{const pos=readPosition(),anchor=currentAnchor();bookmark={chapter:pos.chapter,fraction:pos.fraction,anchor};if(anchor)position?.set(anchor);notice(put('criatura-bookmark',JSON.stringify(bookmark))?'Seu ponto de leitura está guardado.':'Marcador guardado apenas nesta sessão.')}
 position?.decorate(main,bookmark?.anchor);bookmarkState()
};
resume.onclick=()=>{if(!bookmark)return;if(toc.open)toc.close();const id=safe(bookmark.chapter);if(id!==bookmark.chapter||!jumpAnchor(bookmark.anchor))jump(id,id===bookmark.chapter?bookmark.fraction:0);notice(id===bookmark.chapter?'Você voltou ao marcador.':'Confirme a leitura do conteúdo com spoilers.')};
window.addEventListener('criatura:mark-stop',e=>{const mark=e.detail;if(!mark||!allow(mark.chapter))return;const pos=readPosition();bookmark={chapter:mark.chapter,fraction:pos.chapter===mark.chapter?pos.fraction:0,anchor:mark};position?.set(mark);exactHold=mark;manualY=scrollY;manualAnchor=mark;const saved=put('criatura-bookmark',JSON.stringify(bookmark));position?.decorate(main,mark);bookmarkState();notice(saved?'Trecho marcado. Você poderá voltar aqui.':'Marcador mantido apenas nesta sessão.')});
main.addEventListener('click',e=>{
 const b=e.target.closest('button[data-spoiler]');if(!b)return;
 spoilers=b.dataset.spoiler==='read';try{sessionStorage.setItem(spoilerKey,spoilers?'yes':'no')}catch{}
 updateSections();jump(spoilers?17:14);
});
select.onchange=()=>jump(Number(select.value));
addEventListener('scroll',()=>{if(document.visibilityState!=='hidden'&&!positionPending){positionPending=true;positionAtGesture=get('criatura-exact-position-v1')}clearTimeout(scrollTimer);scrollTimer=setTimeout(report,130)},{passive:true});
addEventListener('hashchange',()=>{const m=location.hash.match(/^#cap-(\d+)$/);if(m)jump(Number(m[1]))});
addEventListener('pagehide',()=>{if(!initializing&&positionPending)report()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&positionPending)report()});
for(const section of sections.slice(0,13)){
 const ids=[...section.querySelectorAll('[data-footnote]')].map(n=>n.dataset.footnote);if(!ids.length||!window.CriaturaFootnotes)continue;
 const aside=document.createElement('aside');aside.className='chapter-footnotes';aside.setAttribute('aria-label','Notas de rodapé do capítulo');window.CriaturaFootnotes.fill(aside,ids);section.append(aside);
}
const init=()=>{
 const m=location.hash.match(/^#cap-(\d+)$/);
 const saved=Number(get('criatura-chapter')??get('criatura-mobile-chapter'))||0;
 const requested=restart?0:m?Number(m[1]):saved,id=safe(requested);
 const count=Number(get('criatura-page-count'))||1;
 const savedFraction=count>1?(Number(get('criatura-page'))||0)/(count-1):Number(get('criatura-mobile-fraction'))||0;
 const restoring=!restart&&!sharedMark&&id===saved&&id===requested&&get('criatura-chapter')!==null;
 const token=++layoutSeq;layingOut=true;initializing=false;bookmarkState();
 if(sharedMark&&allow(sharedMark.chapter)&&jumpAnchor(sharedMark)){notice('Trecho compartilhado · seu progresso anterior foi preservado.');settleLayout(token,null);return}
 const anchor=position?.get();if(restart||id!==requested||id!==saved||anchor?.chapter!==id||!jumpAnchor(anchor))jump(id,!restart&&id===saved&&id===requested?savedFraction:0);
 settleLayout(token,restoring?storedPct():null);
};
const initialHash=location.hash.match(/^#cap-(\d+)$/),initialSaved=Number(get('criatura-chapter')??get('criatura-mobile-chapter'))||0,initialPct=storedPct();
if(!restart&&!sharedMark&&initialPct!==null&&(!initialHash||Number(initialHash[1])===initialSaved)){bar.style.width=initialPct+'%';progress.setAttribute('aria-valuenow',initialPct)}
if(document.fonts?.ready)document.fonts.ready.then(init,init);else init();
})();
} else {
const chapters=[...document.querySelectorAll('.reading-chapter')], select=document.querySelector('#chapter'), prev=document.querySelector('#prev'), next=document.querySelector('#next'), counter=document.querySelector('#counter'), end=document.querySelector('#end'), progress=document.querySelector('.progress'), bar=progress.firstElementChild;
const safeGet=k=>{try{return (window.ReaderData||localStorage).getItem(k)}catch{return null}}, safeSet=(k,v)=>{try{(window.ReaderData||localStorage).setItem(k,v);return true}catch{return false}};
const main=document.querySelector('.reading-page');
const byId=new Map(chapters.map(c=>[Number(c.id.slice(4)),c]));
const order=chapters.map(c=>Number(c.id.slice(4)));
const gate=16,isAppendix=i=>i>=17&&byId.has(i);
let spoilerAccepted=false;
try{spoilerAccepted=sessionStorage.getItem('criatura-appendix-consent')==='yes'}catch{}
function allowed(i){return byId.has(i)&&(!isAppendix(i)||spoilerAccepted)}
function safeChapter(i){return allowed(i)?i:isAppendix(i)?gate:0}
function navigationOrder(){return order.filter(allowed)}
const wide=matchMedia('(min-width:1050px) and (min-height:650px)');
let spread=wide.matches?2:1,columnWidth=0,columnGap=32;
document.body.classList.toggle('two-page',spread===2);
function pageStart(n){return Math.floor(Math.max(0,Math.min(count-1,n))/spread)*spread}
function lastVisible(){return Math.min(count-1,page+spread-1)}
function lastStart(){return pageStart(count-1)}
function alignSpread(){spread=wide.matches?2:1;document.body.classList.toggle('two-page',spread===2)}

const exact=window.CriaturaPosition;
const stage=document.createElement('div'); stage.className='book-reader-stage';
const sheet=document.createElement('div'); sheet.className='book-reader-sheet';
const viewport=document.createElement('div'); viewport.className='book-reader-viewport';
const track=document.createElement('div'); track.className='book-reader-track reading-chapter';
const footnoteArea=document.createElement('aside');footnoteArea.className='page-footnotes';footnoteArea.hidden=true;footnoteArea.setAttribute('aria-label','Notas de rodapé desta página');
viewport.append(track); sheet.append(viewport,footnoteArea); stage.append(sheet); main.insertBefore(stage,chapters[0]);
chapters.forEach(c=>c.hidden=true);
stage.setAttribute('aria-label','Página do livro');
prev.setAttribute('aria-label','Página anterior');next.setAttribute('aria-label','Próxima página');
let current=0,page=0,count=1,turning=false,font=Number(safeGet('criatura-font')||safeGet('criatura-mobile-font'))||(innerWidth<=750?16:19),ready=false;
document.body.classList.add('js');
if((safeGet('criatura-theme')||safeGet('criatura-mobile-theme'))==='dark')document.body.classList.add('dark');
font=Math.max(13,Math.min(27,font));document.body.style.setProperty('--reader-size',font+'px');
const bookmarkButton=document.getElementById('bookmark'), resumeBookmark=document.getElementById('resumeBookmark'), soundToggle=document.getElementById('soundToggle'), toast=document.getElementById('readerToast');
stage.append(bookmarkButton);bookmarkButton.classList.add('page-ribbon');bookmarkButton.setAttribute('type','button');
let heldAnchor=null;
function captureExact(){return exact?.capture(track,current,viewport.getBoundingClientRect())}
function pageForAnchor(anchor){const rect=exact?.rect(track,anchor);if(!rect)return null;const start=track.getBoundingClientRect().left;return pageStart(Math.floor(Math.max(0,rect.left-start)/Math.max(1,step())))}
let bookmark=null,soundOn=safeGet('criatura-sound')==='on',audioContext=null,toastTime=0;
try{bookmark=JSON.parse(safeGet('criatura-bookmark')||'null')}catch{}
function notice(message){if(!toast)return;toast.textContent=message;toast.hidden=false;clearTimeout(toastTime);toastTime=setTimeout(()=>toast.hidden=true,3000);}
function bookmarkState(){
 const marked=!!bookmark&&bookmark.chapter===current&&pageStart(Math.round((bookmark.fraction||0)*Math.max(0,count-1)))===page;
 bookmarkButton?.setAttribute('aria-pressed',String(marked));bookmarkButton?.setAttribute('aria-label',marked?'Remover marcador':'Marcar esta página');bookmarkButton.title=marked?'Remover marcador':'Marcar esta página';
 if(resumeBookmark)resumeBookmark.hidden=!bookmark||marked;
}
bookmarkButton?.addEventListener('click',()=>{
 if(bookmarkButton.getAttribute('aria-pressed')==='true'){bookmark=null;safeSet('criatura-bookmark','null');notice('Marcador removido.');}
 else{const anchor=captureExact();bookmark={chapter:current,fraction:count>1?page/(count-1):0,anchor};if(anchor)exact?.set(anchor);const persisted=safeSet('criatura-bookmark',JSON.stringify(bookmark));notice(persisted?'Seu ponto de leitura está guardado.':'Marcador guardado apenas nesta sessão.');}
 exact?.decorate(track,bookmark?.anchor);bookmarkState();
});
resumeBookmark?.addEventListener('click',()=>{if(!bookmark)return;removeFlip();loadChapter(bookmark.chapter);page=current===bookmark.chapter?(pageForAnchor(bookmark.anchor)??pageStart(Math.round(bookmark.fraction*Math.max(0,count-1)))):0;heldAnchor=current===bookmark.chapter?bookmark.anchor:null;paint();notice(current===bookmark.chapter?'Você voltou ao marcador.':'Confirme a leitura do conteúdo com spoilers.');});
window.addEventListener('criatura:mark-stop',e=>{const mark=e.detail;if(!mark||mark.chapter!==current)return;bookmark={chapter:current,fraction:count>1?page/(count-1):0,anchor:mark};exact?.set(mark);heldAnchor=null;const saved=safeSet('criatura-bookmark',JSON.stringify(bookmark));exact?.decorate(track,mark);bookmarkState();notice(saved?'Trecho marcado. Você poderá voltar aqui.':'Marcador mantido apenas nesta sessão.')});
function applySound(){soundToggle?.setAttribute('aria-pressed',String(soundOn));soundToggle?.setAttribute('aria-label',soundOn?'Desativar som de papel':'Ativar som de papel');}
function rustle(){
 if(!soundOn)return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audioContext ||= new AC();audioContext.resume().catch(()=>{});
  const duration=.36,buffer=audioContext.createBuffer(1,Math.ceil(audioContext.sampleRate*duration),audioContext.sampleRate),data=buffer.getChannelData(0);
  let previous=0;for(let i=0;i<data.length;i++){const t=i/data.length,white=Math.random()*2-1;previous=.52*previous+.48*white;const envelope=Math.sin(Math.PI*t)**1.7*(.65+.35*Math.sin(t*35)**2);data[i]=previous*envelope;}
  const src=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  src.buffer=buffer;filter.type='bandpass';filter.frequency.setValueAtTime(1600,audioContext.currentTime);filter.Q.value=.65;gain.gain.value=.095;
  src.connect(filter);filter.connect(gain);gain.connect(audioContext.destination);src.start();
 }catch{}
}
soundToggle?.addEventListener('click',()=>{soundOn=!soundOn;safeSet('criatura-sound',soundOn?'on':'off');applySound();if(soundOn)rustle();notice(soundOn?'Som de papel ativado.':'Som de papel desativado.');});
applySound();
const step=()=>columnWidth+columnGap;
function position(){
 track.style.transform='translateX('+(-page*step())+'px)';
 const bounds=viewport.getBoundingClientRect();
 for(const link of track.querySelectorAll('a,button,[data-footnote]')){
   const rect=link.getBoundingClientRect();
   link.tabIndex=rect.right>bounds.left+1&&rect.left<bounds.right-1&&rect.bottom>bounds.top&&rect.top<bounds.bottom?0:-1;
 }
 const ids=[...track.querySelectorAll('[data-footnote]')].filter(word=>{const r=word.getBoundingClientRect();return r.right>bounds.left+1&&r.left<bounds.right-1&&r.bottom>bounds.top&&r.top<bounds.bottom;}).map(word=>word.dataset.footnote);
 if(window.CriaturaFootnotes){window.CriaturaFootnotes.fill(footnoteArea,ids);footnoteArea.scrollTop=0;footnoteArea.tabIndex=!footnoteArea.hidden&&footnoteArea.scrollHeight>footnoteArea.clientHeight?0:-1;}
}
function measure(){
 const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
 columnGap=spread===2?80:32; columnWidth=(w-(spread-1)*columnGap)/spread;
 track.style.width=w+'px';track.style.height=h+'px';track.style.columnGap=columnGap+'px';track.style.columnWidth=columnWidth+'px';track.style.transform='none';
 // The last actual column is measured from element fragments rather than viewport width, which includes a blank facing page.
 const start=track.getBoundingClientRect().left;
 const rects=[...track.children].flatMap(el=>[...el.getClientRects()]);
 const right=Math.max(start,...rects.map(r=>r.right));
 count=Math.max(1,Math.ceil((right-start-columnWidth-2)/step())+1);
}
function paint(push=true){
 page=pageStart(page);position();select.value=String(current);
 prev.disabled=current===0&&page===0;next.disabled=current===15&&lastVisible()===count-1;
 end.hidden=true;
 next.textContent=next.disabled?'Fim':current===gate&&lastVisible()===count-1?'Pular':'Próxima';
 counter.textContent=(lastVisible()>page?'Páginas '+(page+1)+'–'+(lastVisible()+1):'Página '+(page+1))+' de '+count;
 const pct=current===15&&lastVisible()===count-1?100:Math.min(99,Math.floor(((current>=16?14:current)+(current>=16?0:(lastVisible()+1)/count))/16*100));
 bar.style.width=pct+'%';progress.setAttribute('aria-valuenow',pct);
 if(push)history.replaceState(null,'','#cap-'+current);
 safeSet('criatura-chapter',String(current));safeSet('criatura-page',String(page));safeSet('criatura-page-count',String(count));if(current<16)safeSet('criatura-reading-percent-v1',String(pct));bookmarkState();const anchor=heldAnchor?.chapter===current?heldAnchor:captureExact();if(anchor)exact?.set(anchor);heldAnchor=null;exact?.decorate(track,bookmark?.anchor);
 window.dispatchEvent(new CustomEvent('criatura:reading-position',{detail:{chapter:current,page,count,percent:pct,lastPage:current===15&&lastVisible()===count-1}}));
}
function loadChapter(i){
 current=safeChapter(i);track.replaceChildren(...[...byId.get(current).children].map(n=>n.cloneNode(true)));
 stage.classList.toggle('appendix-stage',current>=16);
 sheet.classList.toggle('has-footnotes',!!track.querySelector('[data-footnote]'));
 if(current===15){const finish=end.cloneNode(true);finish.removeAttribute('id');finish.hidden=false;finish.className='book-finish';track.append(finish);}
 measure();
}
function show(i,p=0,push=true){loadChapter(i);page=p==='last'?lastStart():p;paint(push);}
let flipFrame=0;
function removeFlip(){
 cancelAnimationFrame(flipFrame);
 stage.querySelectorAll('.book-flip,.curl-layer').forEach(n=>n.remove());
 turning=false;
}
function curlLeaf(source,backward){
 const fullWidth=sheet.offsetWidth,h=sheet.offsetHeight,w=spread===2?Math.round(fullWidth/2):fullWidth,offset=spread===2?fullWidth-w:0;
 if(!w||!h)return;
 const layer=document.createElement('div');layer.className='curl-layer';layer.setAttribute('aria-hidden','true');layer.inert=true;if(offset){layer.style.left=offset+'px';layer.style.width=w+'px';}
 const lowPower=Number(navigator.hardwareConcurrency||8)<=4||Number(navigator.deviceMemory||8)<=4;
 const n=w<500?(lowPower?18:24):32,sw=w/n,strips=[];
 const shade=document.createElement('div');shade.className='curl-shadow';layer.append(shade);
 for(let i=0;i<n;i++){
   const x=i*sw,strip=document.createElement('div');strip.className='curl-strip';strip.style.width=(sw+1.1)+'px';strip.style.height=h+'px';
   const face=document.createElement('div');face.className='curl-front';
   const copy=source.cloneNode(true);copy.classList.add('curl-copy');copy.style.cssText='width:'+fullWidth+'px;height:'+h+'px;left:'+(-x-offset)+'px;top:0;';
   face.append(copy);
   const frontShade=document.createElement('div');frontShade.className='curl-light';face.append(frontShade);
   const back=document.createElement('div');back.className='curl-back';
   strip.append(face,back);layer.append(strip);strips.push({strip,frontShade,back,x:x+sw/2});
 }
 stage.append(layer);turning=true;
 const radius=Math.max(30,w*.19),arc=Math.PI*radius,duration=w<500?1000:1150,started=performance.now();
 function draw(now){
   const raw=Math.min(1,(now-started)/duration);
   const ease=raw*raw*(3-2*raw),t=backward?1-ease:ease;
   // The rolling fold travels across the sheet. Its front curves into a
   // cylindrical arc while the turned edge reveals the reverse of the paper.
   const fold=w-(2*w+arc*.5)*t;
   shade.style.opacity=String(.58*Math.sin(Math.PI*t));
   shade.style.transform='translateX('+Math.max(-w*.20,Math.min(w,fold-radius*.3))+'px)';
   for(const item of strips){
     const u=item.x-fold;let angle=0,px=item.x,z=0;
     if(u>0){angle=Math.min(Math.PI,u/radius);px=fold+radius*Math.sin(angle)-Math.max(0,u-arc);z=radius*(1-Math.cos(angle));}
     item.strip.style.transform='translate3d('+(px-sw/2)+'px,0,'+z+'px) rotateY('+(-angle)+'rad)';
     const curved=angle>0&&angle<Math.PI;
     item.frontShade.style.opacity=String(curved ? .16*Math.sin(angle) : 0);
     item.back.style.setProperty('--curl-tint',String(curved ? .22*Math.sin(angle) : .035));
   }
   if(raw<1)flipFrame=requestAnimationFrame(draw);else removeFlip();
 }
 flipFrame=requestAnimationFrame(draw);
}
function go(delta){
 if(!ready||turning||(delta>0&&next.disabled)||(delta<0&&prev.disabled))return;
 rustle();
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const old=reduce?null:sheet.cloneNode(true);
 if(page+delta*spread>=0&&page+delta*spread<count){page+=delta*spread;paint();}
 else {
   const nav=navigationOrder(),at=nav.indexOf(current);
   const to=delta>0&&current===gate?14:nav[at+delta];
   if(to===undefined)return;
   show(to,delta<0?'last':0);
 }
 if(reduce)return;
 if(delta<0){old.classList.add('book-flip','turn-under');old.setAttribute('aria-hidden','true');old.inert=true;stage.append(old);}
 curlLeaf(delta>0?old:sheet,delta<0);
}
function resize(){if(!ready)return;removeFlip();const fraction=count>1?page/(count-1):0,anchor=exact?.get();alignSpread();measure();const precise=anchor?.chapter===current?pageForAnchor(anchor):null;page=precise??pageStart(Math.round(fraction*(count-1)));heldAnchor=precise!==null?anchor:null;paint(false);}
wide.addEventListener('change',resize);
select.onchange=()=>{removeFlip();show(Number(select.value));};
stage.addEventListener('click',e=>{
 const button=e.target.closest('button[data-spoiler]');
 if(!button||current!==gate||turning)return;
 spoilerAccepted=button.dataset.spoiler==='read';
 try{sessionStorage.setItem('criatura-appendix-consent',spoilerAccepted?'yes':'no')}catch{}
 removeFlip();show(spoilerAccepted?17:14);
 stage.focus({preventScroll:true});
});
stage.tabIndex=-1;
prev.onclick=()=>go(-1);next.onclick=()=>go(1);
for(const [id,delta] of [['dec',-1],['inc',1]])document.getElementById(id).onclick=()=>{font=Math.max(13,Math.min(27,font+delta));document.body.style.setProperty('--reader-size',font+'px');safeSet('criatura-font',String(font));resize();};
const themeButton=document.getElementById('theme');
function updateThemeButton(){
 const dark=document.body.classList.contains('dark'),label=dark?'Ativar modo claro':'Ativar modo escuro';
 themeButton.textContent=dark?'☀':'☾';themeButton.setAttribute('aria-pressed',String(dark));
 themeButton.setAttribute('aria-label',label);themeButton.title=label;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#1b1a18':'#f4f0e8');
}
themeButton.onclick=()=>{document.body.classList.toggle('dark');const dark=document.body.classList.contains('dark');safeSet('criatura-theme',dark?'dark':'light');safeSet('criatura-mobile-theme',dark?'dark':'light');updateThemeButton();};
updateThemeButton();
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1);}});
let touch=null;
stage.addEventListener('touchstart',e=>{if(e.touches.length===1)touch={x:e.touches[0].clientX,y:e.touches[0].clientY};else touch=null;},{passive:true});
stage.addEventListener('touchcancel',()=>{touch=null},{passive:true});
stage.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1);},{passive:true});
window.addEventListener('hashchange',()=>{const m=location.hash.match(/^#cap-(\d+)$/);if(m&&Number(m[1])!==current){removeFlip();show(Number(m[1]),0,false);}});
const init=()=>{
 const match=location.hash.match(/^#cap-(\d+)$/), saved=Number(safeGet('criatura-chapter')??safeGet('criatura-mobile-chapter'))||0;
 const restart=new URLSearchParams(location.search).has('start');
 if(restart){spoilerAccepted=false;try{sessionStorage.removeItem('criatura-appendix-consent')}catch{}}
 const requested=restart?0:match?Number(match[1]):saved;
 loadChapter(requested);
 const restore=!restart&&requested===saved&&current===requested,oldPage=Number(safeGet('criatura-page'))||0,oldCount=Number(safeGet('criatura-page-count'))||1;
 const anchor=exact?.get();const precise=restore&&anchor?.chapter===current?pageForAnchor(anchor):null;page=precise??(restore?pageStart(Math.round(oldCount>1?oldPage/(oldCount-1)*(count-1):0)):0);heldAnchor=precise!==null?anchor:null;
 ready=true;if(restart)history.replaceState(null,'',location.pathname+'#cap-0');
 const url=new URL(location.href);if(url.searchParams.has('modo')){url.searchParams.delete('modo');history.replaceState(null,'',url.pathname+url.search+url.hash);}
 paint();new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(w!==observedW||h!==observedH){observedW=w;observedH=h;resize();}}).observe(viewport);
};
let observedW=0,observedH=0;
if(document.fonts?.ready)document.fonts.ready.then(init,init);else init();

}
