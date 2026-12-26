(() => {
'use strict';
const $=id=>document.getElementById(id),D=window.ReaderData;
let client,user,sale,admin=false,reading=false,timer,font=19,guestCode='',guestOrder='',reserveCode='';
function msg(s){$('message').textContent=s}
function show(id){for(const k of ['availability','purchase','pending','reader','guestBuy','guestCheckout','guestWaiting'])$(k).hidden=k!==id;$('guestAccess').hidden=id==='reader'}
function available(title,text,link=true){show('availability');$('availabilityTitle').textContent=title;$('availabilityText').textContent=text;$('accountLink').hidden=!link;msg('')}
function renderOrder(order){show('pending');$('orderStatus').textContent=order.status==='pending'?'Seu pedido está aguardando conferência do Pix pela autora. Volte mais tarde para consultar a liberação.':order.status==='declined'?'O pedido não foi aprovado. Fale com a autora para conferir o pagamento.':'Seu acesso foi aprovado. Atualize a página para abrir a leitura.';msg('')}
async function openReader(codePages=null){msg('Carregando seu livro…');let data=codePages;if(!data){const response=await client.from('book_pages').select('page_number,body').eq('book_slug','voronova').order('page_number');if(response.error)throw response.error;data=response.data;}if(!data||data.length!==87){available('Leitura indisponível','Não foi possível abrir a edição completa. Tente novamente depois.');return}
 if(!guestOrder&&user&&D.enabled(user.id)){try{await D.sync(user.id)}catch(_){}}
 const storage={get(k){if(k==='settings')return localStorage.getItem('voronova-reader-settings-v1')||JSON.stringify({font:Number(localStorage.getItem('voronova-font-v1'))||19});if(guestOrder)return localStorage.getItem('voronova-code-'+k+'-'+guestOrder);return D.getItem('voronova-'+k+'-v1')},set(k,v){if(k==='settings')localStorage.setItem('voronova-reader-settings-v1',v);else if(guestOrder)localStorage.setItem('voronova-code-'+k+'-'+guestOrder,v);else D.setItem('voronova-'+k+'-v1',v)}};
 show('reader');msg('');reading=true;window.LiteraryReader.mount($('reader'),{slug:'voronova',title:'Voronova',rows:data,frontCount:4,label:admin?'Prévia privada da autora · edição protegida':guestOrder?'Leitura liberada por código':'Sua edição · leitura online',store:storage});
}
function setupPurchase(){show('purchase');msg('');$('pix').value=sale.pix_key;$('copyPix').onclick=async()=>{try{await navigator.clipboard.writeText(sale.pix_key);$('purchaseStatus').textContent='Chave copiada.'}catch(_){$('pix').select();$('purchaseStatus').textContent='Selecione e copie a chave.'}};
 $('orderForm').onsubmit=async e=>{e.preventDefault();if(!user)return;if(!confirm('Confirma que já realizou o Pix de R$ 5,99? A leitura só será liberada depois da conferência.'))return;$('submitOrder').disabled=true;$('purchaseStatus').textContent='Enviando seu pedido…';try{const {error}=await client.from('book_orders').insert({user_id:user.id,book_slug:'voronova',buyer_email:user.email.toLowerCase(),payer_name:$('payer').value.trim(),payment_reference:$('reference').value.trim()||null});if(error)throw error;renderOrder({status:'pending'})}catch(_){$('purchaseStatus').textContent='Não foi possível enviar o pedido. Confira se já há um pedido na sua conta.'}finally{$('submitOrder').disabled=false}};}

const guestEndpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/voronova-code';
const publicKey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
function newGuestCode(){const bytes=crypto.getRandomValues(new Uint8Array(24));return 'VOR-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').match(/.{8}/g).join('-').toUpperCase()}
function normalizeCode(code){return code.trim().toLowerCase().replace(/^vor-?/,'').replace(/[\s-]/g,'')}
function formatCode(code){return 'VOR-'+normalizeCode(code).match(/.{8}/g).join('-').toUpperCase()}
function errorMessage(error){return ({not_found:'Código não encontrado. Confira os caracteres e tente outra vez.',invalid:'Confira o código ou os dados informados.',closed:'As vendas estão pausadas.',limit:'Muitos pedidos neste momento. Tente novamente mais tarde.',locked:'A leitura ainda não foi liberada.',unreleased:'Seu código foi aprovado, mas o livro ainda não foi lançado.'})[error]||'Não foi possível conectar. Tente novamente mais tarde.'}
async function guestRequest(action,code,other={}){const r=await fetch(guestEndpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:publicKey},cache:'no-store',body:JSON.stringify({action,code,...other})});const data=await r.json();if(!data.ok){const e=Error(errorMessage(data.error));e.code=data.error;throw e}return data}
async function copyValue(value,msgId,fallback){try{await navigator.clipboard.writeText(value);$(msgId).textContent='Copiado!'}catch(_){if(fallback)$(fallback).select();$(msgId).textContent='Selecione o texto e copie manualmente.'}}
async function guestGo(data,code){guestCode=formatCode(code);$('guestCodeInput').value=guestCode;msg('');
 if(data.status==='approved'){let r;try{r=await guestRequest('read',guestCode)}catch(e){if(e.code!=='unreleased')throw e;show('guestWaiting');$('guestWaitingTitle').textContent='Aguardando lançamento';$('guestWaitingText').textContent='Seu código está aprovado. O livro poderá ser aberto quando for lançado.';$('guestWaitingId').textContent='Pedido: '+data.id;return}guestOrder=r.id;await openReader(r.pages);return}
 if(data.status==='reserved'){show('guestCheckout');$('newCode').textContent=guestCode;$('guestOrderId').textContent='Pedido: '+data.id;$('guestPix').value=data.pix_key||'';$('savedCode').checked=false;$('guestPay').hidden=true;$('checkoutStatus').textContent='';return}
 show('guestWaiting');$('guestWaitingId').textContent='Pedido: '+data.id;$('guestWaitingTitle').textContent=data.status==='pending'?'Aguardando confirmação':'Pedido não aprovado';$('guestWaitingText').textContent=data.status==='pending'?'A autora vai conferir o recebimento no Nubank. Volte aqui com seu código para consultar a liberação.':'Entre em contato com a autora com o comprovante do Pix.'; 
}
$('savedCode').onchange=()=>{$('guestPay').hidden=!$('savedCode').checked};
$('copyCode').onclick=()=>copyValue(guestCode,'checkoutStatus');
$('guestCopyPix').onclick=()=>copyValue($('guestPix').value,'checkoutStatus','guestPix');
$('guestReserve').onsubmit=async e=>{e.preventDefault();if($('reserveButton').disabled)return;$('reserveButton').disabled=true;msg('Preparando seu pedido…');try{reserveCode=reserveCode||newGuestCode();const r=await guestRequest('reserve',reserveCode,{payer:$('guestPayer').value.trim()});await guestGo(r,reserveCode)}catch(e){msg(e.message||'Não foi possível preparar seu pedido.')}finally{$('reserveButton').disabled=false}};
$('guestPaid').onsubmit=async e=>{e.preventDefault();if(!$('savedCode').checked||$('paidButton').disabled)return;if(!confirm('Você já fez o Pix de R$ 5,99?'))return;$('paidButton').disabled=true;try{let r=await guestRequest('paid',guestCode,{reference:$('guestReference').value.trim()});await guestGo(r,guestCode)}catch(e){$('checkoutStatus').textContent=e.message}finally{$('paidButton').disabled=false}};
async function checkGuest(code){if(!/^[a-f0-9]{48}$/.test(normalizeCode(code)))throw Error('Confira o código completo, incluindo todas as letras e números.');const r=await guestRequest('status',code);await guestGo(r,code)}
$('guestCheck').onsubmit=async e=>{e.preventDefault();$('checkButton').disabled=true;$('guestAccessStatus').textContent='Consultando…';try{await checkGuest($('guestCodeInput').value);$('guestAccessStatus').textContent=''}catch(e){$('guestAccessStatus').textContent=e.message}finally{$('checkButton').disabled=false}};
$('guestRefresh').onclick=async()=>{ $('guestRefresh').disabled=true;try{await checkGuest(guestCode)}catch(e){$('guestWaitingText').textContent=e.message}finally{$('guestRefresh').disabled=false}};

