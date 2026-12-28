(()=>{
'use strict';
if(new URLSearchParams(location.search).get('preview')==='1')return;
const key='camille-library-memories-v1',path=location.pathname;
const books={'criatura':'Criatura','linger':'Linger','voronova':'Voronova','por-que-ainda-arde':'Por que ainda arde?'};
const slug=Object.keys(books).find(s=>path.includes('/'+s+'/')||path==='/livros/'+s+'.html');
const now=new Date(),day=now.toLocaleDateString('sv-SE'),hour=now.getHours();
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
const nightKey='camille-library-midnight-v1';
function midnight(on){document.documentElement.classList.toggle('camille-midnight',on);try{localStorage.setItem(nightKey,on?'1':'0')}catch{}}
try{midnight(localStorage.getItem(nightKey)==='1')}catch{}
function message(){
 const theme=document.documentElement.dataset.theme||document.body.dataset.theme||(document.body.classList.contains('dark')?'dark':'');
 if(hour===0&&now.getMinutes()<15)return 'Meia-noite. Finalmente, até o relógio ficou sem argumentos.';
 if(hour===23&&now.getMinutes()>=50)return 'O dia está acabando. O seu capítulo não precisa acabar com ele.';
 if(previous&&Date.now()-previous>7*86400000)return 'Olha só quem resolveu aparecer. As páginas não guardam rancor. Talvez só um pouco.';
 if(slug)return {criatura:'Há silêncios que só a Criatura entende.',linger:'Deixe o mar levar o resto por um instante.',voronova:'Algumas flores nascem no mais inesperado dos lugares.','por-que-ainda-arde':'Nem tudo que arde precisa virar cinza.'}[slug];
 if(['dark','night'].includes(theme)||hour>=19||hour<6)return 'Boa noite. A realidade pode esperar lá fora.';
 if(theme==='sepia')return 'Papel envelhecido, dramas novinhos em folha.';
 return hour<12?'Bom dia. Um livro antes do caos?':'Voltou? A biblioteca tem uma paciência admirável.';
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
const btn=el('button','Modo madrugada');btn.type='button';
function sync(){const on=document.documentElement.classList.contains('camille-midnight');btn.setAttribute('aria-pressed',String(on));btn.textContent=on?'Encerrar modo madrugada':'Modo madrugada';rec.textContent=message();hint.replaceChildren();if(unlocked()){const a=el('a','Uma porta que você ainda não abriu…');a.href='/livros/noite-secreta.html';hint.append(a)}else hint.textContent='Algumas portas só aparecem para quem explora.'}
btn.onclick=()=>{midnight(!document.documentElement.classList.contains('camille-midnight'));sync()};
inner.append(rec,since,btn,hint);panel.append(inner);
panel.addEventListener('toggle',()=>{if(panel.open)sync()});
if(path==='/livros/'||path==='/livros/index.html'){const after=document.getElementById('readerMoments');if(after)after.after(panel);else document.body.append(panel)}
else{const footer=document.querySelector('footer');if(!(path.endsWith('/ler.html')||path.startsWith('/livros/'))){if(footer)footer.before(panel);else document.body.append(panel)}}
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b)return;if(b.id==='camilleOpening'||b.closest('#readerMoments'))update('bilhete');else if(b.getAttribute('aria-label')==='Meu jardim')update('jardim');else if(b.getAttribute('aria-label')==='Tema chuva')update('chuva');if(panel.open)sync()});
window.addEventListener('camille:explore',e=>{if(['jardim','chuva','bilhete'].includes(e.detail))update(e.detail);if(panel.open)sync()});
window.addEventListener('storage',e=>{if(e.key===nightKey)document.documentElement.classList.toggle('camille-midnight',e.newValue==='1');if(e.key===key){try{memory=JSON.parse(e.newValue)||memory;sync()}catch{}}});
sync();
})();
