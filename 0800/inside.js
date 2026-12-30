'use strict';
// First-party experiences. External actions only for independently operated services.
const internalGuides={
 'serra-virada':{heading:'Escolha sua praia',note:'31/12/2026 · shows simultâneos · entrada livre. Horários podem sofrer alterações.',groups:[
 ['Jacaraípe',['20h–21h30 · Taiana França','21h30–23h · Tarados em Samba','23h–00h30 · Zé Elias']],
 ['Nova Almeida',['21h–22h30 · Charles Vicentin','22h30–00h · Pagode & CIA']],
 ['Manguinhos',['21h–22h30 · Dalzy Sales','22h30–00h · Black Sete']],
 ['Bicanga',['21h–22h30 · Mistura Perfeita','22h30–00h · Priscila Ribeiro']],
 ['Carapebus',['21h–22h30 · Laila Orlande','22h30–00h · Banda Astral']],
 ['Balneário de Carapebus',['21h–22h30 · Rodrigo Bala','22h30–00h · Banda Neon']]],noExternal:true},
 'paulista':{heading:'Horários dos shows',note:'Av. Paulista, altura do nº 2355, junto às estações Consolação e Paulista. 31/12/2026; a última atração ocorre em 1º/1.',groups:[['Palco principal',['13h · Flavio Vitor','14h30 · Frei Gilson','15h45 · Padre Marcelo Rossi','17h20 · Lauana Prado','18h40 · Joelma','20h · Jão','22h · Alcione','23h20 · Péricles, Márcio Art, Salgadinho e Netinho de Paula','1h40 · Baby do Brasil']]],noExternal:true},
 'brasilia-virada':{heading:'Planeje a ida',note:'Esplanada dos Ministérios, Brasília. Shows em 31/12 e 1º/1, a partir das 15h. Léo Santana e Gabriela Rocha estão anunciados. O ingresso gratuito deve ser retirado na Sympla; sujeito a vagas.',url:'https://www.sympla.com.br/evento/reveillon-distrito-federal-2027-capital-da-felicidade/3689975',action:'Retirar ingresso gratuito'},
 'parque-es':{heading:'Prepare sua visita',note:'Rua Santa Luzia, s/n, Praia da Costa, Vila Velha. Terça a sábado: 8h–17h (entrada até 16h). Domingo: 8h–15h (entrada até 14h). Segunda: fechado. Há alterações possíveis nos feriados.',url:'https://parqueculturalcasadogovernador.byinti.com/#/ticket/',action:'Reservar ingresso gratuito'},
 'museu-serra':{heading:'Prepare sua visita',note:'Rua Cassiano Castelo, 22, Serra Sede. As páginas municipais informam horários diferentes; confirme com o museu antes de ir. Grupos precisam verificar agendamento.',noExternal:true},
 'lasar':{heading:'Prepare sua visita',note:'Quarta a segunda, 11h–19h. Fechado terça, 31/12 e 1/1. Visita individual gratuita; grupos com mediação devem agendar. Cinema não está incluído.',noExternal:true},
 'tarifa-sp':{heading:'Como aproveitar',note:'Use ônibus municipais de São Paulo nos domingos e em 1º/1/2027, sem tarifa. Metrô e trens não fazem parte desta oferta.',noExternal:true},
 'epic':{heading:'Como resgatar',steps:['Entre na sua conta Epic.','Abra a seleção de jogos gratuitos e escolha um título disponível.','Confira se o total é zero antes de confirmar; instale pelo aplicativo da Epic.'],action:'Resgatar na Epic'},
 'mec-livros':{heading:'Como ler',steps:['Escolha um título no acervo do MEC.','Siga as instruções para abrir a leitura digital.','Para ler sem sair do 0800, experimente nossa leitura curta abaixo.'],local:'leitura',action:'Abrir acervo MEC'},
 'bn-digital':{heading:'Explore o acervo',steps:['Pesquise uma obra ou tema.','Abra o item digitalizado e confira os direitos de uso.'],local:'leitura',action:'Consultar acervo'},
 'museus-online':{heading:'Experimente uma visita cultural',note:'O acervo de exposições é mantido pelo Google Arts & Culture. Não podemos copiar suas exposições ou obras sem autorização.',action:'Abrir exposição virtual'},
 'evg':{heading:'Como estudar',steps:['Escolha um curso aberto.','Faça seu cadastro e a matrícula sem cobrança.','Conclua as atividades e avaliações exigidas para obter o certificado.'],action:'Escolher curso e matricular'},
 'aprenda':{heading:'Como estudar',steps:['Escolha uma turma aberta.','Crie uma conta gratuita e matricule-se.','Conclua as atividades de acordo com os critérios da turma.'],action:'Escolher curso e matricular'},
 'senai':{heading:'Como estudar',steps:['Escolha entre proteção de dados, segurança digital e ética em IA.','Confira os critérios e faça inscrição na turma disponível.'],action:'Inscrever-se no curso'},
 'computadores':{heading:'Como estudar',steps:['Abra a página da formação.','Matricule-se gratuitamente.','Conclua atividades e avaliação para o certificado.'],action:'Fazer matrícula'}
};
const insideReads=[
 {title:'A moeda que não caiu',genre:'Microconto original',parts:['Lia encontrou uma moeda de um real dentro do bolso de uma calça que não usava havia meses. Pensou em comprar um café, mas a padaria já estava fechada. Então guardou a moeda na palma da mão e seguiu para casa.','Na esquina, o céu estava laranja. Sentou no banco da praça e viu o sol desaparecer entre dois prédios. Pela primeira vez naquela semana, não precisava fazer absolutamente nada.','Quando chegou em casa, colocou a moeda sobre a mesa. Era a mesma moeda, mas o dia já não parecia tão caro.']},
 {title:'O supermercado invisível',genre:'Guia prático original',parts:['Antes de sair, abra a geladeira e a despensa. Anote o que já existe e monte algumas refeições a partir desses itens. Você não precisa começar a lista do zero.','Compare embalagens pelo preço por quilo ou litro, não apenas pelo preço da etiqueta. Uma embalagem maior pode sair mais cara por unidade de medida. Use o comparador do 0800.','Faça uma lista com quantidades, some os valores previstos e separe os itens essenciais dos opcionais. Ao voltar, registre apenas a economia que de fato realizou.']},
 {title:'Um sábado sem comprar nada',genre:'Guia prático original',parts:['Escolha uma atividade ao ar livre, uma leitura que já tenha ou um projeto criativo em casa. Consulte horários e condições dos espaços gratuitos antes de sair.','Combine com alguém um encontro sem obrigação de consumo. Uma caminhada, um piquenique com o que já há em casa ou uma tarde de jogos podem ser suficientes.','Reserve um tempo para descobrir alguma coisa nova. O objetivo não é transformar o descanso em tarefa: é encontrar prazer sem precisar comprar mais uma coisa.']}
];
const localContent=[
 {id:'comparador-0800',title:'Compare preços de embalagens',category:'Ferramentas',source:'0800',desc:'Descubra qual produto tem o menor preço por quilo, litro ou unidade.',place:'Aqui no 0800',region:'online',conditions:'Digite os preços e quantidades nas mesmas unidades.',native:'comparador'},
 {id:'desconto-0800',title:'Calculadora de desconto',category:'Ferramentas',source:'0800',desc:'Veja o valor final e quanto um desconto realmente representa.',place:'Aqui no 0800',region:'online',conditions:'Informe o preço original e a porcentagem.',native:'desconto'},
 {id:'lista-0800',title:'Lista de compras com orçamento',category:'Ferramentas',source:'0800',desc:'Some os preços da sua lista, marque o que já comprou e acompanhe o orçamento.',place:'Aqui no 0800',region:'online',conditions:'Os dados ficam apenas neste aparelho.',native:'lista'},
 {id:'leitura-0800',title:'Leituras para qualquer hora',category:'Livros',source:'0800',desc:'Microconto e guias originais para ler sem sair daqui.',place:'Aqui no 0800',region:'online',conditions:'Leituras curtas gratuitas, criadas para o app.',native:'leitura'},
 {id:'troco-0800',title:'Desafio do troco',category:'Jogos',source:'0800',desc:'Um jogo diário de cálculo mental. Cinco rodadas, sem pagar ou instalar nada.',place:'Aqui no 0800',region:'online',conditions:'Jogo de treino sem prêmio em dinheiro.',native:'jogo'},
 {id:'aula-0800',title:'Aprenda a comparar preços',category:'Cursos',source:'0800',desc:'Uma mini-aula interativa com exemplos reais de cálculo e um teste rápido.',place:'Aqui no 0800',region:'online',conditions:'Conteúdo original de aprendizagem, sem certificado.',native:'aula'}
];
window.OPPORTUNITIES.push(...localContent);
function insideGuide(a){
 const g=internalGuides[a.id]; if(!g)return '';
 return '<section class="inside-guide"><h3>'+esc(g.heading)+'</h3>'+(g.note?'<p>'+esc(g.note)+'</p>':'')+(g.groups?g.groups.map(([name,rows])=>'<details class="schedule" open><summary>'+esc(name)+'</summary>'+rows.map(r=>'<div>'+esc(r)+'</div>').join('')+'</details>').join(''):'')+(g.steps?'<ol>'+g.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'')+(g.local?'<button class="button outline" data-native-open="'+g.local+'">Ler aqui no 0800</button>':'')+'</section>';
}
function insideExternal(a){const g=internalGuides[a.id];if(a.native||g?.noExternal)return '';return '<a class="button lime" href="'+esc(g?.url||a.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g?.action||actionFor(a))+' ↗</a><small class="inside-note">Esta etapa é realizada pela instituição responsável, fora do 0800.</small>'}
let shopping=[],shopBudget=0;try{const stored=JSON.parse(localStorage.getItem('0800-shopping')||'[]');if(Array.isArray(stored))shopping=stored;shopBudget=Number(localStorage.getItem('0800-budget')||0)||0}catch{}
let gameDay=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'}),gameState=null;
function nativeTitle(type){return localContent.find(x=>x.native===type)?.title||'Usar agora'}
function nativeOpen(type,readIndex=null){
 activeItem=null;
 const body=type==='comparador'?'<form data-native-form="comparador" class="native-form"><label>Unidade de comparação<select name="unit"><option value="kg">kg</option><option value="L">litro</option><option value="un">unidade</option></select></label><div class="native-columns"><fieldset><legend>Produto A</legend><label>Preço (R$)<input name="p1" type="number" min=".01" step=".01" required inputmode="decimal"></label><label>Quantidade na unidade escolhida<input name="q1" type="number" min=".001" step="any" required inputmode="decimal" placeholder="Ex.: 0,5 kg"></label></fieldset><fieldset><legend>Produto B</legend><label>Preço (R$)<input name="p2" type="number" min=".01" step=".01" required inputmode="decimal"></label><label>Quantidade na unidade escolhida<input name="q2" type="number" min=".001" step="any" required inputmode="decimal"></label></fieldset></div><button class="button dark">Comparar</button></form><div id="native-result" aria-live="polite"></div>':
 type==='desconto'?'<form data-native-form="desconto" class="native-form"><label>Preço original (R$)<input name="price" type="number" min="0" step=".01" required inputmode="decimal"></label><label>Desconto (%)<input name="pct" type="number" min="0" max="100" step=".01" required inputmode="decimal"></label><button class="button dark">Calcular</button></form><div id="native-result" aria-live="polite"></div>':
 type==='lista'?shoppingHTML():type==='leitura'?'<div class="reading-list">'+insideReads.map((r,i)=>'<button data-read-index="'+i+'"><small>'+esc(r.genre)+'</small><strong>'+esc(r.title)+'</strong><span>Ler agora →</span></button>').join('')+'</div>':
 type==='jogo'?gameHTML():type==='aula'?'<div class="inside-guide"><h3>O segredo é a unidade</h3><p>Uma embalagem de 500 g por R$ 7,50 custa R$ 15 por kg. Uma de 1 kg por R$ 13 custa R$ 13 por kg. Para comparar, divida o preço pela quantidade na mesma unidade.</p><p>Converta gramas em quilos dividindo por 1.000; mililitros em litros também.</p><h3>Teste rápido</h3><p>Qual produto compensa mais por quilo?</p><button class="button outline" data-quiz="a">300 g por R$ 6</button><button class="button outline" data-quiz="b">500 g por R$ 8</button><div id="native-result" aria-live="polite"></div></div>':'';
 openDialog('<span class="free">R$ 0,00 · aqui no app</span><h2>'+esc(nativeTitle(type))+'</h2>'+body);
}
function num(n){return Number.isFinite(n)?n:0}
function money(n){return n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
function shoppingHTML(){
 const total=shopping.reduce((a,b)=>a+b.price,0), done=shopping.filter(x=>x.done).reduce((a,b)=>a+b.price,0);
 return '<form class="native-form" data-native-form="budget"><label>Orçamento (R$)<input type="number" name="budget" min="0" step=".01" value="'+shopBudget+'" required></label><button class="button outline">Definir orçamento</button></form><div class="native-result"><b>'+money(total)+'</b> previsto · '+money(done)+' marcado como comprado'+(shopBudget>0?'<p>'+(total>shopBudget?'Acima do orçamento: ':'Ainda disponível: ')+money(Math.abs(shopBudget-total))+'</p>':'')+'</div><form class="native-form" data-native-form="shopping"><label>Item<input name="name" required maxlength="80" placeholder="Ex.: arroz"></label><label>Preço total estimado (R$)<input name="price" type="number" min="0" max="100000" step=".01" required></label><button class="button dark">Adicionar item</button></form><div>'+shopping.map((x,i)=>'<div class="shop-row"><label><input type="checkbox" data-shop-check="'+i+'" '+(x.done?'checked':'')+'><span>'+esc(x.name)+'</span></label><b>'+money(x.price)+'</b><button data-shop-remove="'+i+'" aria-label="Excluir item">×</button></div>').join('')+'</div>';
}
function shopSave(){localStorage.setItem('0800-shopping',JSON.stringify(shopping));localStorage.setItem('0800-budget',String(shopBudget))}
function gameQuestion(i){let seed=Array.from(gameDay).reduce((a,x)=>a*31+x.charCodeAt(0),7)>>>0;let price=10+((seed>>>((i*3)%20))+i*11)%40;let pay=price<=20?20:50;return {price,pay,answer:pay-price}}
function gameHTML(){
 let nowDay=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});if(nowDay!==gameDay){gameDay=nowDay;gameState=null}if(!gameState){try{gameState=JSON.parse(localStorage.getItem('0800-troco')||'null')}catch{}if(!gameState||gameState.day!==gameDay)gameState={day:gameDay,index:0,score:0}}
 if(gameState.index>=5)return '<div class="native-result"><b>'+gameState.score+' de 5</b><p>Desafio concluído! Amanhã tem uma nova sequência. Sua pontuação fica neste aparelho.</p></div>';
 const q=gameQuestion(gameState.index);
 return '<p>Rodada '+(gameState.index+1)+' de 5 · '+gameState.score+' acertos</p><div class="native-result"><p>Compra: '+money(q.price)+'</p><b>Pagou '+money(q.pay)+'</b><p>Quanto deve receber de troco?</p></div><form class="native-form" data-native-form="game"><label>Troco (R$)<input name="answer" required type="number" min="0" step=".01" inputmode="decimal"></label><button class="button dark">Responder</button></form><div id="native-result" aria-live="polite"></div>';
}
document.addEventListener('submit',e=>{
 const type=e.target.dataset.nativeForm;if(!type)return;e.preventDefault();const f=new FormData(e.target), n=k=>Number(f.get(k)), out=document.querySelector('#native-result');
 if(type==='comparador'){let a=n('p1')/n('q1'),b=n('p2')/n('q2'),unit=f.get('unit');out.innerHTML='<div class="native-result"><b>'+((Math.abs(a-b)<.00001)?'Mesmo preço':a<b?'Produto A compensa mais':'Produto B compensa mais')+'</b><p>A: '+money(a)+'/'+esc(unit)+' · B: '+money(b)+'/'+esc(unit)+'</p></div>'}
 if(type==='desconto'){let p=n('price'),d=p*n('pct')/100;out.innerHTML='<div class="native-result"><b>'+money(p-d)+'</b><p>Desconto de '+money(d)+'</p></div>'}
 if(type==='budget'){shopBudget=num(n('budget'));shopSave();nativeOpen('lista')}
 if(type==='shopping'){shopping.push({name:String(f.get('name')).trim(),price:num(n('price')),done:false});shopSave();nativeOpen('lista')}
 if(type==='game'){let q=gameQuestion(gameState.index),correct=Math.abs(n('answer')-q.answer)<.001;gameState.index++;if(correct)gameState.score++;localStorage.setItem('0800-troco',JSON.stringify(gameState));nativeOpen('jogo');notify(correct?'Acertou!':'O troco era '+money(q.answer))}
});
document.addEventListener('change',e=>{if(e.target.matches('[data-shop-check]')){let x=shopping[Number(e.target.dataset.shopCheck)];if(x){x.done=e.target.checked;shopSave();nativeOpen('lista')}}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.nativeOpen)nativeOpen(d.nativeOpen);
 if('nativeScroll' in d)document.querySelector('#usar-agora').scrollIntoView({behavior:'smooth'});
 if('shopRemove' in d){shopping.splice(Number(d.shopRemove),1);shopSave();nativeOpen('lista')}
 if('readIndex' in d){let r=insideReads[Number(d.readIndex)];if(r)openDialog('<button class="button outline" data-native-open="leitura">← Todas as leituras</button><small>'+esc(r.genre)+'</small><h2>'+esc(r.title)+'</h2><article class="reader">'+r.parts.map(p=>'<p>'+esc(p)+'</p>').join('')+'</article>')}
 if(d.quiz){let out=document.querySelector('#native-result');out.innerHTML='<div class="native-result"><b>'+(d.quiz==='b'?'Acertou!':'Quase!')+'</b><p>O primeiro custa R$ 20/kg; o segundo custa R$ 16/kg. O segundo sai mais barato.</p></div>'}
});
function mountNative(){const box=document.querySelector('#native-items'),extra=document.querySelector('#native-extra');const row=a=>'<button class="native-card" data-native-open="'+a.native+'"><span><strong>'+esc(a.title)+'</strong><small>'+esc(a.desc)+'</small></span><b aria-hidden="true">›</b></button>';if(box)box.innerHTML=localContent.slice(0,3).map(row).join('');if(extra)extra.innerHTML=localContent.slice(3).map(row).join('')}