(async()=>{try{
 client=await D.client();const s=await client.auth.getSession();if(s.error)throw s.error;
 if(s.data.session){const u=await client.auth.getUser();if(!u.error)user=u.data.user}
 if(user){const [access,membership]=await Promise.all([client.from('book_access').select('book_slug').eq('user_id',user.id).eq('book_slug','voronova').maybeSingle(),client.from('library_admins').select('user_id').eq('user_id',user.id).maybeSingle()]);
 admin=!!membership.data;if(admin){await openReader();return}if(access.data){const release=await client.from('library_releases').select('released').eq('book_slug','voronova').maybeSingle();if(release.error)throw release.error;if(!release.data?.released){available('Aguardando lançamento','Seu acesso foi aprovado. A leitura ficará disponível quando a autora lançar o livro.',false);return}await openReader();return}}
 const {data,error}=await client.from('library_sales').select('book_slug,amount_cents,pix_key,enabled').eq('book_slug','voronova').maybeSingle();if(error)throw error;sale=data;
 if(user){const r=await client.from('book_orders').select('status').eq('user_id',user.id).eq('book_slug','voronova').maybeSingle();if(r.error)throw r.error;if(r.data){renderOrder(r.data);return}}
 if(!sale?.enabled){available('Em breve','A compra ainda está em preparação. Nenhuma cobrança está ativa.',!user);return}
 if(!user){show('guestBuy');msg('');return}setupPurchase();
 }catch(_){available('Indisponível por enquanto','Não foi possível consultar a disponibilidade. Tente novamente mais tarde.') }})();
})();