(() => {
'use strict';
const $=id=>document.getElementById(id),bell=$('openRelease'),dialog=$('releaseDialog'),more=$('pushMore'),options=$('pushOptions'),advanced=$('pushAdvanced'),support=$('pushSupport'),feedback=$('pushFeedback'),save=$('pushSave'),saveAdvanced=$('pushSaveAdvanced'),disable=$('pushDisable'),account=$('pushAccount'),news=$('pushNews'),days=$('pushDays'),fallback=$('pushFallback'),reminders=$('pushReminders'),daily=$('pushDaily'),intro=$('pushIntro'),test=$('pushTest'),receipt=$('pushReceipt');
if(!bell||!dialog||!more||!saveAdvanced)return;
const endpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-web-push',apikey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J',TOKEN='camille-push-guest-device-v1';
const BELL_STATE='camille-bell-on-v1';
let registration,sub,user,authSession,loading=false,registered=false,guestMode=true,ownerProblem=false,storedDaily=false,storedFrequency=4;
const available=()=>window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const note=s=>feedback.textContent=s;
function busy(v){loading=v;for(const b of [save,saveAdvanced,disable,test])b.disabled=v}
function markBell(on,remember=true){bell.toggleAttribute('data-active',!!on);if(remember){try{if(on)localStorage.setItem(BELL_STATE,'1');else localStorage.removeItem(BELL_STATE)}catch{}}}
function cachedBell(){try{return available()&&Notification.permission==='granted'&&localStorage.getItem(BELL_STATE)==='1'}catch{return false}}
markBell(cachedBell(),false);
function guestToken(create=false){try{let x=localStorage.getItem(TOKEN);if(/^[a-f0-9]{64}$/.test(x||''))return x;if(!create)return null;x=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(TOKEN,x);return x}catch{return null}}
async function session(){try{if(authSession?.access_token&&Number(authSession.expires_at||0)>Date.now()/1000+30)return authSession;const c=await window.ReaderData.client();const {data,error}=await c.auth.getSession();authSession=error?null:data.session;return authSession}catch{return null}}
async function resolveOwner(){
 user=null;
 const knownUser=window.ReaderData?.cachedUser?.();
 if(knownUser&&!(sub&&guestToken())){const s=await session();user=s?.user?.email_confirmed_at?s.user:null}
 if(!sub&&user){try{localStorage.removeItem(TOKEN)}catch{}}
 guestMode=!user||!!(sub&&guestToken());
 if(sub&&guestMode&&!guestToken())ownerProblem=true;
}
async function api(action,payload={}){
 const headers={'Content-Type':'application/json','apikey':apikey};let body={action,...payload};
 if(guestMode){body.action='guest-'+action;if(action!=='key'){const token=guestToken(action==='subscribe');if(!token)throw Error('Não foi possível identificar este aparelho.');body.guestToken=token}}
 else{const s=await session();if(!s?.access_token)throw Error('Entre novamente na sua conta.');headers.Authorization='Bearer '+s.access_token}
 const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'}),d=await r.json();
 if(!r.ok){const err=Error(d.error==='login'?'Entre novamente na sua conta.':d.error==='device_owner'?'Este sininho pertence a outra sessão.':d.error==='limit'?'Muitas inscrições. Tente mais tarde.':'Não foi possível salvar os recados. Tente novamente.');err.code=d.error;throw err}return d
}
async function ready(){registration=await navigator.serviceWorker.getRegistration('/livros/');if(!registration)registration=await navigator.serviceWorker.register('/livros/sw.js',{scope:'/livros/'});if(!registration.active){registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Os avisos ainda estão sendo preparados. Tente novamente.')),12000))])}return registration}
function update(remember=true){
 const supported=available(),permitted=supported&&Notification.permission!=='denied',active=registered&&storedDaily;
 intro.hidden=active;options.hidden=!permitted||ownerProblem||active;advanced.hidden=!permitted||ownerProblem;
 disable.hidden=!sub;account.hidden=!!user;reminders.hidden=guestMode;days.disabled=guestMode;
 fallback.hidden=registered;test.hidden=!registered||!supported||Notification.permission!=='granted';receipt.hidden=!registered;
 markBell(active,remember);
}
async function readReceipt(){
 receipt.textContent='';if(!registered)return;
 try{const cache=await caches.open('camille-push-diagnostics-v1'),hit=await cache.match('/livros/.push-receipt-v1');if(!hit){receipt.textContent='Ainda sem registro local de entrega.';return}const r=await hit.json(),date=new Date(r.at);if(!Number.isFinite(date.getTime()))return;const when=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(date);receipt.textContent=(r.state==='display-requested'?'Último recado recebido pelo navegador: ':r.state==='display-failed'?'Falha ao exibir: ':'Recado inválido: ')+when+'.'}catch{}
}
more.addEventListener('toggle',()=>{if(more.open&&registered)readReceipt()});
test.addEventListener('click',async()=>{
 if(loading||!registered)return;busy(true);note('');
 try{if(Notification.permission!=='granted')throw Error('A permissão está bloqueada.');await ready();await registration.showNotification('Biblioteca Camille Martins',{body:'Teste do aparelho. Até a literatura precisa confirmar presença.',icon:'/livros/icon-192.png',tag:'camille-local-test',data:{url:'/livros/'}});note('Teste solicitado. Confira a barra de notificações.')}
 catch(err){note(err.message||'Não foi possível exibir o teste.')}finally{busy(false);if(more.open)readReceipt()}
});
function reset(){registered=false;user=null;authSession=null;sub=null;ownerProblem=false;storedDaily=false;storedFrequency=4;daily.checked=false;news.checked=false;days.value='0';note('');receipt.textContent='';support.textContent=''}
async function refresh(){
 if(loading)return;reset();
 if(!available()){support.textContent='Este navegador não oferece avisos. Abra no Chrome ou, no iPhone, na biblioteca instalada.';update();return}
 if(Notification.permission==='default'){update();return}
 if(Notification.permission==='denied'){support.textContent='Avisos bloqueados nas configurações do navegador.';update();return}
 const cached=cachedBell();intro.hidden=cached;options.hidden=true;advanced.hidden=true;disable.hidden=true;test.hidden=true;receipt.hidden=true;support.textContent=cached?'Recados ativados.':'Verificando sininho…';busy(true);
 try{
  registration=await navigator.serviceWorker.getRegistration('/livros/');sub=registration?await registration.pushManager.getSubscription():null;
  if(!sub){support.textContent='';update();return}
  await resolveOwner();
  if(ownerProblem){support.textContent='Este sininho pertence a outra sessão. Você pode silenciá-lo neste aparelho.';update(false);return}
  const d=await api('status',{endpoint:sub.endpoint});registered=d.enabled;storedDaily=d.daily===true;storedFrequency=d.frequency===10?10:4;daily.checked=storedDaily;news.checked=!!d.news;days.value=String(d.days||0);
  support.textContent=registered?(storedDaily?'Recados ativados.':'Avisos ativados.'):'';
  update();if(more.open&&registered)readReceipt();
 }catch(err){if(err.code==='device_owner')ownerProblem=true;support.textContent=err.message||'Não foi possível verificar o sininho.';disable.hidden=!sub;advanced.hidden=true;options.hidden=true;intro.hidden=cached;markBell(cached,false)}
 finally{busy(false)}
}
function keyBytes(key){const a=atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4));return Uint8Array.from(a,c=>c.charCodeAt(0))}
async function unsubscribe(){
 if(!sub){registration=await navigator.serviceWorker.getRegistration('/livros/');sub=registration?await registration.pushManager.getSubscription():null}
 if(!sub){reset();update();return}
 let serverError=false;try{if(!ownerProblem)await api('disable',{endpoint:sub.endpoint});else serverError=true}catch{serverError=true}
 const ok=await sub.unsubscribe();if(!ok&&serverError)throw Error('Não foi possível silenciar. Bloqueie a permissão no navegador.');
 reset();try{localStorage.removeItem(TOKEN)}catch{}guestMode=!user;update();support.textContent='Sininho silenciado.';if(serverError)note('Avisos desativados neste aparelho.');
}
async function savePrefs(manage=false){
 if(loading||ownerProblem||!available())return;busy(true);note('');let created=false;
 try{
  // Request browser permission immediately in response to the reader's click.
  const nextDaily=manage?daily.checked:true,nextNews=news.checked,nextDays=Number(days.value)||0;
  if(!nextDaily&&!nextNews&&!nextDays){await unsubscribe();return}
  if(Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted'){note('Tudo bem. O sininho fica em silêncio.');return}}
  if(Notification.permission!=='granted')throw Error('Permissão bloqueada no navegador.');
  await ready();sub=await registration.pushManager.getSubscription();await resolveOwner();if(ownerProblem)throw Error('Este sininho pertence a outra sessão. Silencie e tente novamente.');
  if(guestMode&&!guestToken(true))throw Error('Não foi possível guardar as preferências neste aparelho.');
  if(!sub){const k=await api('key');sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(k.publicKey)});created=true}
  const frequency=manage&&storedDaily?storedFrequency:10,j=sub.toJSON();
  await api('subscribe',{endpoint:sub.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,news:nextNews,days:guestMode?0:nextDays,daily:nextDaily,...(nextDaily?{frequency}:{})});
  registered=true;storedDaily=nextDaily;storedFrequency=frequency;daily.checked=nextDaily;try{localStorage.setItem('camille-release-notice-v1',JSON.stringify({enabled:false,seen:[]}))}catch{}
  support.textContent=storedDaily?'Recados ativados.':'Avisos ativados.';update();if(!manage)more.open=false;
 }catch(err){if(created&&sub){try{await sub.unsubscribe()}catch{}sub=null;registered=false}note(err.message||'Não foi possível ativar o sininho.');update(false)}
 finally{busy(false)}
}
save.addEventListener('click',()=>savePrefs(false));saveAdvanced.addEventListener('click',()=>savePrefs(true));
disable.addEventListener('click',async()=>{if(loading)return;busy(true);note('');try{await unsubscribe()}catch(err){note(err.message)}finally{busy(false)}});
function closePanel(){if(dialog.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')}bell.setAttribute('aria-expanded','false');more.open=false}
function openPanel(){if(dialog.open)return;try{if(typeof dialog.show==='function')dialog.show();else dialog.setAttribute('open','')}catch{dialog.setAttribute('open','')}bell.setAttribute('aria-expanded','true');dialog.dispatchEvent(new Event('push-open'));refresh()}
bell.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(dialog.open)closePanel();else openPanel()},true);
$('closeRelease').addEventListener('click',()=>{closePanel();bell.focus({preventScroll:true})});
dialog.addEventListener('close',()=>{bell.setAttribute('aria-expanded','false');more.open=false});
document.addEventListener('pointerdown',e=>{if(dialog.open&&!dialog.contains(e.target)&&!bell.contains(e.target))closePanel()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.open){closePanel();bell.focus({preventScroll:true})}});
window.addEventListener('pagehide',closePanel);
window.addEventListener('pageshow',e=>{if(e.persisted)closePanel()});
// Only an intentionally followed link may open the bell. A refresh never prompts again.
const u=new URL(location.href),navType=performance.getEntriesByType?.('navigation')?.[0]?.type||'navigate',intent=window.__camillePushLinkIntent||u.searchParams.get('avisos')||'';
delete window.__camillePushLinkIntent;
if(u.searchParams.has('avisos')){u.searchParams.delete('avisos');try{history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch{}}
if(navType==='navigate'&&intent==='manual'){const show=()=>{bell.scrollIntoView({block:'center',behavior:'instant'});openPanel()};if(document.readyState==='complete')requestAnimationFrame(show);else window.addEventListener('load',show,{once:true})}
// No server request, permission prompt or dialog runs on ordinary startup.
})();
