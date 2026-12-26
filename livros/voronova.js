(() => {
'use strict';
const $=id=>document.getElementById(id),D=window.ReaderData;
let client,user,sale,admin=false,reading=false,timer,font=19;
function msg(s){$('message').textContent=s}
function show(id){for(const k of ['availability','purchase','pending','reader'])$(k).hidden=k!==id}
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
function savedPosition(){try{return JSON.parse(D.getItem('voronova-position-v1')||'null')}catch(_){return null}}
function applyTheme(){const dark=document.documentElement.dataset.theme==='dark';$('theme').textContent=dark?'Tema claro':'Tema escuro'}
function readPosition(save=true){if(!reading)return;const pages=[...$('pages').children];let p=pages.findLast?pages.findLast(x=>x.getBoundingClientRect().top<=130):[...pages].reverse().find(x=>x.getBoundingClientRect().top<=130);p=p||pages[0];if(!p)return;const rect=p.getBoundingClientRect();const offset=Math.max(0,Math.min(1,(130-rect.top)/Math.max(1,rect.height)));const page=Number(p.dataset.page);$('progress').textContent='Página '+page+' de 87';if(save)try{D.setItem('voronova-position-v1',JSON.stringify({page,fraction:offset}))}catch(_){}}
async function openReader(){msg('Carregando seu livro…');const {data,error}=await client.from('book_pages').select('page_number,body').eq('book_slug','voronova').order('page_number');if(error)throw error;if(!data||data.length!==87){available('Leitura indisponível','Não foi possível abrir a edição completa. Tente novamente depois.');return}
 const fragment=document.createDocumentFragment();for(const row of data)fragment.append(makePage(row));$('pages').replaceChildren(fragment);$('readerLabel').textContent=admin?'Prévia da autora · edição protegida':'Sua edição · leitura online';show('reader');msg('');reading=true;
 try{font=Math.min(26,Math.max(14,Number(localStorage.getItem('voronova-font-v1'))||19))}catch(_){}document.documentElement.style.setProperty('--reader-size',font+'px');const pos=savedPosition();$('resume').hidden=!pos||!Number.isInteger(pos.page);
 $('resume').onclick=()=>{const p=$('pages').querySelector('[data-page="'+Math.min(87,Math.max(1,Number(pos.page)))+'"]');if(p){const r=p.getBoundingClientRect();window.scrollTo({top:scrollY+r.top-130+Math.max(0,Math.min(1,Number(pos.fraction)||0))*r.height,behavior:'instant'});$('resume').hidden=true;readPosition()}};
 readPosition(false);window.addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(()=>readPosition(),350)},{passive:true});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')readPosition()});applyTheme();}
function setupPurchase(){show('purchase');msg('');$('pix').value=sale.pix_key;$('copyPix').onclick=async()=>{try{await navigator.clipboard.writeText(sale.pix_key);$('purchaseStatus').textContent='Chave copiada.'}catch(_){$('pix').select();$('purchaseStatus').textContent='Selecione e copie a chave.'}};
 $('orderForm').onsubmit=async e=>{e.preventDefault();if(!user)return;if(!confirm('Confirma que já realizou o Pix de R$ 5,99? A leitura só será liberada depois da conferência.'))return;$('submitOrder').disabled=true;$('purchaseStatus').textContent='Enviando seu pedido…';try{const {error}=await client.from('book_orders').insert({user_id:user.id,book_slug:'voronova',buyer_email:user.email.toLowerCase(),payer_name:$('payer').value.trim(),payment_reference:$('reference').value.trim()||null});if(error)throw error;renderOrder({status:'pending'})}catch(_){$('purchaseStatus').textContent='Não foi possível enviar o pedido. Confira se já há um pedido na sua conta.'}finally{$('submitOrder').disabled=false}};}
$('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme()};
for(const [id,delta] of [['smaller',-1],['larger',1]])$(id).onclick=()=>{font=Math.max(14,Math.min(26,font+delta));document.documentElement.style.setProperty('--reader-size',font+'px');try{localStorage.setItem('voronova-font-v1',String(font))}catch(_){}};
(async()=>{try{
 client=await D.client();const s=await client.auth.getSession();if(s.error)throw s.error;
 if(s.data.session){const u=await client.auth.getUser();if(!u.error)user=u.data.user}
 if(user){const [access,membership]=await Promise.all([client.from('book_access').select('book_slug').eq('user_id',user.id).eq('book_slug','voronova').maybeSingle(),client.from('library_admins').select('user_id').eq('user_id',user.id).maybeSingle()]);
 admin=!!membership.data;if(admin||access.data){await openReader();return}}
 const {data,error}=await client.from('library_sales').select('book_slug,amount_cents,pix_key,enabled').eq('book_slug','voronova').maybeSingle();if(error)throw error;sale=data;
 if(user){const r=await client.from('book_orders').select('status').eq('user_id',user.id).eq('book_slug','voronova').maybeSingle();if(r.error)throw r.error;if(r.data){renderOrder(r.data);return}}
 if(!sale?.enabled){available('Em breve','A compra ainda está em preparação. Nenhuma cobrança está ativa.',!user);return}
 if(!user){available('R$ 5,99 · Pix','Entre na sua conta para comprar e ler a obra.');return}setupPurchase();
 }catch(_){available('Indisponível por enquanto','Não foi possível consultar a disponibilidade. Tente novamente mais tarde.') }})();
})();