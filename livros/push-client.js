(() => {
'use strict';
const $=id=>document.getElementById(id);
const dialog=$('releaseDialog'),options=$('pushOptions'),support=$('pushSupport'),feedback=$('pushFeedback'),save=$('pushSave'),disable=$('pushDisable'),account=$('pushAccount'),news=$('pushNews'),days=$('pushDays'),fallback=$('pushFallback'),reminders=$('pushReminders'),daily=$('pushDaily'),intro=$('pushIntro'),consent=$('pushConsent'),later=$('pushLater'),test=$('pushTest'),receipt=$('pushReceipt');
if(!dialog||!options)return;
const endpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-web-push',apikey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J',TOKEN='camille-push-guest-device-v1';
let registration,sub,user,loading=false,registered=false,guestMode=true,ownerProblem=false,storedDaily=false,storedFrequency=4;
const managing=()=>dialog.hasAttribute('data-manage');
const available=()=>window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const note=s=>feedback.textContent=s;
function busy(v){loading=v;save.disabled=v;disable.disabled=v;if(test)test.disabled=v}
function guestToken(create=false){try{let x=localStorage.getItem(TOKEN);if(/^[a-f0-9]{64}$/.test(x||''))return x;if(!create)return null;x=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(TOKEN,x);return x}catch{return null}}
async function session(){try{const c=await window.ReaderData.client();const {data,error}=await c.auth.getSession();return error?null:data.session}catch{return null}}
async function api(action,payload={}){
 const headers={'Content-Type':'application/json','apikey':apikey};let body={action,...payload};
 if(guestMode){body.action='guest-'+action;if(action!=='key'){const token=guestToken(action==='subscribe');if(!token)throw Error('Não foi possível identificar este aparelho. Desative os avisos e ative novamente.');body.guestToken=token}}
 else {const s=await session();if(!s?.access_token)throw Error('Entre novamente para configurar lembretes da conta.');headers.Authorization='Bearer '+s.access_token}
 const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body),cache:'no-store'}),d=await r.json();
 if(!r.ok){const err=Error(d.error==='login'?'Confirme seu e-mail e entre novamente.':d.error==='device_owner'?'Este cadastro de avisos pertence a outra sessão. Desative os avisos neste aparelho e ative novamente.':d.error==='limit'?'Muitas inscrições neste momento. Tente novamente mais tarde.':'Não foi possível salvar os avisos. Tente novamente.');err.code=d.error;throw err}return d
}
async function ready(){registration=await navigator.serviceWorker.getRegistration('/livros/');if(!registration)registration=await navigator.serviceWorker.register('/livros/sw.js',{scope:'/livros/'});if(!registration.active){registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('A instalação ainda está preparando os avisos. Tente novamente.')),12000))])}return registration}
function update(){
 options.hidden=ownerProblem||Notification.permission==='denied';account.hidden=!!user;disable.hidden=!sub;
 const literary=!!daily?.checked,active=registered&&storedDaily&&storedFrequency===10,manage=managing();
 reminders.hidden=guestMode||literary;days.disabled=guestMode||literary;if(guestMode||literary)days.value='0';
 save.hidden=!manage&&active;save.textContent=manage?'Salvar preferências':'Quero receber';
 if(intro)intro.hidden=active&&!manage;if(consent)consent.hidden=active&&!manage;
 if(later)later.textContent=active?'Fechar':'Agora não';fallback.hidden=registered;
 if(test)test.hidden=!registered||Notification.permission!=='granted';if(receipt)receipt.hidden=!registered
}
daily?.addEventListener('change',update);
dialog.addEventListener('push-manage',()=>{if(!loading&&available()&&!options.hidden)update()});
async function readReceipt(){
 if(!receipt)return;receipt.textContent='';
 try{const cache=await caches.open('camille-push-diagnostics-v1'),hit=await cache.match('/livros/.push-receipt-v1');if(!hit){receipt.textContent='Ainda não há registro local de entrega após esta atualização.';return}const r=await hit.json(),date=new Date(r.at);if(!Number.isFinite(date.getTime()))return;const when=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(date);receipt.textContent=(r.state==='display-requested'?'Último recado recebido pelo navegador: ':r.state==='display-failed'?'Falha ao exibir recado recebido: ':'Recado recebido em formato inválido: ')+when+'.'}catch{}
}
test?.addEventListener('click',async()=>{
 if(loading||!registered)return;busy(true);note('');
 try{
  if(Notification.permission!=='granted')throw Error('A permissão de notificações está bloqueada.');
  await ready();await registration.showNotification('Biblioteca Camille Martins',{body:'Teste do aparelho. Até a literatura precisa confirmar presença.',icon:'/livros/icon-192.png',tag:'camille-local-test',data:{url:'/livros/'}});
  note('Teste solicitado. Confira a barra de notificações. Se não aparecer, verifique as notificações do navegador nas configurações do aparelho.');
 }catch(err){note(err.message||'O navegador não conseguiu mostrar a notificação.')}finally{busy(false);await readReceipt()}
});
async function refresh(){if(loading)return;busy(true);note('');if(test)test.hidden=true;if(receipt){receipt.hidden=true;receipt.textContent=''};registered=false;user=null;sub=null;ownerProblem=false;storedDaily=false;storedFrequency=4;options.hidden=true;account.hidden=true;disable.hidden=true;
 try{if(!available()){support.textContent='Este navegador não oferece push neste formato. No iPhone, adicione a biblioteca à tela inicial e abra por lá. Você ainda pode acompanhar pelo RSS.';return}
 await ready();registration.update().catch(()=>{});sub=await registration.pushManager.getSubscription();const s=await session();user=s?.user?.email_confirmed_at?s.user:null;
 if(!sub&&user){try{localStorage.removeItem(TOKEN)}catch{}}guestMode=!user||!!(sub&&guestToken());
 if(Notification.permission==='denied'){support.textContent='A permissão está bloqueada no navegador. Você pode alterá-la nas configurações de notificações do aparelho.';update();return}
 if(sub){
   if(guestMode&&!guestToken()){ownerProblem=true;support.textContent='Este aparelho já tem uma inscrição. Desative os avisos e ative novamente para receber novidades sem conta.';update();return}
   try{const d=await api('status',{endpoint:sub.endpoint});registered=d.enabled;news.checked=d.news;days.value=String(d.days);storedDaily=d.daily===true;storedFrequency=d.frequency===10?10:4;if(daily)daily.checked=storedDaily}catch(err){if(err.code==='device_owner'){ownerProblem=true;support.textContent=err.message;update();return}throw err}
 }else{news.checked=false;days.value='0';if(daily)daily.checked=false}
 support.textContent=registered&&storedDaily&&storedFrequency===10?'Recados ativados neste aparelho.':registered&&storedDaily?'Se quiser receber a nova frequência, confirme abaixo.':'';update();if(registered)await readReceipt()
 }catch(err){support.textContent=err.message||'Não foi possível verificar os avisos.';disable.hidden=!sub}finally{busy(false)}}
