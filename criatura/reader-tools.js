(() => {
  'use strict';
  const prefix='criatura-notebook-v1-';
  const keys={marks:prefix+'marks',favorites:prefix+'favorites',diary:prefix+'diary'};
  let storageBroken=false;
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
  const state={marks:read(keys.marks,[]),favorites:read(keys.favorites,[]),diary:read(keys.diary,'')};
  if(!Array.isArray(state.marks))state.marks=[];
  if(!Array.isArray(state.favorites))state.favorites=[];
  if(typeof state.diary!=='string')state.diary='';
  function write(kind){try{localStorage.setItem(keys[kind],JSON.stringify(state[kind]));return true}catch{storageBroken=true;return false}}
  const original=new Map();
  document.querySelectorAll('.reading-page > section[id^="cap-"]').forEach(section=>{
    section.querySelectorAll('p').forEach((p,i)=>{
      p.dataset.paragraph=section.id+'-'+i;
      original.set(p.dataset.paragraph,p.textContent);
    });
  });
  const chapterLabel=id=>document.querySelector('#'+id.split('-').slice(0,2).join('-')+' h1')?.textContent||'Criatura';
  const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const escapeMarkup=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function applyMarks(root){
    root.querySelectorAll('p[data-paragraph]').forEach(p=>{
      const text=original.get(p.dataset.paragraph);
      if(text===undefined)return;
      const relevant=state.marks.filter(m=>m.paragraph===p.dataset.paragraph&&Number.isInteger(m.start)&&Number.isInteger(m.end)&&m.start>=0&&m.end>m.start&&m.end<=text.length);
      const bounds=[0,text.length,...relevant.flatMap(m=>[m.start,m.end])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v!==a[i-1]);
      const fragment=document.createDocumentFragment();
      for(let i=1;i<bounds.length;i++){
        const a=bounds[i-1],b=bounds[i],piece=text.slice(a,b);
        if(relevant.some(m=>m.start<=a&&m.end>=b)){const mark=document.createElement('mark');mark.textContent=piece;fragment.append(mark)}
        else fragment.append(document.createTextNode(piece));
      }
      if(p.textContent!==text||p.querySelector('mark')||relevant.length)p.replaceChildren(fragment);
    });
  }
  window.CriaturaNotebook={applyMarks};
  function updateMarks(){
    document.querySelectorAll('.reading-page > section[id^="cap-"]').forEach(applyMarks);
    window.dispatchEvent(new Event('criatura:mark-changed'));
  }
  applyMarks(document.querySelector('.reading-page'));
  const dialog=document.createElement('dialog');dialog.className='notebook';
  dialog.setAttribute('aria-labelledby','notebook-heading');
  dialog.innerHTML='<div class="notebook-head"><h2 id="notebook-heading">Meu caderno</h2><button id="notebook-close" type="button" aria-label="Fechar caderno">×</button></div><p class="notebook-private">Seu caderno fica neste navegador. Nada é enviado à autora ou ao Analytics. Dispositivos compartilhados podem acessar estes dados.</p><nav class="notebook-tabs" aria-label="Seções do caderno"><button type="button" data-tab="favorites">Favoritos</button><button type="button" data-tab="marks">Marca-textos</button><button type="button" data-tab="diary">Diário</button><button type="button" data-tab="fragments">Fragmentos</button></nav><div id="notebook-body"></div><p id="notebook-status" role="status"></p>';
  document.body.append(dialog);
  const content=dialog.querySelector('#notebook-body'),status=dialog.querySelector('#notebook-status');
  const toolbar=document.createElement('div');toolbar.className='selection-tools';toolbar.hidden=true;
  toolbar.setAttribute('aria-label','Ações para o trecho selecionado');
  toolbar.innerHTML='<button type="button" data-action="mark">Marcar</button><button type="button" data-action="favorite">Favoritar</button><button type="button" data-action="share">Cartão</button><button type="button" data-action="close" aria-label="Fechar opções">×</button><span role="status"></span>';
  document.body.append(toolbar);
  const tools=document.querySelector('#readerTools');
  let selected=null,tab='favorites',selectionTimer=0;
  function capture(){
    const sel=window.getSelection();
    if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
    const range=sel.getRangeAt(0);
    const scope=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer:range.commonAncestorContainer.parentElement;
    if(!scope?.closest('.reading-page')||scope.closest('.curl-layer,.book-flip,[hidden]'))return null;
    const items=[];
    const root=scope.closest('.book-reader-track')||scope.closest('.reading-page');
    for(const p of root.querySelectorAll('p[data-paragraph]')){
      if(p.closest('[hidden],.curl-layer,.book-flip')||!range.intersectsNode(p))continue;
      const r=document.createRange();r.selectNodeContents(p);
      const trim=r.cloneRange();let start=0,end=p.textContent.length;
      if(p.contains(range.startContainer)){trim.setEnd(range.startContainer,range.startOffset);start=trim.toString().length;}
      if(p.contains(range.endContainer)){trim.selectNodeContents(p);trim.setEnd(range.endContainer,range.endOffset);end=trim.toString().length;}
      if(end>start)items.push({paragraph:p.dataset.paragraph,start,end,text:p.textContent.slice(start,end)});
    }
    const text=items.map(x=>x.text).join('\n').trim();
    if(!text)return null;return {items,text,chapter:chapterLabel(items[0].paragraph),paragraph:items[0].paragraph};
  }
  function hideSelection(clear=true){toolbar.hidden=true;selected=null;if(clear)window.getSelection()?.removeAllRanges()}
  document.addEventListener('selectionchange',()=>{clearTimeout(selectionTimer);selectionTimer=setTimeout(()=>{
    if(dialog.open)return;
    const next=capture();
    if(next){selected=next;toolbar.querySelector('span').textContent='';toolbar.hidden=false;}
    else if(!toolbar.matches(':focus-within'))hideSelection(false);
  },120)});
  toolbar.addEventListener('pointerdown',e=>{e.preventDefault()});
  toolbar.addEventListener('click',async e=>{
    const action=e.target.closest('button')?.dataset.action;if(!action)return;
    if(action==='close'){hideSelection();return}
    const data=selected;if(!data)return;
    if(action==='mark'){
      data.items.forEach(item=>{if(!state.marks.some(m=>m.paragraph===item.paragraph&&m.start===item.start&&m.end===item.end))state.marks.push({...item,id:id(),chapter:chapterLabel(item.paragraph)})});
      const ok=write('marks');hideSelection();updateMarks();showNotice(ok?'Trecho marcado.':'Trecho marcado só nesta sessão.');
    }else if(action==='favorite'){
      const ok=saveFavorite(data);hideSelection();showNotice(ok?'Frase guardada nos favoritos.':'Frase guardada só nesta sessão.');
    }else if(action==='share'){hideSelection();openCard(data)}
  });
  function showNotice(message){const n=document.querySelector('#readerToast');n.textContent=message;n.hidden=false;setTimeout(()=>{if(n.textContent===message)n.hidden=true},3200)}
  function saveFavorite(data){
    if(!state.favorites.some(f=>f.text===data.text&&f.paragraph===data.paragraph))state.favorites.push({id:id(),text:data.text,chapter:data.chapter,paragraph:data.paragraph});
    return write('favorites');
  }
  const fragments=[...original].filter(([k,v])=>v.length>=35&&v.length<=155&&!v.startsWith('—')).map(([paragraph,text])=>({paragraph,text,chapter:chapterLabel(paragraph)}));
  let fragmentIndex=0;
  function fragment(){return fragments[fragmentIndex%fragments.length]}
  function openNotebook(nextTab=tab){
    hideSelection();tab=nextTab;render();if(!dialog.open)dialog.showModal();
  }
  tools.onclick=()=>openNotebook();
  dialog.querySelector('#notebook-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.querySelector('.notebook-tabs').onclick=e=>{const next=e.target.closest('button')?.dataset.tab;if(next){tab=next;render()}};
  function cardHTML(data){return '<blockquote>'+escapeMarkup(data.text)+'</blockquote><p class="notebook-source">'+escapeMarkup(data.chapter)+' · Criatura</p>'}
  const buttonHTML=(action,label,key='')=>'<button type="button" data-do="'+action+'" data-id="'+escapeMarkup(key)+'">'+label+'</button>';
  function render(){
    status.textContent=storageBroken?'Não foi possível salvar neste navegador.':'';
    dialog.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    if(tab==='diary'){
      content.innerHTML='<label for="reader-diary">O que a leitura despertou em você?</label><textarea id="reader-diary" rows="9" maxlength="50000" placeholder="Escreva aqui suas reflexões..."></textarea><p class="notebook-source">O diário é salvo automaticamente neste navegador.</p>';
      const diary=content.querySelector('textarea');diary.value=state.diary;diary.addEventListener('input',()=>{state.diary=diary.value;status.textContent=write('diary')?'Salvo neste dispositivo.':'Não foi possível salvar.'});
    }else if(tab==='fragments'){
      const f=fragment();
      content.innerHTML='<p class="notebook-source">Trechos do texto original. Abra um fragmento, guarde-o ou compartilhe.</p>'+cardHTML(f)+'<div class="notebook-actions">'+buttonHTML('another','Outro fragmento')+buttonHTML('jump','Ler capítulo')+buttonHTML('save','Guardar')+buttonHTML('card','Criar cartão')+'</div>';
    }else{
      const list=state[tab];
      content.innerHTML=list.length?list.map(item=>'<article class="notebook-entry">'+cardHTML(item)+'<div class="notebook-actions">'+buttonHTML('jump','Ler capítulo',item.id)+buttonHTML('card','Criar cartão',item.id)+buttonHTML('remove','Remover',item.id)+'</div></article>').join(''):'<p>Selecione uma frase durante a leitura para '+(tab==='favorites'?'guardar nos seus favoritos.':'marcar no texto.')+'</p>';
    }
  }
  content.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');if(!b)return;const a=b.dataset.do;
    const item=tab==='fragments'?fragment():state[tab]?.find?.(x=>x.id===b.dataset.id);
    if(a==='another'){fragmentIndex=(fragmentIndex+1)%fragments.length;render()}
    else if(a==='save'&&item){status.textContent=saveFavorite(item)?'Fragmento guardado.':'Não foi possível salvar.'}
    else if(a==='remove'&&item){state[tab]=state[tab].filter(x=>x.id!==item.id);write(tab);if(tab==='marks')updateMarks();render()}
    else if(a==='card'&&item){openCard(item)}
    else if(a==='jump'&&item){const target='#'+item.paragraph.split('-').slice(0,2).join('-');dialog.close();if(location.hash!==target)location.hash=target;else if(document.body.classList.contains('mobile-reading'))document.querySelector(target)?.scrollIntoView()}
  });
  function wrapText(ctx,text,maxWidth){
    const lines=[];
    for(const paragraph of text.split('\n')){
      const words=paragraph.split(/\s+/);let line='';
      for(const word of words){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>maxWidth){lines.push(line);line=word}else line=candidate}
      if(line)lines.push(line);
    }
    return lines;
  }
  function createCard(data){
    const canvas=document.createElement('canvas');canvas.width=1080;
    const ctx=canvas.getContext('2d');let font=48;ctx.font='italic '+font+'px Georgia';
    let lines=wrapText(ctx,data.text,880);
    while(lines.length>11&&font>26){font-=2;ctx.font='italic '+font+'px Georgia';lines=wrapText(ctx,data.text,880)}
    const leading=font*1.4;canvas.height=Math.max(1080,Math.ceil(lines.length*leading+380));
    ctx.fillStyle='#201e1b';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle='#aa9677';ctx.lineWidth=2;ctx.strokeRect(38,38,1004,canvas.height-76);
    ctx.textAlign='center';ctx.fillStyle='#d6c6aa';ctx.font='40px Georgia';ctx.fillText('CRIATURA',540,130);
    ctx.font='italic '+font+'px Georgia';ctx.fillStyle='#f4eee3';let y=(canvas.height-lines.length*leading)/2+font;
    for(const line of lines){ctx.fillText(line,540,y,880);y+=leading}
    ctx.fillStyle='#c9b99f';ctx.font='26px Georgia';ctx.fillText(data.chapter,540,canvas.height-158,900);ctx.font='24px Georgia';ctx.fillText('Camille Martins de Almeida',540,canvas.height-115);ctx.font='19px Arial';ctx.fillText('bycamillemartins.github.io/criatura/',540,canvas.height-72);
    return canvas;
  }
  function openCard(data){
    if(data.text.length>1600){showNotice('Selecione até 1.600 caracteres para criar um cartão.');return}
    if(dialog.open)dialog.close();
    const share=document.createElement('dialog');share.className='notebook share-card';
    share.innerHTML='<div class="notebook-head"><h2>Cartão de frase</h2><button type="button" aria-label="Fechar cartão">×</button></div><div class="card-preview"></div><div class="notebook-actions"><button type="button" data-card="download">Salvar imagem</button><button type="button" data-card="share">Compartilhar</button><button type="button" data-card="copy">Copiar frase</button></div><p role="status"></p>';
    const canvas=createCard(data);share.querySelector('.card-preview').append(canvas);document.body.append(share);share.showModal();
    share.querySelector('.notebook-head button').onclick=()=>share.close();share.onclose=()=>share.remove();
    share.querySelector('.notebook-actions').onclick=async e=>{
      const a=e.target.dataset.card;if(!a)return;const message=share.querySelector('[role=status]');
      const quote='“'+data.text+'” — Criatura, Camille Martins de Almeida. https://bycamillemartins.github.io/criatura/';
      try{
        if(a==='copy'){await navigator.clipboard.writeText(quote);message.textContent='Frase copiada.';return}
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw Error('Sem imagem');
        const file=new File([blob],'Criatura-frase.png',{type:'image/png'});
        if(a==='share'&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Criatura'});return}
        const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);message.textContent=a==='share'?'Imagem salva para compartilhar.':'Imagem salva.';
      }catch(err){if(err.name!=='AbortError')message.textContent='Não foi possível concluir esta ação neste navegador.'}
    };
  }
})();
