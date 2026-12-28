(()=>{
'use strict';
if(new URLSearchParams(location.search).get('preview')==='1')return;
const key='camille-library-memories-v1',path=location.pathname;
const books={'criatura':'Criatura','linger':'Linger','voronova':'Voronova','por-que-ainda-arde':'Por que ainda arde?'};
const slug=Object.keys(books).find(s=>path.includes('/'+s+'/')||path==='/livros/'+s+'.html');
const root=document.documentElement;root.dataset.camilleNightBook=slug||'library';
let memory={};try{memory=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
if(!memory||typeof memory!=='object'||Array.isArray(memory))memory={};
const first=Number(memory.first)||Date.now(),previous=Number(memory.last)||0;
function update(kind){
 try{const old=JSON.parse(localStorage.getItem(key)||'{}')||{};memory={...memory,...old};}catch{}
 const discoveries=new Set(Array.isArray(memory.discoveries)?memory.discoveries:[]);
 if(kind)discoveries.add(kind);
 memory={first:Number(memory.first)||first,last:Date.now(),discoveries:[...discoveries].filter(x=>['estante','chuva','jardim','bilhete','criatura','linger','voronova','por-que-ainda-arde'].includes(x))};
 try{localStorage.setItem(key,JSON.stringify(memory))}catch{}
}
if(path!=='/livros/noite-secreta.html')update(slug||'estante');
function unlocked(){return new Set(memory.discoveries).size>=4}
function el(tag,value,cls){const n=document.createElement(tag);if(value)n.textContent=value;if(cls)n.className=cls;return n}
// Use the visitor's current local clock. A color preference is not a time of day.
const nightKey='camille-library-midnight-v2';
const isMadrugada=date=>date.getHours()<6;
let nightState=null;
try{nightState=JSON.parse(localStorage.getItem(nightKey)||'null')}catch{}
const nightActive=()=>!!nightState&&Number.isFinite(nightState.until)&&nightState.until>Date.now()&&(nightState.kind==='preview'||isMadrugada(new Date()));
function applyNight(){const on=nightActive();root.classList.toggle('camille-midnight',on);root.dataset.camilleNightState=on?nightState.kind:'off';return on}
function midnight(on){
 const now=new Date();const dawn=new Date(now);dawn.setHours(6,0,0,0);
 nightState=on?{kind:isMadrugada(now)?'night':'preview',until:isMadrugada(now)?dawn.getTime():now.getTime()+30*60000}:null;
 try{if(nightState)localStorage.setItem(nightKey,JSON.stringify(nightState));else localStorage.removeItem(nightKey)}catch{}
 applyNight()
}
applyNight();
function message(){
 const now=new Date(),hour=now.getHours();
 const greeting=hour<6?'Já é madrugada.':hour<12?'Bom dia.':hour<18?'Boa tarde.':'Boa noite.';
 if(hour===0&&now.getMinutes()<15)return 'Meia-noite. Finalmente, até o relógio ficou sem argumentos.';
 if(hour===23&&now.getMinutes()>=50)return 'O dia está acabando. O seu capítulo não precisa acabar com ele.';
 if(previous&&Date.now()-previous>7*86400000)return greeting+' Olha só quem resolveu aparecer. As páginas não guardam rancor. Talvez só um pouco.';
 if(slug)return greeting+' '+{criatura:'Há silêncios que só a Criatura entende.',linger:'Deixe o mar levar o resto por um instante.',voronova:'Algumas flores nascem no mais inesperado dos lugares.','por-que-ainda-arde':'Nem tudo que arde precisa virar cinza.'}[slug];
 return greeting+' '+(hour<6?'O mundo finalmente ficou quieto.':hour<12?'Um livro antes do caos?':hour<18?'A realidade pode esperar um pouco.':'A realidade pode esperar lá fora.');
}
if(path==='/livros/noite-secreta.html'){
 const content=document.getElementById('secretContent');
 if(content){content.replaceChildren(el('h1',unlocked()?'A sala que ninguém vê':'Ainda falta uma chave'),el('p',unlocked()?'Há lugares que só existem para quem se demora. Você encontrou este.':'Explore a estante, o jardim, a chuva e as obras. A biblioteca se lembra dos pequenos encontros.'));if(unlocked())content.append(el('p','“Entre uma página e outra, existe um lugar que é só seu.”'));const a=el('a','Voltar à biblioteca');a.href='/livros/';content.append(a)}
 return;
}
const panel=document.createElement('details');panel.className='camille-memories';
panel.append(el('summary','Memórias da biblioteca'));
const inner=el('div','', 'camille-memory-inner'),rec=el('p'),since=el('p'),hint=el('p');
const dt=Math.max(0,Math.floor((Date.now()-first)/86400000));
since.textContent=dt===0?'Seu primeiro encontro registrado neste navegador é hoje.':'Faz '+dt+' '+(dt===1?'dia':'dias')+' desde o seu primeiro encontro registrado aqui.';
const btn=el('button');btn.type='button';const modeNote=el('small','','camille-night-note');
const readerExit=el('button','☾');readerExit.type='button';readerExit.setAttribute('aria-label','Encerrar ambiente de madrugada');readerExit.title='Encerrar ambiente de madrugada';readerExit.className='camille-night-exit';readerExit.onclick=()=>{midnight(false);sync()};
function sync(){const on=applyNight(),atNight=isMadrugada(new Date());btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Voltar ao meu tema':atNight?'Acender a madrugada':'Experimentar a madrugada';modeNote.textContent=on?nightState.kind==='preview'?'Prévia noturna ativa · dura até 30 minutos.':'Ambiente de madrugada ativo · até as 6h.':atNight?'Luz baixa, céu noturno e a cor de cada obra.':'Prévia manual do ambiente noturno. O horário do seu aparelho não muda.';if(path.endsWith('/ler.html')||path.startsWith('/livros/')&&slug){const bar=document.getElementById('camilleQuickTools');if(on&&bar&&!readerExit.isConnected)bar.append(readerExit);else if(!on&&readerExit.isConnected)readerExit.remove()}rec.textContent=message();hint.replaceChildren();if(unlocked()){const a=el('a','Uma porta que você ainda não abriu…');a.href='/livros/noite-secreta.html';hint.append(a)}else hint.textContent='Algumas portas só aparecem para quem explora.'}
btn.onclick=()=>{midnight(!document.documentElement.classList.contains('camille-midnight'));sync()};
inner.append(rec,since,btn,modeNote,hint);panel.append(inner);
panel.addEventListener('toggle',()=>{if(panel.open)sync()});
if(path==='/livros/'||path==='/livros/index.html'){const after=document.getElementById('readerMoments');if(after)after.after(panel);else document.body.append(panel)}
else{const footer=document.querySelector('footer');if(!(path.endsWith('/ler.html')||path.startsWith('/livros/'))){if(footer)footer.before(panel);else document.body.append(panel)}}
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;if(b.id==='camilleOpening'||b.closest('#readerMoments'))update('bilhete');else if(b.getAttribute('aria-label')==='Meu jardim')update('jardim');else if(b.getAttribute('aria-label')==='Tema chuva')update('chuva');if(panel.open)sync()});
window.addEventListener('camille:explore',e=>{if(['jardim','chuva','bilhete'].includes(e.detail))update(e.detail);if(panel.open)sync()});
window.addEventListener('storage',e=>{if(e.key===nightKey){try{nightState=JSON.parse(e.newValue||'null')}catch{nightState=null}sync()}if(e.key===key){try{memory=JSON.parse(e.newValue)||memory;sync()}catch{}}});
window.addEventListener('focus',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});setInterval(()=>{if(!document.hidden&&(panel.open||root.classList.contains('camille-midnight')))sync()},30000);sync();
})();