function keyBytes(key){const a=atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4));return Uint8Array.from(a,c=>c.charCodeAt(0))}
async function unsubscribe(){if(!sub)return;let serverError=false;try{if(!ownerProblem)await api('disable',{endpoint:sub.endpoint});else serverError=true}catch{serverError=true}const ok=await sub.unsubscribe();if(!ok&&serverError)throw Error('Não foi possível desativar agora. Bloqueie a permissão nas configurações.');sub=null;registered=false;ownerProblem=false;storedDaily=false;storedFrequency=4;if(daily)daily.checked=false;try{localStorage.removeItem(TOKEN)}catch{}guestMode=!user;update();support.textContent='Avisos desativados neste aparelho.';note(serverError?'Permissão removida neste aparelho. O servidor descartará o endereço expirado.':'Por aqui, silêncio.');}
save.addEventListener('click',async()=>{if(loading||ownerProblem)return;const manage=managing();if(!manage&&daily)daily.checked=true;const nextDaily=!!daily?.checked,nextFrequency=manage&&storedDaily?storedFrequency:10;busy(true);note('');let created=false;try{
 if(!daily?.checked&&!news.checked&&(guestMode||!Number(days.value))){if(sub)await unsubscribe();else note('Nenhum aviso foi ativado.');return}
 if(Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted'){note('Sem autorização, sem avisos. Tudo bem.');return}}
 if(Notification.permission!=='granted')throw Error('Ative a permissão de notificações no navegador.');
 if(guestMode&&!guestToken(true))throw Error('O navegador não permite guardar as preferências deste aparelho.');
 await ready();if(!sub){const k=await api('key');sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(k.publicKey)});created=true}
 const j=sub.toJSON();await api('subscribe',{endpoint:sub.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,news:news.checked,days:guestMode||daily?.checked?0:Number(days.value),...(daily?{daily:nextDaily}:{}),...(nextDaily?{frequency:nextFrequency}:{})});
 registered=true;storedDaily=nextDaily;storedFrequency=nextFrequency;rememberInvite();try{localStorage.setItem('camille-release-notice-v1',JSON.stringify({enabled:false,seen:[]}))}catch{}
 support.textContent=storedDaily?'Recados ativados neste aparelho.':'Avisos ativados neste aparelho.';note('Pronto. A literatura agora pode encontrar você.');if(!manage)dialog.removeAttribute('data-manage');update();await readReceipt();
 }catch(err){if(created&&sub){try{await sub.unsubscribe()}catch{}sub=null;registered=false;update()}note(err.message||'Não foi possível ativar os avisos.')}finally{busy(false)}});
