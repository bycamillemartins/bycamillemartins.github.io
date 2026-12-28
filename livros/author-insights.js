(() => {
'use strict';
const panel=document.getElementById('authorInsights'),admin=document.getElementById('adminBox');if(!panel||!admin)return;
const $=id=>document.getElementById(id),ENDPOINT='https://qunugdtpztdeipipcqvo.supabase.co/functions/v1/library-insights',KEY='sb_publishable_noBSEVSZEb6SSNVTeFnkaQ_PqsdsK0J';
const labels={biblioteca:'Biblioteca',criatura:'Criatura',linger:'Linger',voronova:'Voronova','por-que-ainda-arde':'Por que ainda arde?'},fmt=n=>new Intl.NumberFormat('pt-BR').format(Number(n)||0);
let revision=0;
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function metric(name,n){const x=el('div','insight-metric');x.append(el('span','small',name),el('strong','',fmt(n)));return x}
function clear(){revision++;$('insightOverview').replaceChildren();$('insightBooks').replaceChildren();$('insightChapters').replaceChildren();$('insightPush').replaceChildren();$('insightStatus').textContent='';$('insightRefresh').disabled=false}
function render(d){
 const rows=Array.isArray(d.events)?d.events:[],push=d.push||{},sum=(events,b)=>rows.filter(r=>events.includes(r.event)&&(!b||b===r.book_slug)).reduce((a,r)=>a+(Number(r.count)||0),0);
 $('insightOverview').replaceChildren(metric('Visitas registradas',sum(['visit'])),metric('Leituras iniciadas',sum(['read_start'])),metric('Sessões que chegaram ao final',sum(['finish'])),metric('Cliques em PDF/EPUB',sum(['download_pdf','download_epub'])));
 const books=$('insightBooks');books.replaceChildren();
 for(const b of Object.keys(labels).filter(b=>b!=='biblioteca')){
  const card=el('article','insight-book');card.append(el('h3','',labels[b]));
  const info=el('div','insight-grid');const started=sum(['read_start'],b),finished=sum(['finish'],b);
  info.append(metric('Visitas',sum(['visit'],b)),metric('Leituras iniciadas',started),metric('Chegaram ao final',finished),metric('Marcaram favorito',sum(['favorite'],b)),metric('PDF',sum(['download_pdf'],b)),metric('EPUB',sum(['download_epub'],b)));card.append(info);
  if(started){const steps=el('div','insight-steps');for(const [event,label] of [['progress_25','25%'],['progress_50','50%'],['progress_75','75%'],['finish','Final']]){const line=el('div','insight-step');line.append(el('span','small',label),el('strong','',fmt(sum([event],b))));steps.append(line)}card.append(steps)}
  books.append(card)
 }
 const list=$('insightChapters');list.replaceChildren();
 for(const b of ['criatura','por-que-ainda-arde']){
  const ranks=rows.filter(r=>r.book_slug===b&&r.event==='chapter').sort((a,c)=>Number(c.count)-Number(a.count)).slice(0,5);
  if(!ranks.length)continue;const section=el('section','insight-book');section.append(el('h3','',labels[b]));
  for(const r of ranks){const title=b==='criatura'?(r.unit===1?'Prólogo':'Capítulo '+(Number(r.unit)-1)):'Página '+r.unit;const line=el('div','insight-rank');line.append(el('span','',title),el('strong','',fmt(r.count)));section.append(line)}list.append(section)
 }
 if(!list.children.length)list.append(el('p','small','Ainda não há seções de leitura contabilizadas.'));
 const del=Array.isArray(d.push_results)?d.push_results:[];const totalStatus=key=>del.filter(r=>r.result===key).reduce((n,r)=>n+Number(r.count||0),0);
 $('insightPush').replaceChildren(metric('Aparelhos inscritos em novidades',push.news_devices),metric('Sem conta',push.guest_devices),metric('Com conta',push.account_devices),metric('Lembretes pessoais',push.reminder_devices),metric('Envios aceitos pelo serviço',totalStatus('sent')),metric('Envios com falha',totalStatus('failed')));
 $('insightStatus').textContent='Período: '+String(d.from||'').split('-').reverse().join('/')+' a '+String(d.to||'').split('-').reverse().join('/')+'. Atualizado agora.';
}
async function load(){
 if(admin.hidden)return;const run=++revision;const button=$('insightRefresh');button.disabled=true;$('insightStatus').textContent='Consultando os números…';
 try{
  const c=await window.ReaderData.client();const {data,error}=await c.auth.getSession();if(error||!data.session)throw Error('Entre na conta da autora novamente.');
  const r=await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',apikey:KEY,Authorization:'Bearer '+data.session.access_token},body:JSON.stringify({action:'dashboard',days:Number($('insightRange').value)}),cache:'no-store'});
  if(!r.ok)throw Error(r.status===403?'Este painel só pode ser aberto pela conta da autora, com a verificação de segurança exigida.':'Não foi possível consultar as estatísticas.');
  const d=await r.json();if(run!==revision||admin.hidden)return;const current=(await c.auth.getSession()).data.session;if(!current||current.user.id!==data.session.user.id)return;render(d)
 }catch(e){if(run===revision&&!admin.hidden)$('insightStatus').textContent=e.message||'Não foi possível consultar agora.'}
 finally{if(run===revision)button.disabled=false}
}
$('insightRefresh').onclick=load;$('insightRange').onchange=load;new MutationObserver(()=>{if(admin.hidden)clear();else load()}).observe(admin,{attributes:true,attributeFilter:['hidden']});if(!admin.hidden)load();
})();