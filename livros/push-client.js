(() => {
'use strict';
const $=id=>document.getElementById(id);
const dialog=$('releaseDialog'),options=$('pushOptions'),support=$('pushSupport'),feedback=$('pushFeedback'),save=$('pushSave'),disable=$('pushDisable'),account=$('pushAccount'),news=$('pushNews'),days=$('pushDays'),fallback=$('pushFallback');
if(!dialog||!options)return;
const endpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-web-push',apikey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
let registration,sub,user,loading=false,registered=false;
const available=()=>window.isSecureContext&&'serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const note=s=>feedback.textContent=s;
function busy(v){loading=v;save.disabled=v;disable.disabled=v}
async function session(){const c=await window.ReaderData.client();const {data,error}=await c.auth.getSession();if(error)throw Error('Entre novamente na sua conta.');return data.session}
async function api(action,payload={}){const s=await session();if(!s?.access_token)throw Error('Entre na sua conta para configurar avisos.');const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','apikey':apikey,Authorization:'Bearer '+s.access_token},body:JSON.stringify({action,...payload}),cache:'no-store'});const d=await r.json();if(!r.ok){const err=Error(d.error==='login'?'Confirme seu e-mail e entre novamente.':d.error==='device_owner'?'Este aparelho está vinculado a outra conta. Desative os avisos antes de ativar novamente.':d.error==='limit'?'Limite de aparelhos atingido. Desative um aparelho antigo.':'Não foi possível salvar os avisos. Tente novamente.');err.code=d.error;throw err}return d}
async function ready(){registration=await navigator.serviceWorker.getRegistration('/livros/');if(!registration)registration=await navigator.serviceWorker.register('/livros/sw.js',{scope:'/livros/'});if(!registration.active){registration=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('A instalação ainda está preparando os avisos. Tente novamente.')),12000))])}return registration}
function update(){options.hidden=!user;account.hidden=!!user;disable.hidden=!sub;save.textContent=registered?'Salvar preferências':'Ativar avisos neste aparelho';fallback.hidden=registered}
async function refresh(){if(loading)return;busy(true);note('');registered=false;user=null;sub=null;options.hidden=true;account.hidden=true;disable.hidden=true;
 try{if(!available()){support.textContent='Este navegador não oferece push neste formato. No iPhone, instale a biblioteca na tela inicial e abra por lá. Você ainda pode acompanhar pelo RSS.';return}
 await ready();sub=await registration.pushManager.getSubscription();const s=await session();user=s?.user||null;
 if(!user){support.textContent='Entre com seu e-mail verificado para receber avisos neste aparelho.';update();return}
 if(!user.email_confirmed_at){user=null;support.textContent='Confirme seu e-mail para ativar os avisos.';update();return}
 if(Notification.permission==='denied'){support.textContent='A permissão está bloqueada no navegador. Você pode alterá-la nas configurações de notificações do aparelho.';options.hidden=true;disable.hidden=!sub;return}
 if(sub){const d=await api('status',{endpoint:sub.endpoint});registered=d.enabled;news.checked=d.news;days.value=String(d.days)}
 support.textContent=registered?'Avisos ativados neste aparelho.':'Os avisos só começam depois da sua autorização.';update()
 }catch(err){support.textContent=err.message||'Não foi possível verificar os avisos.';disable.hidden=!sub}finally{busy(false)}}
function keyBytes(key){const a=atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-key.length%4)%4));return Uint8Array.from(a,c=>c.charCodeAt(0))}
async function unsubscribe(){if(!sub)return;let serverError=false;try{if(user)await api('disable',{endpoint:sub.endpoint})}catch{serverError=true}const ok=await sub.unsubscribe();if(!ok&&serverError)throw Error('Não foi possível desativar agora. Bloqueie a permissão de notificações no navegador.');sub=null;registered=false;update();support.textContent='Avisos desativados neste aparelho.';note(serverError?'Permissão de envio removida neste aparelho. O servidor descartará o endereço expirado.':'Por aqui, silêncio.');}
save.addEventListener('click',async()=>{if(loading||!user)return;busy(true);note('');let created=false;try{
 if(!news.checked&&!Number(days.value)){await unsubscribe();return}
 if(Notification.permission==='default'){const permission=await Notification.requestPermission();if(permission!=='granted'){note('Sem autorização, sem avisos. Tudo bem.');return}}
 if(Notification.permission!=='granted')throw Error('Ative a permissão de notificações no navegador.');
 await ready();if(!sub){const k=await api('key');sub=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(k.publicKey)});created=true}
 const j=sub.toJSON();await api('subscribe',{endpoint:sub.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,news:news.checked,days:Number(days.value)});
 registered=true;try{localStorage.setItem('camille-release-notice-v1',JSON.stringify({enabled:false,seen:[]}))}catch{}
 update();support.textContent='Avisos ativados neste aparelho.';note('Pronto. A literatura agora pode encontrar você.'); 
 }catch(err){if(created&&sub){try{await sub.unsubscribe()}catch{}sub=null;registered=false;update()}note(err.message||'Não foi possível ativar os avisos.')}finally{busy(false)}});
disable.addEventListener('click',async()=>{if(loading)return;busy(true);note('');try{await unsubscribe()}catch(err){note(err.message)}finally{busy(false)}});
$('openRelease').addEventListener('click',refresh); 
})();