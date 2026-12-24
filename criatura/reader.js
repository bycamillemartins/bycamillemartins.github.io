if(new URLSearchParams(location.search).get('modo')==='celular'){
const body=document.body;body.classList.add('mobile-reading');
const sections=[...document.querySelectorAll('.reading-chapter')],sel=document.querySelector('#chapter'),end=document.querySelector('#end');
const get=k=>{try{return localStorage.getItem(k)}catch{}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
let font=Math.max(13,Math.min(24,Number(get('criatura-mobile-font'))||16)),theme=get('criatura-mobile-theme')||'sepia';
const apply=()=>{body.dataset.paper=theme;body.classList.toggle('dark',theme==='dark');body.style.setProperty('--mobile-font',font+'px');put('criatura-mobile-font',font);put('criatura-mobile-theme',theme)};
apply();end.hidden=false;
document.querySelector('#dec').onclick=()=>{font=Math.max(13,font-1);apply()};document.querySelector('#inc').onclick=()=>{font=Math.min(24,font+1);apply()};
const t=document.querySelector('#theme');t.textContent='◐';t.title='Alternar branco, sépia e escuro';t.setAttribute('aria-label',t.title);t.onclick=()=>{theme=({sepia:'dark',dark:'light',light:'sepia'})[theme]||'sepia';apply()};
document.querySelector('#soundToggle').hidden=true;document.querySelector('#bookmark').hidden=true;
const link=document.createElement('a');link.textContent='Livro';link.href='ler.html';document.querySelector('.controls').append(link);
sel.onchange=()=>sections[Number(sel.value)]?.scrollIntoView();
let current=0;function report(){let i=0;for(let j=0;j<sections.length;j++)if(sections[j].getBoundingClientRect().top<=innerHeight*.35)i=j;current=i;sel.value=i;const s=sections[i],fraction=Math.max(0,Math.min(1,(innerHeight*.35-s.getBoundingClientRect().top)/s.offsetHeight)),pct=Math.round((i+fraction)/sections.length*100);document.querySelector('.progress div').style.width=pct+'%';document.querySelector('.progress').setAttribute('aria-valuenow',pct);put('criatura-mobile-chapter',i);window.dispatchEvent(new CustomEvent('criatura:reading-position',{detail:{chapter:i,page:Math.floor(fraction*10),count:11,percent:pct,lastPage:i===sections.length-1&&fraction>.9}}))}
let timer;addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(report,180)},{passive:true});
const initial=location.hash.match(/^#cap-(\d+)$/);requestAnimationFrame(()=>{sections[initial?Number(initial[1]):Number(get('criatura-mobile-chapter'))||0]?.scrollIntoView();report()});
}else{
const chapters=[...document.querySelectorAll('.reading-chapter')], select=document.querySelector('#chapter'), prev=document.querySelector('#prev'), next=document.querySelector('#next'), counter=document.querySelector('#counter'), end=document.querySelector('#end'), progress=document.querySelector('.progress'), bar=progress.firstElementChild;
const safeGet=k=>{try{return localStorage.getItem(k)}catch{return null}}, safeSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const main=document.querySelector('.reading-page');
const stage=document.createElement('div'); stage.className='book-reader-stage';
const sheet=document.createElement('div'); sheet.className='book-reader-sheet';
const viewport=document.createElement('div'); viewport.className='book-reader-viewport';
const track=document.createElement('div'); track.className='book-reader-track reading-chapter';
const footnoteArea=document.createElement('aside');footnoteArea.className='page-footnotes';footnoteArea.hidden=true;footnoteArea.setAttribute('aria-label','Notas de rodapé desta página');
viewport.append(track); sheet.append(viewport,footnoteArea); stage.append(sheet); main.insertBefore(stage,chapters[0]);
chapters.forEach(c=>c.hidden=true);
stage.setAttribute('aria-label','Página do livro');
prev.setAttribute('aria-label','Página anterior');next.setAttribute('aria-label','Próxima página');
let current=0,page=0,count=1,turning=false,font=Number(safeGet('criatura-font'))||(innerWidth<=750?16:19),ready=false;
document.body.classList.add('js');
if(safeGet('criatura-theme')==='dark')document.body.classList.add('dark');
font=Math.max(13,Math.min(27,font));document.body.style.setProperty('--reader-size',font+'px');
const bookmarkButton=document.getElementById('bookmark'), resumeBookmark=document.getElementById('resumeBookmark'), soundToggle=document.getElementById('soundToggle'), toast=document.getElementById('readerToast');
let bookmark=null,soundOn=safeGet('criatura-sound')==='on',audioContext=null,toastTime=0;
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
const step=()=>viewport.clientWidth+32;
function position(){
 track.style.transform='translateX('+(-page*step())+'px)';
 const bounds=viewport.getBoundingClientRect();
 for(const link of track.querySelectorAll('a,[data-footnote]')){
   const rect=link.getBoundingClientRect();
   link.tabIndex=rect.right>bounds.left+1&&rect.left<bounds.right-1&&rect.bottom>bounds.top&&rect.top<bounds.bottom?0:-1;
 }
 const ids=[...track.querySelectorAll('[data-footnote]')].filter(word=>{const r=word.getBoundingClientRect();return r.right>bounds.left+1&&r.left<bounds.right-1&&r.bottom>bounds.top&&r.top<bounds.bottom;}).map(word=>word.dataset.footnote);
 if(window.CriaturaFootnotes){window.CriaturaFootnotes.fill(footnoteArea,ids);footnoteArea.scrollTop=0;footnoteArea.tabIndex=!footnoteArea.hidden&&footnoteArea.scrollHeight>footnoteArea.clientHeight?0:-1;}
}
function measure(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;track.style.width=w+'px';track.style.height=h+'px';track.style.columnWidth=w+'px';track.style.transform='none';count=Math.max(1,Math.ceil((track.scrollWidth-w-2)/step())+1);}
function paint(push=true){
 page=Math.max(0,Math.min(count-1,page));position();select.value=current;
 prev.disabled=current===0&&page===0;next.disabled=current===chapters.length-1&&page===count-1;
 end.hidden=true;
 next.textContent=next.disabled?'Fim':'Próxima';
 counter.textContent='Página '+(page+1)+' de '+count;
 const pct=Math.round((current+(page+1)/count)/chapters.length*100);
 bar.style.width=pct+'%';progress.setAttribute('aria-valuenow',pct);
 if(push)history.replaceState(null,'','#cap-'+current);
 safeSet('criatura-chapter',String(current));safeSet('criatura-page',String(page));safeSet('criatura-page-count',String(count));bookmarkState();
 window.dispatchEvent(new CustomEvent('criatura:reading-position',{detail:{chapter:current,page,count,percent:pct,lastPage:current===chapters.length-1&&page===count-1}}));
}
function loadChapter(i){current=Math.max(0,Math.min(chapters.length-1,i));track.replaceChildren(...[...chapters[current].children].map(n=>n.cloneNode(true)));sheet.classList.toggle('has-footnotes',!!track.querySelector('[data-footnote]'));if(current===chapters.length-1){const finish=end.cloneNode(true);finish.removeAttribute('id');finish.hidden=false;finish.className='book-finish';track.append(finish);}measure();}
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
 const n=w<500?(lowPower?18:24):32,sw=w/n,strips=[];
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
 if(page+delta>=0&&page+delta<count){page+=delta;paint();}
 else if(delta>0)show(current+1);else show(current-1,'last');
 if(reduce)return;
 if(delta<0){old.classList.add('book-flip','turn-under');old.setAttribute('aria-hidden','true');old.inert=true;stage.append(old);}
 curlLeaf(delta>0?old:sheet,delta<0);
}
function resize(){if(!ready)return;removeFlip();const fraction=count>1?page/(count-1):0;measure();page=Math.round(fraction*(count-1));paint(false);}
select.onchange=()=>{removeFlip();show(Number(select.value));};
prev.onclick=()=>go(-1);next.onclick=()=>go(1);
for(const [id,delta] of [['dec',-1],['inc',1]])document.getElementById(id).onclick=()=>{font=Math.max(13,Math.min(27,font+delta));document.body.style.setProperty('--reader-size',font+'px');safeSet('criatura-font',String(font));resize();};
const themeButton=document.getElementById('theme');
function updateThemeButton(){
 const dark=document.body.classList.contains('dark'),label=dark?'Ativar modo claro':'Ativar modo escuro';
 themeButton.textContent=dark?'☀':'☾';themeButton.setAttribute('aria-pressed',String(dark));
 themeButton.setAttribute('aria-label',label);themeButton.title=label;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#1b1a18':'#f4f0e8');
}
themeButton.onclick=()=>{document.body.classList.toggle('dark');safeSet('criatura-theme',document.body.classList.contains('dark')?'dark':'light');updateThemeButton();};
updateThemeButton();
document.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(e.key==='ArrowRight'?1:-1);}});
let touch=null;
stage.addEventListener('touchstart',e=>{if(e.touches.length===1)touch={x:e.touches[0].clientX,y:e.touches[0].clientY};else touch=null;},{passive:true});
stage.addEventListener('touchcancel',()=>{touch=null},{passive:true});
stage.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1);},{passive:true});
window.addEventListener('hashchange',()=>{const m=location.hash.match(/^#cap-(\d+)$/);if(m&&Number(m[1])!==current){removeFlip();show(Number(m[1]),0,false);}});
const init=()=>{
 const match=location.hash.match(/^#cap-(\d+)$/), saved=Number(safeGet('criatura-chapter'))||0;
 const restart=new URLSearchParams(location.search).has('start');
 const requested=restart?0:match?Number(match[1]):saved;
 loadChapter(requested);
 const restore=!restart&&requested===saved,oldPage=Number(safeGet('criatura-page'))||0,oldCount=Number(safeGet('criatura-page-count'))||1;
 page=restore?Math.round(oldCount>1?oldPage/(oldCount-1)*(count-1):0):0;
 ready=true;if(restart)history.replaceState(null,'',location.pathname+'#cap-0');paint();new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(w!==observedW||h!==observedH){observedW=w;observedH=h;resize();}}).observe(viewport);
};
let observedW=0,observedH=0;
if(document.fonts?.ready)document.fonts.ready.then(init,init);else init();

}
