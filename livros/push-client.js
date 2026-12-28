(() => {
'use strict';
const $=id=>document.getElementById(id),bell=$('openRelease'),title=$('bellTitle'),hint=$('bellHint'),dialog=$('releaseDialog'),support=$('pushSupport'),feedback=$('pushFeedback'),disable=$('pushDisable');
if(!bell||!dialog||!title||!hint)return;
const endpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-web-push',apikey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J',TOKEN='camille-push-guest-device-v1';
const STATE='camille-bell-on-v1',FREQ='camille-bell-frequency-v1',TARGET=15;const enable=$('pushEnable'),increase=$('pushIncrease'),manage=$('pushManageApp');const isApp=()=>window.matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches||navigator.standalone===true;if(isApp())document.documentElement.setAttribute('data-camille-app','');
let registration,sub,user,authSession,guestMode=true,ownerProblem=false,active=false,busy=false,checking=null,frequency=10;try{const saved=Number(localStorage.getItem(FREQ));if([4,10,15].includes(saved))frequency=saved}catch{}
const available=()=>window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
function cached(){try{return available()&&Notification.permission==='granted'&&localStorage.getItem(STATE)==='1'}catch{return false}}
function paint(on,remember=true){
 active=!!on;bell.toggleAttribute('data-active',active);title.textContent=active?'Recados ativados':'Receber recados';hint.textContent=active?'Até '+frequency+' por dia. Toque para ajustar.':'Até 15 por dia, mesmo fora do site.';bell.setAttribute('aria-label',active?'Recados ativados. Até '+frequency+' por dia. Toque para ajustar.':'Receber recados diários, até 15 por dia, mesmo fora do site.');
 if(remember)try{if(active){localStorage.setItem(STATE,'1');localStorage.setItem(FREQ,String(frequency))}else{localStorage.removeItem(STATE);localStorage.removeItem(FREQ)}}catch{}
}
paint(cached(),false);
function setBusy(on){busy=on;bell.disabled=on;disable.disabled=on;if(increase)increase.disabled=on;if(enable)enable.disabled=on;if(manage)manage.disabled=on;if(on)bell.setAttribute('aria-busy','true');else bell.removeAttribute('aria-busy')}
function closePanel(){if(dialog.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')}bell.setAttribute('aria-expanded','false')}
function showPanel(text,canDisable=false,detail='',canEnable=false){
 support.textContent=text;feedback.textContent=detail;disable.hidden=!canDisable;if(increase)increase.hidden=!(canDisable&&active&&frequency<TARGET&&!ownerProblem);if(enable)enable.hidden=!canEnable;
 if(!dialog.open){try{if(isApp()&&!$('appWelcome')?.open&&typeof dialog.showModal==='function')dialog.showModal();else if(typeof dialog.show==='function')dialog.show();else dialog.setAttribute('open','')}catch{dialog.setAttribute('open','')}}
 bell.setAttribute('aria-expanded','true');
}
function preferences(){if(active)showPanel('Recados ativados. Até '+frequency+' por dia.',true,frequency<TARGET?'Se quiser, você pode aumentar para até 15 por dia.':'Você pode silenciar os recados quando quiser.');else showPanel('Notificações desativadas.',false,'Permita recados literários, até 15 por dia.',true)}
function guestToken(create=false){try{let x=localStorage.getItem(TOKEN);if(/^[a-f0-9]{64}$/.test(x||''))return x;if(!create)return null;x=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(TOKEN,x);return x}catch{return null}}
async function session(){try{if(authSession?.access_token&&Number(authSession.expires_at||0)>Date.now()/1000+30)return authSession;const c=await window.ReaderData.client();const {data,error}=await c.auth.getSession();authSession=error?null:data.session;return authSession}catch{return null}}
async function resolveOwner(){
 ownerProblem=false;user=null;const known=window.ReaderData?.cachedUser?.();
 if(known&&!(sub&&guestToken())){const s=await session();user=s?.user?.email_confirmed_at?s.user:null}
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
function keyBytes(key){const a=atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4));return Uint8Array.from(a,c=>c.charCodeAt(0))}
async function status(){
 registration=await navigator.serviceWorker.getRegistration('/livros/');sub=registration?await registration.pushManager.getSubscription():null;
 if(!sub){ownerProblem=false;return null}
 await resolveOwner();
 if(ownerProblem)throw Error('Este sininho pertence a outra sessão.');
 try{return await api('status',{endpoint:sub.endpoint})}catch(err){if(err.code==='device_owner')ownerProblem=true;throw err}
}
function verifyInBackground(){
 if(busy||checking||!available()||Notification.permission!=='granted')return;
 checking=(async()=>{try{const d=await status();if([4,10,15].includes(d?.frequency))frequency=d.frequency;paint(d?.enabled===true&&d?.daily===true)}catch{/* Keep the last confirmed state during a transient network error. */}})().finally(()=>{checking=null});
}
function stopLocalFallback(){try{localStorage.setItem('camille-release-notice-v1',JSON.stringify({enabled:false,seen:[]}))}catch{}}
async function activate(raise=false){
 if(busy)return;closePanel();setBusy(true);title.textContent='Ativando…';let created=false;
 try{
  if(!available()){showPanel('Avisos indisponíveis neste navegador.',false,'Abra no Chrome ou na biblioteca instalada no iPhone.');return}
  // Permission is requested directly by the reader's explicit click, not by visits or page loads.
  if(Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted'){showPanel('Sininho desativado.',false,'Você pode permitir os recados quando quiser.');return}}
  if(Notification.permission!=='granted'){showPanel('Notificações bloqueadas.',false,'Permita os avisos nas configurações do navegador.');return}
  if(checking)await checking;
  // Preserve previous authorizations. An existing daily subscription is never duplicated or silently increased.
  const d=await status();
  if(d?.enabled&&d?.daily){if([4,10,15].includes(d.frequency))frequency=d.frequency;paint(true);if(!raise||frequency>=TARGET){document.dispatchEvent(new CustomEvent('library-recados-action',{detail:{kind:'already'}}));if(raise||!$('appWelcome')?.open)preferences();return}}
  await ready();sub=await registration.pushManager.getSubscription();await resolveOwner();if(ownerProblem)throw Error('Este sininho pertence a outra sessão.');
  if(guestMode&&!guestToken(true))throw Error('Não foi possível guardar as preferências neste aparelho.');
  if(!sub){const k=await api('key');sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(k.publicKey)});created=true}
  const j=sub.toJSON();await api('subscribe',{endpoint:sub.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,news:d?.news===true,days:guestMode?0:(d?.days??0),daily:true,frequency:TARGET});
  frequency=TARGET;stopLocalFallback();paint(true);document.dispatchEvent(new CustomEvent('library-recados-action',{detail:{kind:'on'}}));if(raise)preferences();
 }catch(err){if(created&&sub){try{await sub.unsubscribe()}catch{}sub=null}if(err.code==='device_owner')ownerProblem=true;showPanel(err.message||'Não foi possível ativar os recados.',active||(ownerProblem&&!!sub))}
 finally{setBusy(false);paint(active,false)}
}
async function silence(){
 if(busy)return;setBusy(true);feedback.textContent='';
 try{
  if(checking)await checking;
  if(!sub){try{await status()}catch{/* Local unsubscribe remains available for a subscription from another session. */}}
  let serverError=false;if(sub){
   try{if(!ownerProblem)await api('disable',{endpoint:sub.endpoint});else serverError=true}catch{serverError=true}
   const ok=await sub.unsubscribe();if(!ok&&serverError)throw Error('Não foi possível silenciar. Verifique a permissão no navegador.');
  }
  sub=null;ownerProblem=false;try{localStorage.removeItem(TOKEN)}catch{}stopLocalFallback();paint(false);closePanel();document.dispatchEvent(new CustomEvent('library-recados-action',{detail:{kind:'off'}}));
 }catch(err){feedback.textContent=err.message||'Tente novamente.'}finally{setBusy(false)}
}
bell.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();if(busy)return;if(dialog.open){closePanel();return}if(active){preferences();return}activate()},true);
if(enable)enable.addEventListener('click',()=>activate());if(increase)increase.addEventListener('click',()=>activate(true));if(manage)manage.addEventListener('click',()=>{if(busy)return;const help=$('libraryHelp');if(help?.open)help.close();preferences()});
disable.addEventListener('click',silence);
const focusReturn=()=>{const target=isApp()?$('libraryHelpOpen'):bell;target?.focus({preventScroll:true})};$('closeRelease').addEventListener('click',()=>{closePanel();focusReturn()});
dialog.addEventListener('close',()=>bell.setAttribute('aria-expanded','false'));
document.addEventListener('pointerdown',e=>{if(dialog.open&&!dialog.contains(e.target)&&!bell.contains(e.target))closePanel()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog.open){closePanel();focusReturn()}});
window.addEventListener('pagehide',closePanel);
window.addEventListener('pageshow',e=>{if(e.persisted)closePanel()});
// Verify the existing subscription after initial rendering, without requesting permission or subscribing.
const later=()=>{if(available()&&Notification.permission==='granted'){if('requestIdleCallback'in window)window.requestIdleCallback(verifyInBackground,{timeout:1800});else setTimeout(verifyInBackground,500)}};
if(document.readyState==='complete')later();else window.addEventListener('load',later,{once:true});
const u=new URL(location.href),navType=performance.getEntriesByType?.('navigation')?.[0]?.type||'navigate',intent=window.__camillePushLinkIntent||u.searchParams.get('avisos')||'';
delete window.__camillePushLinkIntent;
if(u.searchParams.has('avisos')){u.searchParams.delete('avisos');try{history.replaceState(history.state,'',u.pathname+u.search+u.hash)}catch{}}
if(navType==='navigate'&&intent==='manual'){const show=()=>{if(isApp())preferences();else bell.scrollIntoView({block:'center',behavior:'instant'})};if(document.readyState==='complete')requestAnimationFrame(show);else window.addEventListener('load',show,{once:true})}
})();
