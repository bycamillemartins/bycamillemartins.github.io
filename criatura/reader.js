const frontCount=5, sections=[...document.querySelectorAll('.reading-page > .reading-chapter')];
const partOf=s=>Number(s.dataset.part ?? s.id.slice(4));
const byPart=n=>sections.find(s=>partOf(s)===n);
const hashOf=n=>byPart(n)?.id||'front-cover';
const partOfHash=()=>{const s=sections.find(s=>'#'+s.id===location.hash);return s?partOf(s):null};
const validPart=n=>Number.isInteger(n)&&n>=-frontCount&&n<=12;
const stored=(key,fallback=null)=>{try{return localStorage.getItem(key)??fallback}catch{return fallback}};
const persist=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const savedPosition=()=>{try{const v=JSON.parse(stored('criatura-position-v2','null'));if(validPart(v?.part))return v}catch{};const old=stored('criatura-chapter',stored('criatura-mobile-chapter'));return old!==null&&validPart(Number(old))?{part:Number(old),fraction:(Number(stored('criatura-page'))||0)/Math.max(1,(Number(stored('criatura-page-count'))||1)-1)}:{part:-frontCount,fraction:0}};
const savePosition=(part,fraction)=>persist('criatura-position-v2',JSON.stringify({part,fraction:Math.max(0,Math.min(1,fraction))}));
const startingOver=new URLSearchParams(location.search).has('start');
const initialPosition=()=>{const saved=savedPosition(),hash=partOfHash();return startingOver?{part:-frontCount,fraction:0}:hash!==null&&hash!==saved.part?{part:hash,fraction:0}:saved};
const themeOrder=['light','sepia','dark'];
let theme=stored('criatura-paper-v2',stored('criatura-theme')==='dark'?'dark':'sepia');
if(!themeOrder.includes(theme))theme='sepia';
const applyPaper=()=>{document.body.dataset.paper=theme;document.body.classList.toggle('dark',theme==='dark');persist('criatura-paper-v2',theme);const t=document.querySelector('#theme');t.textContent=({light:'Branco',sepia:'Sépia',dark:'Escuro'})[theme];t.setAttribute('aria-label','Tema '+t.textContent+'. Alternar tema');document.querySelector('meta[name="theme-color"]')?.setAttribute('content',({light:'#ffffff',sepia:'#f4f0e8',dark:'#1b1a18'})[theme]);};
applyPaper();document.querySelector('#theme').onclick=()=>{theme=themeOrder[(themeOrder.indexOf(theme)+1)%3];applyPaper()};
function reportPosition(part,page,count,fraction){savePosition(part,fraction);const pct=part<0?0:Math.round((part+(page+1)/count)/13*100);document.querySelector('.progress div').style.width=pct+'%';document.querySelector('.progress').setAttribute('aria-valuenow',pct);if(part>=0)window.dispatchEvent(new CustomEvent('criatura:reading-position',{detail:{chapter:part,page,count,percent:pct,lastPage:part===12&&page===count-1}}));}
if(new URLSearchParams(location.search).get('modo')==='celular'){
const body=document.body;body.classList.add('mobile-reading');
const sel=document.querySelector('#chapter'),end=document.querySelector('#end');
let font=Math.max(13,Math.min(24,Number(stored('criatura-mobile-font'))||16));
const apply=()=>{body.style.setProperty('--mobile-font',font+'px');persist('criatura-mobile-font',font)};
apply();end.hidden=false;
document.querySelector('#dec').onclick=()=>{font=Math.max(13,font-1);apply()};document.querySelector('#inc').onclick=()=>{font=Math.min(24,font+1);apply()};
document.querySelector('#bookmark').hidden=true;
const link=document.createElement('a');link.textContent='Livro';link.href='ler.html';document.querySelector('.controls').append(link);
let restored=false;
function scrollToPart(n,fraction=0){const section=byPart(n);if(!section)return;const header=document.querySelector('.reader-bar').getBoundingClientRect().height;window.scrollTo({top:Math.max(0,window.scrollY+section.getBoundingClientRect().top-header-8+Math.max(0,fraction)*section.offsetHeight),behavior:'instant'});}
sel.onchange=()=>{scrollToPart(Number(sel.value));report()};
function report(){if(!restored)return;let i=0;const boundary=document.querySelector('.reader-bar').getBoundingClientRect().bottom+12;for(let j=0;j<sections.length;j++)if(sections[j].getBoundingClientRect().top<=boundary)i=j;const section=sections[i],part=partOf(section),fraction=Math.max(0,Math.min(1,(boundary-section.getBoundingClientRect().top)/section.offsetHeight));sel.value=part;reportPosition(part,Math.min(10,Math.floor(fraction*11)),11,fraction);history.replaceState(null,'','#'+hashOf(part))}
let timer;addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(report,160)},{passive:true});
addEventListener('hashchange',()=>{const p=partOfHash();if(p!==null){scrollToPart(p);report()}});
const initMobile=()=>{const initial=initialPosition();if(startingOver)history.replaceState(null,'',location.pathname+'?modo=celular#front-cover');scrollToPart(initial.part,initial.fraction);restored=true;report()};
if(document.fonts?.ready)document.fonts.ready.then(initMobile,initMobile);else requestAnimationFrame(initMobile);
}else{
const chapters=sections, select=document.querySelector('#chapter'), prev=document.querySelector('#prev'), next=document.querySelector('#next'), counter=document.querySelector('#counter'), end=document.querySelector('#end'), progress=document.querySelector('.progress'), bar=progress.firstElementChild;
const safeGet=k=>{try{return localStorage.getItem(k)}catch{return null}}, safeSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const main=document.querySelector('.reading-page');
const stage=document.createElement('div'); stage.className='book-reader-stage';
const sheet=document.createElement('div'); sheet.className='book-reader-sheet';
const viewport=document.createElement('div'); viewport.className='book-reader-viewport';
const track=document.createElement('div'); track.className='book-reader-track reading-chapter';
viewport.append(track); sheet.append(viewport); stage.append(sheet); main.insertBefore(stage,chapters[0]);
chapters.forEach(c=>c.hidden=true);
stage.setAttribute('aria-label','Página do livro');
prev.setAttribute('aria-label','Página anterior');next.setAttribute('aria-label','Próxima página');
let current=-frontCount,page=0,count=1,turning=false,font=Number(safeGet('criatura-font'))||(innerWidth<=750?16:19),ready=false;
document.body.classList.add('js');

font=Math.max(13,Math.min(27,font));document.body.style.setProperty('--reader-size',font+'px');
const bookmarkButton=document.getElementById('bookmark'), resumeBookmark=document.getElementById('resumeBookmark'), toast=document.getElementById('readerToast');
let bookmark=null,toastTime=0;
try{bookmark=JSON.parse(safeGet('criatura-bookmark')||'null')}catch{}
function notice(message){if(!toast)return;toast.textContent=message;toast.hidden=false;clearTimeout(toastTime);toastTime=setTimeout(()=>toast.hidden=true,3000);}
function bookmarkState(){
 const marked=!!bookmark&&bookmark.chapter===current&&Math.round((bookmark.fraction||0)*Math.max(0,count-1))===page;
 bookmarkButton?.setAttribute('aria-pressed',String(marked));bookmarkButton?.setAttribute('aria-label',marked?'Remover marcador':'Marcar esta página');
 if(resumeBookmark)resumeBookmark.hidden=!bookmark||marked;
}
bookmarkButton?.addEventListener('click',()=>{
 if(bookmarkButton.getAttribute('aria-pressed')==='true'){bookmark=null;safeSet('criatura-bookmark','null');notice('Marcador removido.');}
 else{bookmark={chapter:current,fraction:count>1?page/(count-1):0};safeSet('criatura-bookmark',JSON.stringify(bookmark));notice('Página marcada neste dispositivo.');}
 bookmarkState();
});
resumeBookmark?.addEventListener('click',()=>{if(!bookmark)return;removeFlip();loadChapter(bookmark.chapter);page=Math.round(bookmark.fraction*Math.max(0,count-1));paint();notice('Você voltou ao marcador.');});
const step=()=>viewport.clientWidth+32;
function position(){
 track.style.transform='translateX('+(-page*step())+'px)';
 const bounds=viewport.getBoundingClientRect();
 for(const link of track.querySelectorAll('a')){
   const rect=link.getBoundingClientRect();
   link.tabIndex=rect.right>bounds.left+1&&rect.left<bounds.right-1&&rect.bottom>bounds.top&&rect.top<bounds.bottom?0:-1;
 }
}
function measure(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;track.style.width=w+'px';track.style.height=h+'px';track.style.setProperty('--leaf-height',h+'px');track.style.columnWidth=w+'px';track.style.transform='none';count=Math.max(1,Math.ceil((track.scrollWidth-w-2)/step())+1);}
function paint(push=true){
 page=Math.max(0,Math.min(count-1,page));position();select.value=current;
 prev.disabled=current===-frontCount&&page===0;next.disabled=current===12&&page===count-1;
 end.hidden=true;
 next.textContent=next.disabled?'Fim':'Próxima';
 counter.textContent=current<0?select.selectedOptions[0]?.textContent:'Página '+(page+1)+' de '+count;
 if(push)history.replaceState(null,'','#'+hashOf(current));
 if(current>=0){safeSet('criatura-chapter',String(current));safeSet('criatura-page',String(page));safeSet('criatura-page-count',String(count));}bookmarkState();
 reportPosition(current,page,count,count>1?page/(count-1):0);
}
function loadChapter(i){current=Math.max(-frontCount,Math.min(12,Number.isFinite(i)?i:-frontCount));const source=byPart(current);track.classList.toggle('front-track',current<0);track.replaceChildren(...[...source.children].map(n=>n.cloneNode(true)));if(current===12){const finish=end.cloneNode(true);finish.removeAttribute('id');finish.hidden=false;finish.className='book-finish';track.append(finish);}window.CriaturaNotebook?.applyMarks(track);measure();}
function show(i,p=0,push=true){loadChapter(i);page=p==='last'?count-1:p;paint(push);}
let flipFrame=0;
function removeFlip(){
 cancelAnimationFrame(flipFrame);
 stage.querySelectorAll('.book-flip,.curl-layer').forEach(n=>n.remove());
 turning=false;
}
function curlLeaf(source,backward){
 const w=sheet.offsetWidth,h=sheet.offsetHeight;
 if(!w||!h)return;
 const layer=document.createElement('div');layer.className='curl-layer';layer.setAttribute('aria-hidden','true');layer.inert=true;
 const lowPower=Number(navigator.hardwareConcurrency||8)<=4||Number(navigator.deviceMemory||8)<=4;
 const n=w<500?(lowPower?12:18):24,sw=w/n,strips=[];
 const shade=document.createElement('div');shade.className='curl-shadow';layer.append(shade);
 for(let i=0;i<n;i++){
   const x=i*sw,strip=document.createElement('div');strip.className='curl-strip';strip.style.width=(sw+1.1)+'px';strip.style.height=h+'px';
   const face=document.createElement('div');face.className='curl-front';
   const copy=source.cloneNode(true);copy.classList.add('curl-copy');copy.style.cssText='width:'+w+'px;height:'+h+'px;left:'+(-x)+'px;top:0;';
   face.append(copy);
   const frontShade=document.createElement('div');frontShade.className='curl-light';face.append(frontShade);
   const back=document.createElement('div');back.className='curl-back';
   strip.append(face,back);layer.append(strip);strips.push({strip,frontShade,back,x:x+sw/2});
 }
 stage.append(layer);turning=true;
 const radius=Math.max(30,w*.19),arc=Math.PI*radius,duration=w<500?650:800,started=performance.now();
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

 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const old=reduce?null:sheet.cloneNode(true);
 if(page+delta>=0&&page+delta<count){page+=delta;paint();}
 else if(delta>0)show(current+1);else show(current-1,'last');
 if(reduce)return;
 if(delta<0){old.classList.add('book-flip','turn-under');old.setAttribute('aria-hidden','true');old.inert=true;stage.append(old);}
 curlLeaf(delta>0?old:sheet,delta<0);
}
function resize(){if(!ready)return;removeFlip();const fraction=count>1?page/(count-1):0;measure();page=Math.round(fraction*(count-1));paint(false);}
select.onchange=()=>{removeFlip();show(Number(select.value));};
track.addEventListener('click',e=>{const a=e.target.closest('a[href^="#cap-"]');if(a){e.preventDefault();const n=Number(a.hash.slice(5));if(validPart(n)){removeFlip();show(n)}}});
prev.onclick=()=>go(-1);next.onclick=()=>go(1);
for(const [id,delta] of [['dec',-1],['inc',1]])document.getElementById(id).onclick=()=>{font=Math.max(13,Math.min(27,font+delta));document.body.style.setProperty('--reader-size',font+'px');safeSet('criatura-font',String(font));resize();};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||window.getSelection()?.type==='Range'||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1);}});
let touch=null;
stage.addEventListener('touchstart',e=>{if(e.touches.length===1)touch={x:e.touches[0].clientX,y:e.touches[0].clientY};else touch=null;},{passive:true});
stage.addEventListener('touchcancel',()=>{touch=null},{passive:true});
stage.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(window.getSelection()?.type!=='Range'&&Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1);},{passive:true});
window.addEventListener('hashchange',()=>{const p=partOfHash();if(p!==null&&p!==current){removeFlip();show(p,0,false);}});
const init=()=>{
 const initial=initialPosition();
 loadChapter(initial.part);
 page=Math.round((Number(initial.fraction)||0)*Math.max(0,count-1));
 ready=true;if(startingOver)history.replaceState(null,'',location.pathname+'#front-cover');paint();new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(w!==observedW||h!==observedH){observedW=w;observedH=h;resize();}}).observe(viewport);
};
window.addEventListener('criatura:mark-changed',()=>{window.CriaturaNotebook?.applyMarks(track);resize()});
let observedW=0,observedH=0;
if(document.fonts?.ready)document.fonts.ready.then(init,init);else init();

}

