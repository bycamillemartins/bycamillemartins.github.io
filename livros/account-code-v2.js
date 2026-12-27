(() => {
'use strict';
const $=id=>document.getElementById(id), D=window.ReaderData, redirect=location.origin+'/livros/';
let client,user,mode='login',busy=false,needsPassword=false,saleSettings=null,isAdmin=false,isReleased=false;
const hash=new URLSearchParams(location.hash.slice(1));
needsPassword=['invite','recovery'].includes(hash.get('type'));
function status(msg,err=false){$('globalStatus').textContent=msg;$('globalStatus').dataset.error=String(err)}
function note(id,msg){$(id).textContent=msg}
let captchaToken='',captchaWidget=null,captchaLoading=false;
function captchaMessage(msg){$('captchaStatus').textContent=msg}
function resetCaptcha(){captchaToken='';if(captchaWidget!==null&&window.turnstile){window.turnstile.reset(captchaWidget)}}
function initCaptcha(){
 if(captchaWidget!==null||captchaLoading)return;
 captchaLoading=true;
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
 script.onload=()=>{captchaLoading=false;try{captchaWidget=window.turnstile.render('#captchaWidget',{sitekey:'0x4AAAAAAHENX8j2PJiRMw0G',theme:document.documentElement.dataset.theme==='dark'?'dark':'light',size:'flexible',language:'pt-br',callback:token=>{captchaToken=token;captchaMessage('')},'expired-callback':()=>{captchaToken='';captchaMessage('Verificação expirada. Aguarde uma nova verificação.')},'error-callback':()=>{captchaToken='';captchaMessage('Não foi possível verificar. Tente novamente ou recarregue a página.')}})}catch(e){captchaMessage('Não foi possível carregar a verificação. Recarregue a página.')}};
 script.onerror=()=>{captchaLoading=false;script.remove();captchaMessage('Não foi possível carregar a verificação. Recarregue a página.')};document.head.append(script);
}

function setMode(m){mode=m;$('loginTab').setAttribute('aria-pressed',String(m==='login'));$('signupTab').setAttribute('aria-pressed',String(m==='signup'));$('password').hidden=m==='reset';$('passwordLabel').hidden=m==='reset';$('password').required=m!=='reset';$('password').minLength=m==='signup'?12:6;$('password').autocomplete=m==='signup'?'new-password':'current-password';$('submitAuth').textContent=m==='signup'?'Criar conta':m==='reset'?'Enviar link de recuperação':'Entrar';$('forgot').textContent=m==='reset'?'Voltar para entrar':'Esqueci minha senha';$('trialNote').hidden=m==='login';status('')}
async function configureGoogle(){try{$('googleAuth').hidden=!(await D.providerEnabled('google'))}catch(_){$('googleAuth').hidden=true}}
$('googleLogin').onclick=()=>run(async()=>{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect}});if(error)throw error});
function explain(e){const msg=String(e?.message||'').toLowerCase();if(/captcha|turnstile/.test(msg))return 'A verificação de segurança falhou. Tente novamente.';if(/rate limit|too many|over_email_send_rate/.test(msg))return 'Muitas tentativas. Aguarde e tente novamente mais tarde.';if(/email not confirmed/.test(msg))return 'Confirme seu e-mail antes de entrar.';if(/invalid login|invalid credentials/.test(msg))return 'Não foi possível entrar. Confira o e-mail e a senha.';if(/email.*(send|deliver|authoriz)|smtp/.test(msg))return 'O envio de e-mails está em fase de testes. A mensagem pode não chegar.';if(/weak password|password.*characters/.test(msg))return 'Escolha uma senha com pelo menos 12 caracteres.';return 'Não foi possível concluir. Confira sua conexão e tente novamente.'}
async function run(fn){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){status(explain(e),true)}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}}
async function readOwnRows(c,table,columns,order,id){
 const rows=[],size=50;for(let from=0;;from+=size){const {data,error}=await c.from(table).select(columns).eq('user_id',id).order(order,{ascending:true}).range(from,from+size-1);if(error||!Array.isArray(data)||data.some(row=>row.user_id!==id))throw Error('Não foi possível verificar os registros.');rows.push(...data);if(data.length<size)return rows;if(from>=9950)throw Error('Exportação muito extensa.');}
}
async function privacySnapshot(c,D,expectedId){
 const check=async()=>{const {data,error}=await c.auth.getUser();if(error||!expectedId||data?.user?.id!==expectedId)throw Error('Sessão não verificada.');return data.user};
 const member=await check();
 const [reading,access,orders,requests]=await Promise.all([
 readOwnRows(c,'reader_data','user_id,item_key,item_value,updated_at','item_key',expectedId),
 readOwnRows(c,'book_access','user_id,book_slug,approved_at','book_slug',expectedId),
 readOwnRows(c,'book_orders','user_id,id,book_slug,buyer_email,payer_name,payment_reference,amount_cents,status,created_at,approved_at,declared_at,self_declared_access_at','id',expectedId),
 readOwnRows(c,'privacy_requests','id,user_id,requester_email,kind,details,status,created_at,updated_at','id',expectedId)
 ]);
 const local=D.exportLocal(expectedId);await check();
 return {exportedAt:new Date().toISOString(),scope:'Dados da conta na biblioteca e dados de leitura desta conta neste navegador. Não inclui dados de visitante, códigos avulsos, senhas, tokens, registros técnicos de terceiros ou estatísticas agregadas.',account:{id:member.id,email:member.email||null,createdAt:member.created_at||null,emailConfirmedAt:member.email_confirmed_at||null,lastSignInAt:member.last_sign_in_at||null},readingData:reading,deviceData:local,bookAccess:access,orders,privacyRequests:requests};
}
function clearPrivacy(){ $('privacySummary').hidden=true;$('privacySummary').textContent='';$('privacyDetails').hidden=true;$('privacyDetails').open=false;$('privacyPreview').textContent='';}
async function privacyAction(download){
 if(!user)return;
 clearPrivacy();note('privacyStatus','Consultando seus dados…');
 try{const snapshot=await privacySnapshot(client,D,user.id),json=JSON.stringify(snapshot,null,2);if(!$('privacidade-dados').open)return;
 if(download){const blob=new Blob([json],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='meus-dados-biblioteca.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);note('privacyStatus','Arquivo preparado. Confira os downloads deste dispositivo.')}
 else{$('privacySummary').textContent='Registros de leitura na conta: '+snapshot.readingData.length+' · Registros neste dispositivo: '+snapshot.deviceData.items.length+' · Acessos a livros: '+snapshot.bookAccess.length+' · Pedidos: '+snapshot.orders.length+' · Solicitações de privacidade: '+snapshot.privacyRequests.length;$('privacySummary').hidden=false;$('privacyDetails').hidden=false;$('privacyPreview').textContent=json.length>120000?'A prévia é muito grande. Baixe o arquivo para consultar todos os seus dados.':json;note('privacyStatus','Consulta concluída. Abra os detalhes apenas em um dispositivo de sua confiança.')}
 }catch{clearPrivacy();note('privacyStatus','Não foi possível reunir seus dados com segurança. Confira a conexão e entre novamente, se necessário.')}
}
$('privacyConsult').onclick=()=>run(()=>privacyAction(false));
$('privacyDownload').onclick=()=>run(()=>privacyAction(true));
$('privacidade-dados').addEventListener('toggle',()=>{if(!$('privacidade-dados').open){clearPrivacy();note('privacyStatus','')}});
const privacyColumns='id,user_id,requester_email,kind,details,status,created_at,updated_at',privacyLabels={pending:'Recebida',reviewing:'Em análise',completed:'Concluída',declined:'Não atendida',cancelled:'Cancelada'},privacyKinds={correction:'Correção de dados',deletion:'Exclusão da conta'};
async function verifiedReader(c,id){const {data,error}=await c.auth.getUser();if(error||!id||data?.user?.id!==id)throw Error('Sessão não verificada.');return data.user}
async function submitOwnPrivacy(c,id,kind,details){
 const member=await verifiedReader(c,id);if(!member.email||!['correction','deletion'].includes(kind))throw Error('Conta não verificada.');
 const text=kind==='correction'?String(details||'').trim():null;if(kind==='correction'&&(!text||text.length>500))throw Error('Descrição inválida.');
 const {data,error}=await c.from('privacy_requests').insert({user_id:id,requester_email:member.email,kind,details:text}).select('id,status').single();
 if(error)throw error;if(!data?.id||data.status!=='pending')throw Error('Pedido não confirmado.');return data;
}
async function updatePrivacyStatus(c,id,current,next,ownerId=null){
 let q=c.from('privacy_requests').update({status:next}).eq('id',id).eq('status',current);if(ownerId)q=q.eq('user_id',ownerId);
 const {data,error}=await q.select('id,status').single();if(error||data?.id!==id||data.status!==next)throw Error('Solicitação não atualizada.');return data;
}
function requestLine(row,admin=false){
 const item=document.createElement('div'),title=document.createElement('strong'),info=document.createElement('p');item.className='order-row';title.textContent=privacyKinds[row.kind]||'Solicitação';info.className='small';info.textContent=(privacyLabels[row.status]||'Estado desconhecido')+' · '+new Date(row.created_at).toLocaleString('pt-BR');item.append(title,info);
 if(admin){const member=document.createElement('p');member.className='email';member.textContent=row.requester_email;item.append(member)}
 if(row.details){const description=document.createElement('p');description.className='small';description.textContent=row.details;item.append(description)}
 return item;
}
async function loadPrivacyRequests(){
 if(!user)return;const id=user.id,list=$('privacyRequestsList');list.replaceChildren();note('privacyRequestsStatus','Consultando…');
 try{await verifiedReader(client,id);const rows=await readOwnRows(client,'privacy_requests',privacyColumns,'id',id);await verifiedReader(client,id);rows.sort((a,b)=>String(b.created_at).localeCompare(a.created_at));note('privacyRequestsStatus',rows.length?'Acompanhe o andamento dos seus pedidos.':'Você ainda não tem solicitações de privacidade.');
 for(const row of rows){const item=requestLine(row);if(row.status==='pending'){const b=document.createElement('button');b.type='button';b.textContent='Cancelar pedido';b.onclick=()=>run(async()=>{if(!confirm('Cancelar esta solicitação?'))return;try{await verifiedReader(client,id);await updatePrivacyStatus(client,row.id,'pending','cancelled',id);await loadPrivacyRequests();note('privacyRequestsStatus','Solicitação cancelada.')}catch{note('privacyRequestsStatus','Não foi possível cancelar. Confira o estado atual.')}});item.append(b)}list.append(item)}
 }catch{list.replaceChildren();note('privacyRequestsStatus','Não foi possível consultar seus pedidos. Tente novamente.')}
}
async function requestPrivacy(kind,details){
 if(!user)return;const id=user.id;
 if(kind==='deletion'&&!confirm('Solicitar exclusão da conta? Este pedido será registrado para análise, sem apagar dados imediatamente.'))return;
 note('privacyRequestStatus','Registrando solicitação…');
 try{const data=await submitOwnPrivacy(client,id,kind,details);note('privacyRequestStatus','Solicitação registrada. Acompanhe o andamento abaixo.');if(kind==='correction')$('privacyCorrectionText').value='';await loadPrivacyRequests()}catch(e){note('privacyRequestStatus',e?.code==='23505'?'Você já tem uma solicitação desse tipo em andamento.':'Não foi possível confirmar o registro. Tente novamente.');await loadPrivacyRequests()}
}
async function loadAdminPrivacy(){
 if(!isAdmin||!user)return;const id=user.id,list=$('adminPrivacyList');list.replaceChildren();note('adminPrivacyStatus','Consultando…');
 try{await verifiedReader(client,id);const {data,error}=await client.from('privacy_requests').select(privacyColumns).in('status',['pending','reviewing']).order('created_at',{ascending:true}).limit(100);if(error||!Array.isArray(data))throw Error();await verifiedReader(client,id);note('adminPrivacyStatus',data.length?data.length+' solicitação(ões) em andamento.':'Nenhuma solicitação em andamento.');
 for(const row of data){const item=requestLine(row,true),actions=document.createElement('div');actions.className='actions';for(const [next,label] of (row.status==='pending'?[['reviewing','Em análise'],['completed','Concluído'],['declined','Não atendido']]:[['completed','Concluído'],['declined','Não atendido']])){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>run(async()=>{if(next==='completed'&&!confirm('Você efetivamente atendeu esta solicitação? Marcar como concluída não altera nem exclui os dados por si só.'))return;if(next==='declined'&&!confirm('Marcar solicitação como não atendida?'))return;try{await verifiedReader(client,id);await updatePrivacyStatus(client,row.id,row.status,next);await loadAdminPrivacy()}catch{note('adminPrivacyStatus','Não foi possível atualizar. Recarregue a lista.')}});actions.append(b)}item.append(actions);list.append(item)}
 }catch{list.replaceChildren();note('adminPrivacyStatus','Não foi possível consultar os pedidos.')}
}
$('privacyCorrectionForm').onsubmit=e=>{e.preventDefault();run(()=>requestPrivacy('correction',$('privacyCorrectionText').value))};
$('privacyDeleteRequest').onclick=()=>run(()=>requestPrivacy('deletion',null));
$('refreshPrivacyRequests').onclick=()=>run(loadPrivacyRequests);
$('refreshAdminPrivacy').onclick=()=>run(loadAdminPrivacy);
$('adminPrivacy').addEventListener('toggle',()=>{if($('adminPrivacy').open)loadAdminPrivacy()});
$('privacidade-dados').addEventListener('toggle',()=>{if($('privacidade-dados').open&&user)loadPrivacyRequests()});
async function requestEmailChange(c,id,next,redirectTo){
 const member=await verifiedReader(c,id);if(!member.email||!member.email_confirmed_at)throw Error('O e-mail atual não está confirmado.');
 next=String(next||'').trim();if(!next||next.length>254||next.toLowerCase()===member.email.toLowerCase())throw Error('Informe um novo e-mail.');
 const {error}=await c.auth.updateUser({email:next},{emailRedirectTo:redirectTo});if(error)throw error;return true;
}
$('changeEmailForm').onsubmit=e=>{e.preventDefault();run(async()=>{if(!user)return;const id=user.id,next=$('newAccountEmail').value.trim();if(!next||next.toLowerCase()===String(user.email||'').toLowerCase()){note('changeEmailStatus','Informe um e-mail diferente do atual.');return}if(!confirm('Solicitar alteração para '+next+'? Confira a digitação e siga as confirmações enviadas pelo serviço.'))return;try{await requestEmailChange(client,id,next,redirect);$('newAccountEmail').value='';note('changeEmailStatus','Solicitação aceita pelo serviço. Confira as mensagens de confirmação nos endereços envolvidos. A entrega de e-mails ainda está em testes. Se não receber, registre um pedido de correção.')}catch{note('changeEmailStatus','Não foi possível iniciar a alteração. Confira se o endereço atual está confirmado ou registre um pedido de correção abaixo.')}})};
async function showSession(){const r=await client.auth.getSession();if(r.error)throw r.error;if(!r.data.session){user=null;$('guest').hidden=false;$('signed').hidden=true;status('');return}
const verified=await client.auth.getUser();if(verified.error||!verified.data.user){user=null;$('guest').hidden=false;$('signed').hidden=true;status('Não foi possível validar a sessão. Entre novamente.',true);return}
user=verified.data.user;$('guest').hidden=true;$('signed').hidden=false;$('accountEmail').textContent=user.email||'Conta do leitor';$('passwordBox').hidden=!needsPassword;status(needsPassword?'Defina sua senha para voltar quando quiser.':'Você está conectado.');
if(needsPassword)$('newPassword').focus();else if(location.hash==='#privacidade-dados'){const panel=$('privacidade-dados');panel.open=true;requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}))}
renderSync();if(D.enabled(user.id))await doSync();await loadAccess();}
async function loadAccess(){if(!user)return;try{
const [access,membership,sales,release]=await Promise.all([client.from('book_access').select('book_slug,approved_at').eq('user_id',user.id),client.from('library_admins').select('user_id').eq('user_id',user.id).maybeSingle(),client.from('library_sales').select('enabled,pix_key,amount_cents').eq('book_slug','voronova').maybeSingle(),client.from('library_releases').select('released').eq('book_slug','voronova').maybeSingle()]);
if(access.error)throw access.error;isReleased=release.data?.released===true;
const has=(access.data||[]).some(x=>x.book_slug==='voronova'),admin=!!membership.data;
note('accessStatus',has?(isReleased?'Voronova · acesso aprovado.':'Voronova · acesso aprovado, aguardando lançamento.'):admin?'Prévia privada da autora disponível.':'Você ainda não possui livros adquiridos.');
$('readVoronova').hidden=!(has||admin);$('readVoronova').textContent=admin?'Conferir leitura do Voronova':isReleased?'Ler Voronova':'Consultar lançamento';
$('saleNotice').textContent=sales.data?.enabled?'Compra via Pix · R$ 5,99.':'Voronova: venda ainda desativada.';
$('adminBox').hidden=!admin;isAdmin=admin;saleSettings=sales.data;if(admin){renderSales();await Promise.all([loadOrders(),loadGuestOrders()]);}
}catch(e){note('accessStatus','Não foi possível consultar seus acessos. Tente novamente mais tarde.')}}
async function loadOrders(){
 const panel=$('ordersList');panel.replaceChildren();note('ordersStatus','Consultando pedidos…');
 const {data,error}=await client.from('book_orders').select('id,buyer_email,payer_name,payment_reference,amount_cents,status,created_at,approved_at,declared_at,self_declared_access_at').order('created_at',{ascending:false}).limit(100);
 if(error){note('ordersStatus','Não foi possível abrir os pedidos.');return}note('ordersStatus',data?.length?'Declarações liberam o acesso, mas não comprovam recebimento. Confira o Nubank antes de confirmar um Pix.':'Nenhum pedido recebido.');
 for(const o of data||[]){const item=document.createElement('div');item.className='order-row';const title=document.createElement('strong');title.textContent='Voronova · R$ '+(o.amount_cents/100).toFixed(2).replace('.',',');const email=document.createElement('p');email.className='email';email.textContent=o.buyer_email;const details=document.createElement('p');details.className='small';details.textContent='Pagador: '+o.payer_name+' · '+new Date(o.created_at).toLocaleString('pt-BR')+(o.payment_reference?' · Referência: '+o.payment_reference:'');const state=document.createElement('p');state.className='small';state.textContent=o.status==='pending'?(o.self_declared_access_at?'Acesso liberado por declaração · Pix não confirmado':'Aguardando conferência'):o.status==='approved'?'Pix confirmado pela autora':'Pedido não aprovado';item.append(title,email,details,state);
 if(o.status==='pending'){const approve=document.createElement('button');approve.type='button';approve.textContent=o.self_declared_access_at?'Registrar Pix confirmado':'Confirmar Pix e liberar';approve.onclick=()=>run(async()=>{if(!confirm('Você conferiu o Pix de R$ 5,99 deste pedido no Nubank? Ao confirmar, o livro será liberado para esta conta.'))return;const result=await client.from('book_orders').update({status:'approved'}).eq('id',o.id).eq('status','pending').select('status,approved_at').single();if(result.error||result.data?.status!=='approved'){note('ordersStatus','Não foi possível liberar. Confira e tente novamente.');return}await loadOrders();note('ordersStatus','Pagamento confirmado e leitura liberada.');});item.append(approve);}
 panel.append(item);
 }
}

