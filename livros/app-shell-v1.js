(()=>{'use strict';
const root=document.documentElement,isApp=()=>matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches||navigator.standalone===true;
if(!isApp())return;root.setAttribute('data-camille-app','');
const $=id=>document.getElementById(id),home=location.pathname==='/livros/'||location.pathname==='/livros/index.html',profile=location.pathname==='/livros/conta.html',author=location.pathname==='/livros/autora/'||location.pathname==='/livros/autora/index.html',dockPage=home||profile||author,params=new URLSearchParams(location.search);
const paths={library:'/livros/',shelf:'/livros/?estante=1',garden:'/livros/?appjardim=1',profile:'/livros/conta.html'};
const icons={library:'<path d="M3 5h6v14H3zM10 5h6v14h-6zM17 6l3-1 3 13-3 1z"/>',shelf:'<path d="M4 5h6v13H4zM12 5l5-2 4 13-5 2zM3 21h18"/>',garden:'<path d="M12 21v-8M12 13C4 13 4 6 4 4c5 0 8 2 8 7M12 13c0-6 3-8 8-9 0 7-3 9-8 9"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2c0-4 4-6 8-6s8 2 8 6v2"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'};
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>'}
function action(label,fn){const b=document.createElement('button');b.type='button';b.className='camille-app-action';b.textContent=label;b.addEventListener('click',fn);return b}
function link(label,href){const a=document.createElement('a');a.className='camille-app-action';a.href=href;a.textContent=label;return a}
function garden(){const b=document.querySelector('#camilleQuickTools button[aria-label="Meu jardim"]');if(b){b.click();return true}return false}
function rain(){return document.querySelector('#camilleQuickTools button[aria-label="Tema chuva"],#camilleQuickTools button[aria-label="Controles da chuva"]')}
function consume(name){const url=new URL(location.href);if(!url.searchParams.has(name))return;url.searchParams.delete(name);try{history.replaceState(history.state,'',url.href)}catch{}}
function mountDock(){root.setAttribute('data-app-dock','');const nav=document.createElement('nav');nav.id='camilleAppDock';nav.setAttribute('aria-label','Navegação do aplicativo');const selected=profile?'profile':home?(params.get('estante')==='1'?'shelf':'library'):'';
for(const [k,label] of [['library','Biblioteca'],['shelf','Estante'],['garden','Jardim'],['profile','Perfil']]){
 const a=document.createElement('a');a.href=paths[k];a.innerHTML=icon(k)+'<span>'+label+'</span>';if(k===selected)a.setAttribute('aria-current','page');
 if(k==='garden'&&home)a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;if(garden())e.preventDefault()});nav.append(a)
}document.body.append(nav)}
let dialog,tools,offline,offlineList,offlineSummary,refreshId=0;
function updateTheme(){const state=$('camilleAppThemeState');if(state)state.textContent=root.dataset.theme==='dark'?'Escuro':'Claro'}
function makePrefs(){
 if(dialog)return dialog;
 dialog=document.createElement('dialog');dialog.id='camilleAppPrefs';dialog.setAttribute('aria-labelledby','camilleAppPrefsTitle');
 const title=document.createElement('h2');title.id='camilleAppPrefsTitle';title.textContent='Preferências';dialog.append(title);
 function row(title,detail,label,fn){const div=document.createElement('div');div.className='app-pref-row';const p=document.createElement('p');p.textContent=title;const small=document.createElement('small');small.textContent=detail;p.append(small);div.append(p,action(label,fn));dialog.append(div);return small}
 const theme=row('Tema','Claro ou escuro','Alternar',()=>{const b=$('libraryTheme');if(b){b.click();updateTheme()}else feedback('Nem a tecnologia está bem hoje. Tente novamente.')});theme.id='camilleAppThemeState';
 row('Som de chuva','Ative, silencie ou ajuste o volume.','Controles',()=>{const b=rain();if(!b){feedback('Nem a tecnologia está bem hoje. Tente novamente.');return}dialog.close();const current=$('ambientRainControl');if(!current||!current.classList.contains('camille-expanded'))b.click()});
 row('Notificações','Permitir, alterar ou silenciar os recados.','Gerenciar',()=>{const b=$('pushManageApp');if(!b){feedback('Não foi possível abrir os recados agora.');return}dialog.close();b.click()});
 const msg=document.createElement('p');msg.id='camilleAppPrefStatus';msg.setAttribute('role','status');dialog.append(msg);
 const close=action('Fechar',()=>dialog.close());close.classList.add('app-pref-close');dialog.append(close);document.body.append(dialog);return dialog
}
function feedback(t){const e=$('camilleAppPrefStatus');if(e)e.textContent=t}
function openPrefs(){const d=makePrefs();updateTheme();feedback('');if(!d.open&&typeof d.showModal==='function')d.showModal()}
function installTools(){tools=document.createElement('div');tools.className='camille-app-tools';const b=home?action('Preferências',openPrefs):link('Preferências','/livros/?appprefs=1');b.insertAdjacentHTML('afterbegin',icon('settings'));tools.append(b);const main=document.querySelector('main');if(main)main.before(tools);else document.body.prepend(tools)}
const books=[{title:'Criatura',path:'/livros/kindle-criatura.html'},{title:'Por que ainda arde?',path:'/livros/arde-offline.html',arde:true}];
async function saved(book,keys){if(book.arde)return !!(window.ArdeOffline&&await window.ArdeOffline.ready());if(!keys.includes('camille-books-offline-v1'))return false;return !!(await (await caches.open('camille-books-offline-v1')).match(book.path))}
function openSave(book){const item=[...document.querySelectorAll('.shelf-item[data-offline]')].find(el=>el.dataset.offline===book.path);const a=item?.querySelector('.shelf-link');if(!a){location.href='/livros/#obras';return}a.click();const details=$('detailOptions');if(details){details.open=true;$('saveOffline')?.focus({preventScroll:true});details.scrollIntoView({block:'nearest'})}}
async function refreshOffline(){if(!offline||!offline.isConnected)return;const generation=++refreshId;try{
 if(!('caches' in window)){offlineList.textContent='O armazenamento offline não está disponível neste aparelho.';return}const keys=await caches.keys();const states=await Promise.all(books.map(b=>saved(b,keys).catch(()=>false)));if(generation!==refreshId)return;const count=states.filter(Boolean).length;offlineSummary.textContent='Leituras offline'+(count?' · '+count+' salva'+(count===1?'':'s'):'');offlineList.replaceChildren();
 for(let i=0;i<books.length;i++){const b=books[i],row=document.createElement('div'),label=document.createElement('span'),sub=document.createElement('small');label.textContent=b.title;sub.textContent=states[i]?'Salva neste aparelho':'Ainda não salva';label.append(sub);row.className='app-offline-row';row.append(label,states[i]?link('Ler offline',b.path+(b.arde?'?resume=1':'')):action('Salvar',()=>openSave(b)));offlineList.append(row)}
 }catch{if(generation===refreshId)offlineList.textContent='Não consegui conferir as leituras salvas. Tente novamente.'}}
