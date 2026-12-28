/* First-party, opt-in aggregate metrics. No account IDs, notes, or passage text. */
(() => {
'use strict';
if(location.pathname==='/criatura/ler.html'&&new URLSearchParams(location.search).get('preview')==='1')return;
const KEY='camille-library-metrics-consent-v1',ENDPOINT='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-insights',APIKEY='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
const path=location.pathname,slugs=['criatura','linger','voronova','por-que-ainda-arde'];
const book=slugs.find(b=>path.startsWith('/'+b+'/'))||'biblioteca';
const reader=path==='/criatura/ler.html'||path==='/por-que-ainda-arde/ler.html';
const landing=!reader;
let choice=null;try{choice=localStorage.getItem(KEY)}catch{}
let visibleMs=0,previous=Date.now(),state=null;
const sent=new Set(),pending=new Set();
function send(b,event,unit=0){
 if(choice!=='yes'||!['biblioteca',...slugs].includes(b)||!crypto.randomUUID)return;
 const k='camille-metric:'+b+':'+event+':'+unit;if(sent.has(k)||pending.has(k))return;
 try{if(sessionStorage.getItem(k)==='sent'){sent.add(k);return}}catch{}
 let id;try{id=sessionStorage.getItem(k+':id');if(!id){id=crypto.randomUUID();sessionStorage.setItem(k+':id',id)}}catch{id=crypto.randomUUID()}pending.add(k);
 fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',apikey:APIKEY},body:JSON.stringify({action:'record',id,book:b,event,unit}),keepalive:true,cache:'no-store'}).then(r=>{if(!r.ok)return;sent.add(k);try{sessionStorage.setItem(k,'sent')}catch{}}).catch(()=>{}).finally(()=>pending.delete(k));
}
function tick(){
 const now=Date.now(),dt=Math.min(5000,now-previous);previous=now;
 if(choice!=='yes'||!reader||document.visibilityState!=='visible')return;
 let pct=0,chapter=null,active=false;
 if(book==='criatura'){
  const sel=document.getElementById('chapter');active=!!sel;
  if(state){pct=Number(state.percent)||0;chapter=Number.isInteger(state.chapter)?state.chapter+1:null}
  else {try{pct=Number((window.ReaderData||localStorage).getItem('criatura-reading-percent-v1'))||0}catch{};if(sel)chapter=sel.selectedIndex+1}
 }else{
  const root=document.getElementById('reader'),bar=root?.querySelector('.lit-track[aria-valuenow]');
  active=!!(root&&!root.hidden&&bar);pct=Number(bar?.getAttribute('aria-valuenow'))||0;
  if(active){try{const p=JSON.parse((window.ReaderData||localStorage).getItem(book+'-position-v1')||'null');if(Number.isInteger(p?.page)&&p.page>0&&p.page<=40)chapter=p.page}catch{}}
 }
 if(!active)return;visibleMs+=dt;if(visibleMs<12000)return;
 send(book,'read_start');if(pct>=25)send(book,'progress_25');if(pct>=50)send(book,'progress_50');if(pct>=75)send(book,'progress_75');
 if(pct>=100||state?.lastPage===true)send(book,'finish');if(Number.isInteger(chapter)&&chapter>0&&chapter<=200)send(book,'chapter',chapter);
}
window.addEventListener('criatura:reading-position',e=>{if(e.detail&&Number.isFinite(e.detail.percent))state=e.detail});
document.addEventListener('visibilitychange',()=>{previous=Date.now()});
document.addEventListener('library-favorite-action',e=>{const b=String(e.detail?.id||'').split('/').filter(Boolean)[0];if(slugs.includes(b))send(b,e.detail.removed?'unfavorite':'favorite')});
document.addEventListener('click',e=>{if(choice!=='yes')return;const a=e.target.closest?.('a[href]');if(!a)return;let u;try{u=new URL(a.href,location.href)}catch{return}if(u.origin!==location.origin)return;const b=slugs.find(x=>u.pathname.startsWith('/'+x+'/'))||book;const ext=u.pathname.match(/\.(pdf|epub)$/i);if(ext&&slugs.includes(b))send(b,'download_'+ext[1].toLowerCase())});
function setChoice(v){choice=v;visibleMs=0;previous=Date.now();try{localStorage.setItem(KEY,v)}catch{}render();if(v==='yes'&&landing)send(book,'visit')}
const panel=document.createElement('div');panel.className='camille-metrics-panel';const title=document.createElement('strong');title.textContent='Estatísticas anônimas da biblioteca';
const desc=document.createElement('p');desc.textContent='Permita contar acessos, trechos alcançados, favoritos e cliques de download. Sem enviar seu e-mail, diário, marcações ou texto lido. Você pode recusar e continuar lendo.';
const buttons=document.createElement('div');buttons.className='camille-metrics-actions';const yes=document.createElement('button'),no=document.createElement('button'),status=document.createElement('p');
yes.type=no.type='button';yes.textContent='Permitir';no.textContent='Recusar';yes.onclick=()=>setChoice('yes');no.onclick=()=>setChoice('no');status.setAttribute('role','status');buttons.append(yes,no);panel.append(title,desc,buttons,status);
function render(){status.textContent=choice==='yes'?'Permitidas neste navegador.':choice==='no'?'Não permitidas.':'Nenhuma escolha feita.';yes.setAttribute('aria-pressed',String(choice==='yes'));no.setAttribute('aria-pressed',String(choice==='no'))}
const css=document.createElement('style');css.textContent='.camille-metrics-panel{font:13px/1.55 system-ui,sans-serif;color:inherit;padding:12px 0;max-width:460px;margin:auto;text-align:left}.camille-metrics-panel p{margin:6px 0}.camille-metrics-actions{display:flex;gap:8px;flex-wrap:wrap}.camille-metrics-actions button{font:inherit;min-height:40px;padding:8px 12px;border:1px solid currentColor;background:transparent;color:inherit;border-radius:4px;cursor:pointer}.camille-metrics-actions button[aria-pressed=true]{font-weight:bold;outline:2px solid currentColor;outline-offset:2px}.camille-metrics-details{font:12px/1.4 system-ui;text-align:center;margin:14px auto;padding:0 16px;max-width:540px;color:inherit}.camille-metrics-details summary{cursor:pointer;text-decoration:underline;text-underline-offset:3px}.camille-metrics-panel [role=status]{font-size:12px}';document.head.append(css);
const stats=document.getElementById('stats'),existing=document.querySelector('.criatura-privacy-panel');
if(stats)stats.append(panel);else if(existing)existing.append(panel);else{const details=document.createElement('details'),summary=document.createElement('summary');details.className='camille-metrics-details';summary.textContent='Preferências de estatísticas';details.append(summary,panel);const footer=document.querySelector('footer');(footer||document.body).append(details)}
render();if(choice==='yes'&&landing)send(book,'visit');if(reader)setInterval(tick,4000);
window.addEventListener('storage',e=>{if(e.key===KEY){choice=e.newValue;visibleMs=0;render()}});
})();