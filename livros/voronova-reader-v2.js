(()=>{
'use strict';
const $=id=>document.getElementById(id),D=window.ReaderData;
async function start(){
try{
const client=await D.client();
const {data,error}=await client.rpc('read_free_voronova');
if(error||data?.length!==87)throw Error('Edição indisponível');
data.sort((a,b)=>a.page_number-b.page_number);
try{const user=(await client.auth.getSession()).data.session?.user;if(user&&D.enabled(user.id))await D.sync(user.id)}catch{}
const storage={get(k){if(k==='settings')return localStorage.getItem('voronova-reader-settings-v1')||JSON.stringify({font:Number(localStorage.getItem('voronova-font-v1'))||16});return D.getItem('voronova-'+k+'-v1')},set(k,v){if(k==='settings')localStorage.setItem('voronova-reader-settings-v1',v);else D.setItem('voronova-'+k+'-v1',v)}};

for(const id of ['availability','guestAccess','guestBuy','guestCheckout','guestWaiting','purchase','pending'])if($(id))$(id).hidden=true;
$('reader').hidden=false;
$('message').textContent='';
window.LiteraryReader.mount($('reader'),{slug:'voronova',title:'Voronova',rows:data,frontCount:4,label:'Leitura integral gratuita',store:storage});
}catch(e){$('message').textContent='Não foi possível abrir Voronova. Confira a conexão e atualize a página.'}
}
start();
})();