function mountOffline(){offline=document.createElement('section');offline.id='camilleAppOffline';const d=document.createElement('details');offlineSummary=document.createElement('summary');offlineSummary.textContent='Leituras offline';offlineList=document.createElement('div');offlineList.textContent='Conferindo leituras salvas…';d.append(offlineSummary,offlineList);offline.append(d);tools.after(offline);d.open=params.get('estante')==='1'||!navigator.onLine;d.addEventListener('toggle',()=>{if(d.open)refreshOffline()});refreshOffline();document.addEventListener('close',()=>refreshOffline(),true);window.addEventListener('pageshow',refreshOffline);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshOffline()})}
function mountConnection(){const p=document.createElement('p');p.id='camilleAppConnection';p.setAttribute('role','status');p.textContent='A internet foi embora. Mais uma ausência para a coleção.';const a=document.createElement('a');a.href='/livros/?estante=1';a.textContent=' Veja suas leituras salvas.';p.append(a);tools.after(p);const sync=()=>{p.hidden=navigator.onLine;if(!navigator.onLine&&offline)offline.querySelector('details').open=true};window.addEventListener('online',sync);window.addEventListener('offline',sync);sync()}
function readerReturn(){
 // Already visible library links on book landing and gate pages are preserved.
 const bar=document.querySelector('.reader-bar');if(bar&&!bar.querySelector('a[href="/livros/"]')){const a=link('‹ Biblioteca','/livros/');a.className='camille-app-return';bar.querySelector('a')?.after(a);return}
 const gate=$('gate');if(gate&&!gate.querySelector('a[href="/livros/"]')){const a=link('‹ Biblioteca','/livros/');a.className='camille-app-return';gate.prepend(a)}
 // Dynamic reader bars can be mounted after the release gate is checked.
 const reader=$('reader');if(reader){const add=()=>{const b=reader.querySelector('.reader-bar,.reader-toolbar,.reader-header,header');if(b&&!b.querySelector('a[href="/livros/"]')){const a=link('‹ Biblioteca','/livros/');a.className='camille-app-return';b.prepend(a)}return !!b};if(!add()){const observer=new MutationObserver(()=>{if(add())observer.disconnect()});observer.observe(reader,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),15000)}}
}
function init(){if(dockPage){mountDock();installTools();mountConnection();if(home)mountOffline()}else readerReturn();
 if(home&&(params.get('appjardim')==='1'||params.get('appprefs')==='1')){
  const open=()=>{const existing=document.querySelector('dialog[open]');if(existing){existing.addEventListener('close',open,{once:true});return}if(params.get('appjardim')==='1'){if(garden())consume('appjardim')}else{openPrefs();consume('appprefs')}};
  if(document.readyState==='complete')setTimeout(open,0);else window.addEventListener('load',()=>setTimeout(open,0),{once:true})
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();