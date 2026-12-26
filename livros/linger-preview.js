(()=>{'use strict';
const $=id=>document.getElementById(id),D=window.ReaderData;
function unavailable(text){$('message').textContent='';$('availabilityText').textContent=text;$('availability').hidden=false;$('reader').hidden=true}
(async()=>{try{const client=await D.client();const session=await client.auth.getSession();if(session.error||!session.data.session){unavailable('A leitura integral ainda não está disponível ao público.');return}const verified=await client.auth.getUser();const user=verified.data.user;if(verified.error||!user){unavailable('A leitura integral ainda não está disponível ao público.');return}const {data:admin,error:aError}=await client.from('library_admins').select('user_id').eq('user_id',user.id).maybeSingle();if(aError||!admin){unavailable('A leitura integral ainda não está disponível ao público.');return}
const {data,error}=await client.from('preview_book_pages').select('page_number,body').eq('book_slug','linger').order('page_number');if(error||data?.length!==198){unavailable('Não foi possível abrir a prévia privada neste momento.');return}
if(D.enabled(user.id))try{await D.sync(user.id)}catch(_){}
const storage={get(k){return k==='settings'?localStorage.getItem('linger-reader-settings-v1'):D.getItem('linger-'+k+'-v1')},set(k,v){if(k==='settings')localStorage.setItem('linger-reader-settings-v1',v);else D.setItem('linger-'+k+'-v1',v)}};
$('message').textContent='';window.LiteraryReader.mount($('reader'),{slug:'linger',title:'Linger',rows:data,frontCount:6,label:'Prévia privada da autora · edição não lançada',store:storage});
}catch(_){unavailable('Não foi possível consultar a leitura neste momento.')}})();
})();