disable.addEventListener('click',async()=>{if(loading)return;busy(true);note('');try{await unsubscribe()}catch(err){note(err.message)}finally{busy(false)}});
const INVITE='camille-literary-push-invite-seen-v2';
function rememberInvite(){try{localStorage.setItem(INVITE,'1')}catch{}try{sessionStorage.setItem(INVITE,'1')}catch{}}
function alreadyInvited(){try{return !!(localStorage.getItem(INVITE)||sessionStorage.getItem(INVITE))}catch{return true}}
$('openRelease').addEventListener('click',()=>{if(dialog.open&&dialog.hasAttribute('data-auto-invite')){dialog.close();dialog.removeAttribute('data-auto-invite')}},true);
$('openRelease').addEventListener('click',()=>{rememberInvite();refresh()});
$('topPushInvite')?.addEventListener('click',()=>$('openRelease').click());
dialog.addEventListener('close',()=>{rememberInvite();dialog.removeAttribute('data-auto-invite')});
const inviteUrl=new URL(location.href),navType=performance.getEntriesByType?.('navigation')?.[0]?.type||'navigate';
const linkIntent=window.__camillePushLinkIntent||inviteUrl.searchParams.get('avisos')||'';
delete window.__camillePushLinkIntent;
if(inviteUrl.searchParams.has('avisos')){
 inviteUrl.searchParams.delete('avisos');
 try{history.replaceState(history.state,'',inviteUrl.pathname+inviteUrl.search+inviteUrl.hash)}catch{}
}
// A restored or refreshed page is never a new invitation.
function hideOnExit(){if(dialog.open){rememberInvite();dialog.close()}}
window.addEventListener('pagehide',hideOnExit);
window.addEventListener('pageshow',e=>{if(e.persisted)hideOnExit()});
if(navType==='reload'||navType==='back_forward'){rememberInvite()}
else if(linkIntent==='manual'){rememberInvite();requestAnimationFrame(()=>$('openRelease').click())}
else if(daily&&!alreadyInvited())setTimeout(()=>{
 if(!available()||Notification.permission!=='default'||!navigator.onLine||document.visibilityState!=='visible'||document.querySelector('dialog[open]')||document.activeElement?.matches('input,textarea,select,[contenteditable="true"]'))return;
 if(alreadyInvited())return;rememberInvite();
 if(typeof dialog.show==='function'){const previous=document.activeElement;dialog.setAttribute('data-auto-invite','');dialog.show();if(previous instanceof HTMLElement&&previous!==document.body)previous.focus({preventScroll:true});refresh()}
 else $('openRelease').click();
},3500);
})();