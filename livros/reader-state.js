/* Reader data stays local for guests. Signed-in profiles are isolated by user ID. */
(() => {
'use strict';
if(location.pathname==='/criatura/ler.html'&&new URLSearchParams(location.search).get('preview')==='1'){const memory=new Map();window.ReaderData={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};return;}
const AUTH='camille-auth-session-v1', URL='https://qunugdtpztdeipipcqvo.supabase.co', KEY='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
const KEYS=new Set(['livros-camille-favoritos','livros-liked-v1','livros-history-v1','livros-reading-state-v1','livros-journal-v1','livros-personal-goal-v1','livros-fragments-v1','criatura-highlights-v1','criatura-private-notes-v1','criatura-bookmark','criatura-mobile-chapter','criatura-mobile-fraction','criatura-chapter','criatura-page','criatura-page-count','criatura-exact-position-v1','criatura-active-reading-ms-v1','criatura-reading-stop','criatura-reading-percent-v1','voronova-position-v1','voronova-notebook-v1','linger-position-v1','linger-notebook-v1','por-que-ainda-arde-position-v1','por-que-ainda-arde-notebook-v1','por-que-ainda-arde-settings-v1']);
const raw=localStorage;
function cachedUser(){try{const id=JSON.parse(raw.getItem(AUTH)||'null')?.user?.id;return /^[a-f0-9-]{36}$/i.test(id||'')?id:null}catch(_){return null}}
const pageUser=cachedUser();
const prefix=id=>'camille-reader-profile:'+id+':', dataKey=(id,k)=>prefix(id)+'data:'+k, dirtyKey=(id,k)=>prefix(id)+'dirty:'+k, optKey=id=>prefix(id)+'sync';
const enabled=id=>!!id&&raw.getItem(optKey(id))==='1';
let timer,clientPromise,inFlight;
function client(){return clientPromise||(clientPromise=import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.102.0/+esm').then(m=>m.createClient(URL,KEY,{auth:{storageKey:AUTH,flowType:'implicit',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}})).catch(e=>{clientPromise=null;throw e}))}
function checkKey(k){return KEYS.has(String(k))}
function mark(id,k){raw.setItem(dirtyKey(id,k),Date.now()+':'+Math.random());if(id===pageUser&&enabled(id))schedule()}
function read(id,k){return raw.getItem(id&&checkKey(k)?dataKey(id,k):k)}
function write(id,k,v){k=String(k);v=String(v);if(!id||!checkKey(k)){if(raw.getItem(k)!==v)raw.setItem(k,v);return}if(raw.getItem(dataKey(id,k))!==v){raw.setItem(dataKey(id,k),v);mark(id,k)}}
function remove(id,k){k=String(k);if(!id||!checkKey(k)){raw.removeItem(k);return}raw.removeItem(dataKey(id,k));mark(id,k)}
async function verify(id){const c=await client();const {data,error}=await c.auth.getSession();if(error||data.session?.user?.id!==id)throw Error('Entre novamente na sua conta.');return c}
async function push(id){if(!enabled(id))return;const pending=[...KEYS].map(k=>({k,rev:raw.getItem(dirtyKey(id,k))})).filter(x=>x.rev!==null);if(!pending.length)return;const c=await verify(id);const rows=pending.map(({k})=>({user_id:id,item_key:k,item_value:raw.getItem(dataKey(id,k)),updated_at:new Date().toISOString()}));const {error}=await c.from('reader_data').upsert(rows,{onConflict:'user_id,item_key'});if(error)throw error;for(const {k,rev} of pending)if(raw.getItem(dirtyKey(id,k))===rev)raw.removeItem(dirtyKey(id,k))}
async function sync(id,{pull=true}={}){if(!enabled(id))return;if(inFlight){await inFlight;return sync(id,{pull})}const job=(async()=>{const c=await verify(id);if(pull){const {data,error}=await c.from('reader_data').select('item_key,item_value').eq('user_id',id);if(error)throw error;for(const row of data||[]){const k=row.item_key;if(!checkKey(k)||raw.getItem(dirtyKey(id,k))!==null)continue;if(typeof row.item_value==='string')raw.setItem(dataKey(id,k),row.item_value);else if(row.item_value===null)raw.removeItem(dataKey(id,k));}}await push(id)})();inFlight=job;try{await job}finally{if(inFlight===job)inFlight=null}}
function schedule(){if(timer)return;timer=setTimeout(()=>{timer=null;sync(pageUser,{pull:false}).catch(()=>{})},2500)}
function importGuest(id){let n=0;for(const k of KEYS){const v=raw.getItem(k);if(v!==null&&raw.getItem(dataKey(id,k))===null&&raw.getItem(dirtyKey(id,k))===null){write(id,k,v);n++}}return n}
function setEnabled(id,on){if(on)raw.setItem(optKey(id),'1');else raw.removeItem(optKey(id))}
async function providerEnabled(name){try{const r=await fetch(URL+'/auth/v1/settings',{headers:{apikey:KEY},cache:'no-store'});if(!r.ok)return false;const d=await r.json();return d?.external?.[name]===true}catch(_){return false}}
function exportLocal(id){if(!id||cachedUser()!==id)throw Error('Conta não verificada.');const items=[];for(const key of KEYS){const value=raw.getItem(dataKey(id,key));if(value!==null)items.push({key,value,pendingSync:raw.getItem(dirtyKey(id,key))!==null})}return {syncEnabled:enabled(id),items}}
window.ReaderData={exportLocal,providerEnabled,getItem:k=>read(pageUser,k),setItem:(k,v)=>write(pageUser,k,v),removeItem:k=>remove(pageUser,k),client,sync,enabled,setEnabled,importGuest,cachedUser};
if(pageUser){
let lastPull=0;
function refreshCloud(force=false){if(!enabled(pageUser)||cachedUser()!==pageUser||navigator.onLine===false||(!force&&Date.now()-lastPull<55000))return;lastPull=Date.now();sync(pageUser).catch(()=>{lastPull=0})}
refreshCloud(true);
window.addEventListener('online',()=>refreshCloud(true));
window.addEventListener('focus',()=>refreshCloud());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')sync(pageUser,{pull:false}).catch(()=>{});else refreshCloud()});
setInterval(()=>{if(document.visibilityState==='visible')refreshCloud()},60000);
}
})();