function renderSales(){const on=!!saleSettings?.enabled;note('salesSetting',saleSettings?(isReleased?'Livro lançado · ':'Livro ainda não lançado · ')+'Vendas '+(on?'ativas':'pausadas')+' · chave Pix final '+String(saleSettings.pix_key).slice(-5):'Não foi possível consultar a configuração.');$('toggleSales').hidden=!saleSettings;$('toggleSales').textContent=on?'Pausar novas vendas':isReleased?'Ativar vendas':'Lançar livro e ativar vendas'}
$('toggleSales').onclick=()=>run(async()=>{if(!isAdmin||!saleSettings)return;const next=!saleSettings.enabled;if(!confirm(next?'Confirme que verificou no Nubank que a chave Pix '+saleSettings.pix_key+' pertence à sua conta e que deseja '+(isReleased?'reativar as vendas de Voronova':'LANÇAR Voronova e liberar a leitura dos pedidos aprovados')+' por R$ 5,99.':'Pausar novas vendas? Os códigos já aprovados continuarão funcionando.'))return;const {data,error}=await client.from('library_sales').update({enabled:next}).eq('book_slug','voronova').select('enabled,pix_key,amount_cents').single();if(error){note('salesSetting','Não foi possível atualizar as vendas.');return}saleSettings=data;if(data.enabled)isReleased=true;renderSales();note('saleNotice',data.enabled?'Compra via Pix · R$ 5,99.':'Voronova: venda desativada.')})
async function loadGuestOrders(){
 const panel=$('guestOrdersList');panel.replaceChildren();note('guestOrdersStatus','Consultando pedidos…');
 const {data,error}=await client.from('guest_book_orders').select('id,payer_name,payment_reference,amount_cents,status,created_at,submitted_at,approved_at').in('status',['pending','approved','declined']).order('submitted_at',{ascending:false}).limit(100);
 if(error){note('guestOrdersStatus','Não foi possível consultar pedidos por código.');return}
 note('guestOrdersStatus',data?.length?'Pedidos recebidos: '+data.length:'Nenhum pedido recebido.');
 for(const o of data||[]){const item=document.createElement('div');item.className='order-row';const title=document.createElement('strong');title.textContent='Voronova · R$ '+(o.amount_cents/100).toFixed(2).replace('.',',');const details=document.createElement('p');details.textContent='Pagador: '+o.payer_name;const ref=document.createElement('p');ref.className='small';ref.textContent='Pedido: '+o.id+' · '+new Date(o.submitted_at||o.created_at).toLocaleString('pt-BR')+(o.payment_reference?' · Referência Pix: '+o.payment_reference:'');const state=document.createElement('p');state.className='small';state.textContent=o.status==='pending'?'Aguardando conferência':o.status==='approved'?'Código liberado':'Pedido não aprovado';item.append(title,details,ref,state);
 if(o.status==='pending'){const approve=document.createElement('button');approve.type='button';approve.textContent='Confirmar Pix e liberar código';approve.onclick=()=>run(async()=>{if(!confirm('Você conferiu no Nubank o Pix de R$ 5,99 deste pedido e ele ainda não foi utilizado em outro pedido? A confirmação libera o livro para o código do comprador.'))return;const r=await client.from('guest_book_orders').update({status:'approved'}).eq('id',o.id).eq('status','pending').select('status,approved_at').single();if(r.error||r.data?.status!=='approved'){note('guestOrdersStatus','Não foi possível liberar o código.');return}await loadGuestOrders();note('guestOrdersStatus','Pagamento confirmado. Código de leitura liberado.');});item.append(approve);}
 panel.append(item);
 }
}
$('refreshGuestOrders').onclick=()=>run(loadGuestOrders);

