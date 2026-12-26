(() => {
'use strict';
const $=id=>document.getElementById(id), D=window.ReaderData, redirect=location.origin+'/livros/';
let client,user,mode='login',busy=false,needsPassword=false;
const hash=new URLSearchParams(location.hash.slice(1));
needsPassword=['invite','recovery'].includes(hash.get('type'));
function status(msg,err=false){$('globalStatus').textContent=msg;$('globalStatus').dataset.error=String(err)}
function note(id,msg){$(id).textContent=msg}
function setMode(m){mode=m;$('loginTab').setAttribute('aria-pressed',String(m==='login'));$('signupTab').setAttribute('aria-pressed',String(m==='signup'));$('password').hidden=m==='reset';$('passwordLabel').hidden=m==='reset';$('password').required=m!=='reset';$('password').minLength=m==='signup'?8:6;$('password').autocomplete=m==='signup'?'new-password':'current-password';$('submitAuth').textContent=m==='signup'?'Criar conta':m==='reset'?'Enviar link de recuperação':'Entrar';$('forgot').textContent=m==='reset'?'Voltar para entrar':'Esqueci minha senha';$('trialNote').hidden=m==='login';status('')}
async function configureGoogle(){try{$('googleAuth').hidden=!(await D.providerEnabled('google'))}catch(_){$('googleAuth').hidden=true}}
$('googleLogin').onclick=()=>run(async()=>{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect}});if(error)throw error});
function explain(e){const msg=String(e?.message||'').toLowerCase();if(/rate limit|too many|over_email_send_rate/.test(msg))return 'Muitas tentativas. Aguarde e tente novamente mais tarde.';if(/email not confirmed/.test(msg))return 'Confirme seu e-mail antes de entrar.';if(/invalid login|invalid credentials/.test(msg))return 'Não foi possível entrar. Confira o e-mail e a senha.';if(/email.*(send|deliver|authoriz)|smtp/.test(msg))return 'O envio de e-mails está em fase de testes. A mensagem pode não chegar.';if(/weak password|password.*characters/.test(msg))return 'Escolha uma senha com pelo menos oito caracteres.';return 'Não foi possível concluir. Confira sua conexão e tente novamente.'}
async function run(fn){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn()}catch(e){status(explain(e),true)}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false)}}
async function showSession(){const r=await client.auth.getSession();if(r.error)throw r.error;if(!r.data.session){user=null;$('guest').hidden=false;$('signed').hidden=true;status('');return}
const verified=await client.auth.getUser();if(verified.error||!verified.data.user){user=null;$('guest').hidden=false;$('signed').hidden=true;status('Não foi possível validar a sessão. Entre novamente.',true);return}
user=verified.data.user;$('guest').hidden=true;$('signed').hidden=false;$('accountEmail').textContent=user.email||'Conta do leitor';$('passwordBox').hidden=!needsPassword;status(needsPassword?'Defina sua senha para voltar quando quiser.':'Você está conectado.');
if(needsPassword)$('newPassword').focus();
renderSync();if(D.enabled(user.id))await doSync();await loadAccess();}
async function loadAccess(){if(!user)return;try{
const [access,membership,sales]=await Promise.all([client.from('book_access').select('book_slug,approved_at').eq('user_id',user.id),client.from('library_admins').select('user_id').eq('user_id',user.id).maybeSingle(),client.from('library_sales').select('enabled').eq('book_slug','voronova').maybeSingle()]);
if(access.error)throw access.error;
const has=(access.data||[]).some(x=>x.book_slug==='voronova'),admin=!!membership.data;
note('accessStatus',has?'Voronova · acesso aprovado.':admin?'Prévia privada da autora disponível.':'Você ainda não possui livros adquiridos.');
$('readVoronova').hidden=!(has||admin);$('readVoronova').textContent=admin&&!has?'Conferir leitura do Voronova':'Ler Voronova';
$('saleNotice').textContent=sales.data?.enabled?'Compra via Pix · R$ 5,99.':'Voronova: venda ainda desativada.';
$('adminBox').hidden=!admin;if(admin)await loadOrders();
}catch(e){note('accessStatus','Não foi possível consultar seus acessos. Tente novamente mais tarde.')}}
async function loadOrders(){
 const panel=$('ordersList');panel.replaceChildren();note('ordersStatus','Consultando pedidos…');
 const {data,error}=await client.from('book_orders').select('id,buyer_email,payer_name,payment_reference,amount_cents,status,created_at,approved_at').order('created_at',{ascending:false}).limit(100);
 if(error){note('ordersStatus','Não foi possível abrir os pedidos.');return}note('ordersStatus',data?.length?'Confira cada Pix no seu Nubank antes de liberar.':'Nenhum pedido recebido.');
 for(const o of data||[]){const item=document.createElement('div');item.className='order-row';const title=document.createElement('strong');title.textContent='Voronova · R$ '+(o.amount_cents/100).toFixed(2).replace('.',',');const email=document.createElement('p');email.className='email';email.textContent=o.buyer_email;const details=document.createElement('p');details.className='small';details.textContent='Pagador: '+o.payer_name+' · '+new Date(o.created_at).toLocaleString('pt-BR')+(o.payment_reference?' · Referência: '+o.payment_reference:'');const state=document.createElement('p');state.className='small';state.textContent=o.status==='pending'?'Aguardando conferência':o.status==='approved'?'Acesso liberado':'Pedido não aprovado';item.append(title,email,details,state);
 if(o.status==='pending'){const approve=document.createElement('button');approve.type='button';approve.textContent='Confirmar Pix e liberar';approve.onclick=()=>run(async()=>{if(!confirm('Você conferiu o Pix de R$ 5,99 deste pedido no Nubank? Ao confirmar, o livro será liberado para esta conta.'))return;const result=await client.from('book_orders').update({status:'approved'}).eq('id',o.id).eq('status','pending').select('status,approved_at').single();if(result.error||result.data?.status!=='approved'){note('ordersStatus','Não foi possível liberar. Confira e tente novamente.');return}await loadOrders();note('ordersStatus','Pagamento confirmado e leitura liberada.');});item.append(approve);}
 panel.append(item);
 }
}
function renderSync(){if(!user)return;const on=D.enabled(user.id);$('syncEnable').textContent=on?'Pausar sincronização':'Ativar sincronização';$('syncNow').hidden=!on;note('syncStatus',on?'Sincronização ativada neste dispositivo.':'Dados desta conta guardados neste dispositivo.')}
async function doSync(){if(!user)return;note('syncStatus','Sincronizando…');try{await D.sync(user.id);note('syncStatus','Dados sincronizados.')}catch(e){note('syncStatus','Ainda não foi possível sincronizar. Seus dados locais foram preservados; tente novamente mais tarde.')}}
$('loginTab').onclick=()=>setMode('login');$('signupTab').onclick=()=>setMode('signup');$('forgot').onclick=()=>setMode(mode==='reset'?'login':'reset');
$('authForm').onsubmit=e=>{e.preventDefault();run(async()=>{const email=$('email').value.trim(),password=$('password').value;status('Aguarde…');if(mode==='reset'){const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect});if(error)throw error;status('Se o endereço puder receber mensagens, o link de recuperação chegará por e-mail.');return}
if(mode==='signup'){const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}});if(error)throw error;$('password').value='';if(data.session){await showSession();return}status('Confira seu e-mail para confirmar o cadastro. O envio ainda está em teste.');return}
const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;$('password').value='';await showSession()})}
$('newPasswordForm').onsubmit=e=>{e.preventDefault();run(async()=>{if(!user)return;const {error}=await client.auth.updateUser({password:$('newPassword').value});if(error){note('passwordStatus',explain(error));return}$('newPassword').value='';needsPassword=false;$('passwordBox').hidden=true;status('Senha definida. Sua conta está pronta para entrar com e-mail e senha.')})}
$('signout').onclick=()=>run(async()=>{if(user&&D.enabled(user.id)){try{await D.sync(user.id,{pull:false})}catch(_){}}const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.replace('/livros/conta.html')})
$('syncEnable').onclick=()=>run(async()=>{if(!user)return;const on=D.enabled(user.id);D.setEnabled(user.id,!on);renderSync();if(!on)await doSync()});
$('syncNow').onclick=()=>run(doSync);$('refreshOrders').onclick=()=>run(loadOrders);
$('importGuest').onclick=()=>run(async()=>{if(!user)return;if(!confirm('Copiar dados de leitura deste navegador para sua conta? Dados já existentes na conta não serão substituídos.'))return;if(D.enabled(user.id)){try{await D.sync(user.id)}catch(_){note('syncStatus','Não foi possível conferir os dados da conta. A importação foi adiada.');return}}const n=D.importGuest(user.id);if(D.enabled(user.id))await doSync();note('syncStatus',n?n+' tipos de dados locais importados. Abra sua estante para conferir.':'Não há novos dados locais para importar.')})
;(async()=>{try{if(!D)throw Error('storage');client=await D.client();client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')needsPassword=true});await showSession();if(!user)configureGoogle();if(hash.get('error_description')&&!user)status('Este link pode ter expirado. Peça um novo link de recuperação.',true);}catch(e){$('guest').hidden=true;$('signed').hidden=true;status('O serviço de conta não está disponível agora. Você ainda pode ler os livros gratuitos.',true)}})();
})();