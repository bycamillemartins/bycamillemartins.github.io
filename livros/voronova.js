(() => {
'use strict';
const $=id=>document.getElementById(id),D=window.ReaderData;
let client,user,sale,admin=false,reading=false,timer,font=19,guestCode='',guestOrder='',reserveCode='';
function msg(s){$('message').textContent=s}
function show(id){for(const k of ['availability','purchase','pending','reader','guestBuy','guestCheckout','guestWaiting'])$(k).hidden=k!==id;$('guestAccess').hidden=id==='reader'}
function available(title,text,link=true){show('availability');$('availabilityTitle').textContent=title;$('availabilityText').textContent=text;$('accountLink').hidden=!link;msg('')}
function renderOrder(order){show('pending');$('orderStatus').textContent=order.status==='pending'?'Seu pedido está aguardando conferência do Pix pela autora. Volte mais tarde para consultar a liberação.':order.status==='declined'?'O pedido não foi aprovado. Fale com a autora para conferir o pagamento.':'Seu acesso foi aprovado. Atualize a página para abrir a leitura.';msg('')}
function makePage(row){
 const el=document.createElement('section');el.className='page';el.dataset.page=row.page_number;const lines=row.body.replace(/\r/g,'').split('\n');
 const append=(tag,str,cls)=>{const node=document.createElement(tag);node.textContent=str;if(cls)node.className=cls;el.append(node)};
 if(row.page_number<=4){append('p',row.body.trim(),'frontmatter')}
 else{
  // Retain every word; omit only repeated running headers and printed page numbers.
  if(lines[0]?.trim()==='VORONOVA')lines.shift();
  while(lines.length&&!lines.at(-1).trim())lines.pop();
  const printed=String(row.page_number-4);if(lines.at(-1)?.trim()===printed)lines.pop();
  let paragraph=[];const flush=()=>{if(paragraph.length){append('p',paragraph.join(' '));paragraph=[]}};
  for(const line of lines){const t=line.trim().replace(/\s{2,}/g,' ');if(!t){flush();continue}
   if(/^(Prólogo|Agradecimentos|Sobre a autora|[IVX]+\s+[—–-]\s+.+)$/iu.test(t)){flush();append('h2',t);continue}
   if(/^\s{2,}\S/.test(line)&&paragraph.length)flush();paragraph.push(t)
  }flush();
 }
 append('span',row.page_number>4?String(row.page_number-4):String(row.page_number),'page-num');return el;
}
function savedPosition(){try{return JSON.parse((guestOrder?localStorage.getItem('voronova-code-position-'+guestOrder):D.getItem('voronova-position-v1'))||'null')}catch(_){return null}}
function applyTheme(){const dark=document.documentElement.dataset.theme==='dark';$('theme').textContent=dark?'Tema claro':'Tema escuro'}
function readPosition(save=true){if(!reading)return;const pages=[...$('pages').children];let p=pages.findLast?pages.findLast(x=>x.getBoundingClientRect().top<=130):[...pages].reverse().find(x=>x.getBoundingClientRect().top<=130);p=p||pages[0];if(!p)return;const rect=p.getBoundingClientRect();const offset=Math.max(0,Math.min(1,(130-rect.top)/Math.max(1,rect.height)));const page=Number(p.dataset.page);$('progress').textContent='Página '+page+' de 87';if(save)try{guestOrder?localStorage.setItem('voronova-code-position-'+guestOrder,JSON.stringify({page,fraction:offset})):D.setItem('voronova-position-v1',JSON.stringify({page,fraction:offset}))}catch(_){}}
async function openReader(codePages=null){msg('Carregando seu livro…');let data=codePages;if(!data){const response=await client.from('book_pages').select('page_number,body').eq('book_slug','voronova').order('page_number');if(response.error)throw response.error;data=response.data;}if(!data||data.length!==87){available('Leitura indisponível','Não foi possível abrir a edição completa. Tente novamente depois.');return}
 const fragment=document.createDocumentFragment();for(const row of data)fragment.append(makePage(row));$('pages').replaceChildren(fragment);$('readerLabel').textContent=admin?'Prévia da autora · edição protegida':guestOrder?'Leitura liberada por código':'Sua edição · leitura online';show('reader');msg('');reading=true;
 try{font=Math.min(26,Math.max(14,Number(localStorage.getItem('voronova-font-v1'))||19))}catch(_){}document.documentElement.style.setProperty('--reader-size',font+'px');const pos=savedPosition();$('resume').hidden=!pos||!Number.isInteger(pos.page);
 $('resume').onclick=()=>{const p=$('pages').querySelector('[data-page="'+Math.min(87,Math.max(1,Number(pos.page)))+'"]');if(p){const r=p.getBoundingClientRect();window.scrollTo({top:scrollY+r.top-130+Math.max(0,Math.min(1,Number(pos.fraction)||0))*r.height,behavior:'instant'});$('resume').hidden=true;readPosition()}};
 readPosition(false);window.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>readPosition(),350)},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')readPosition()});applyTheme();}
function setupPurchase(){show('purchase');msg('');$('pix').value=sale.pix_key;$('copyPix').onclick=async()=>{try{await navigator.clipboard.writeText(sale.pix_key);$('purchaseStatus').textContent='Chave copiada.'}catch(_){$('pix').select();$('purchaseStatus').textContent='Selecione e copie a chave.'}};
 $('orderForm').onsubmit=async e=>{e.preventDefault();if(!user)return;if(!confirm('Confirma que já realizou o Pix de R$ 5,99? A leitura só será liberada depois da conferência.'))return;$('submitOrder').disabled=true;$('purchaseStatus').textContent='Enviando seu pedido…';try{const {error}=await client.from('book_orders').insert({user_id:user.id,book_slug:'voronova',buyer_email:user.email.toLowerCase(),payer_name:$('payer').value.trim(),payment_reference:$('reference').value.trim()||null});if(error)throw error;renderOrder({status:'pending'})}catch(_){$('purchaseStatus').textContent='Não foi possível enviar o pedido. Confira se já há um pedido na sua conta.'}finally{$('submitOrder').disabled=false}};}
$('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme()};
for(const [id,delta] of [['smaller',-1],['larger',1]])$(id).onclick=()=>{font=Math.max(14,Math.min(26,font+delta));document.documentElement.style.setProperty('--reader-size',font+'px');try{localStorage.setItem('voronova-font-v1',String(font))}catch(_){}};

const guestEndpoint='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/voronova-code';
const publicKey='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
function newGuestCode(){const bytes=crypto.getRandomValues(new Uint8Array(24));return 'VOR-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').match(/.{8}/g).join('-').toUpperCase()}
function normalizeCode(code){return code.trim().toLowerCase().replace(/^vor-?/,'').replace(/[\s-]/g,'')}
function formatCode(code){return 'VOR-'+normalizeCode(code).match(/.{8}/g).join('-').toUpperCase()}
function errorMessage(error){return ({not_found:'Código não encontrado. Confira os caracteres e tente outra vez.',invalid:'Confira o código ou os dados informados.',closed:'As vendas estão pausadas.',limit:'Muitos pedidos neste momento. Tente novamente mais tarde.',locked:'A leitura ainda não foi liberada.'})[error]||'Não foi possível conectar. Tente novamente mais tarde.'}
async function guestRequest(action,code,other={}){const r=await fetch(guestEndpoint,{method:'POST',headers:{'Content-Type':'application/json',apikey:publicKey},cache:'no-store',body:JSON.stringify({action,code,...other})});const data=await r.json();if(!data.ok)throw Error(errorMessage(data.error));return data}
async function copyValue(value,msgId,fallback){try{await navigator.clipboard.writeText(value);$(msgId).textContent='Copiado!'}catch(_){if(fallback)$(fallback).select();$(msgId).textContent='Selecione o texto e copie manualmente.'}}
async function guestGo(data,code){guestCode=formatCode(code);$('guestCodeInput').value=guestCode;msg('');
 if(data.status==='approved'){const r=await guestRequest('read',guestCode);guestOrder=r.id;await openReader(r.pages);return}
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
 admin=!!membership.data;if(admin||access.data){await openReader();return}}
 const {data,error}=await client.from('library_sales').select('book_slug,amount_cents,pix_key,enabled').eq('book_slug','voronova').maybeSingle();if(error)throw error;sale=data;
 if(user){const r=await client.from('book_orders').select('status').eq('user_id',user.id).eq('book_slug','voronova').maybeSingle();if(r.error)throw r.error;if(r.data){renderOrder(r.data);return}}
 if(!sale?.enabled){available('Em breve','A compra ainda está em preparação. Nenhuma cobrança está ativa.',!user);return}
 if(!user){show('guestBuy');msg('');return}setupPurchase();
 }catch(_){available('Indisponível por enquanto','Não foi possível consultar a disponibilidade. Tente novamente mais tarde.') }})();
})();