function renderSync(){if(!user)return;const on=D.enabled(user.id);$('syncEnable').textContent=on?'Pausar sincronização':'Ativar sincronização';$('syncNow').hidden=!on;note('syncStatus',on?'Sincronização ativada neste dispositivo.':'Dados desta conta guardados neste dispositivo.')}
async function doSync(){if(!user)return;note('syncStatus','Sincronizando…');try{await D.sync(user.id);note('syncStatus','Dados sincronizados.')}catch(e){note('syncStatus','Ainda não foi possível sincronizar. Seus dados locais foram preservados; tente novamente mais tarde.')}}
$('loginTab').onclick=()=>setMode('login');$('signupTab').onclick=()=>setMode('signup');$('forgot').onclick=()=>setMode(mode==='reset'?'login':'reset');
$('authForm').onsubmit=e=>{e.preventDefault();run(async()=>{const email=$('email').value.trim(),password=$('password').value;if(!captchaToken){status('Aguarde a verificação de segurança e tente novamente.',true);return}const token=captchaToken;captchaToken='';try{status('Aguarde…');if(mode==='reset'){const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect,captchaToken:token});if(error)throw error;status('Ih, esqueceu a senha? Acontece nas melhores histórias. Se o endereço puder receber mensagens, o link de recuperação chegará por e-mail.');return}
if(mode==='signup'){const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect,captchaToken:token}});if(error)throw error;$('password').value='';if(data.session){await showSession();return}status('Você existe mesmo? Não vamos abrir uma investigação. Confira seu e-mail para confirmar o cadastro. O envio ainda está em teste.');return}
const {error}=await client.auth.signInWithPassword({email,password,options:{captchaToken:token}});if(error)throw error;$('password').value='';await showSession()}finally{if(!user)resetCaptcha()}})}
$('newPasswordForm').onsubmit=e=>{e.preventDefault();run(async()=>{if(!user)return;const {error}=await client.auth.updateUser({password:$('newPassword').value});if(error){note('passwordStatus',explain(error));return}$('newPassword').value='';needsPassword=false;$('passwordBox').hidden=true;status('Senha nova, mesma história. Sua conta está pronta para entrar com e-mail e senha.')})}
$('signout').onclick=()=>run(async()=>{if(user&&D.enabled(user.id)){try{await D.sync(user.id,{pull:false})}catch(_){}}const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.replace('/livros/conta.html')})
$('syncEnable').onclick=()=>run(async()=>{if(!user)return;const on=D.enabled(user.id);D.setEnabled(user.id,!on);renderSync();if(!on)await doSync()});
$('syncNow').onclick=()=>run(doSync);$('refreshOrders').onclick=()=>run(loadOrders);
$('importGuest').onclick=()=>run(async()=>{if(!user)return;if(!confirm('Copiar dados de leitura deste navegador para sua conta? Dados já existentes na conta não serão substituídos.'))return;if(D.enabled(user.id)){try{await D.sync(user.id)}catch(_){note('syncStatus','Não foi possível conferir os dados da conta. A importação foi adiada.');return}}const n=D.importGuest(user.id);if(D.enabled(user.id))await doSync();note('syncStatus',n?n+' tipos de dados locais importados. Abra sua estante para conferir.':'Não há novos dados locais para importar.')})
;(async()=>{try{if(!D)throw Error('storage');client=await D.client();client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')needsPassword=true});await showSession();if(!user){configureGoogle();initCaptcha();}if(hash.get('error_description')&&!user)status('Até os links têm prazo de validade. Peça um novo link de recuperação.',true);}catch(e){$('guest').hidden=true;$('signed').hidden=true;status('O serviço de conta não está disponível agora. Você ainda pode ler os livros gratuitos.',true)}})();
})();