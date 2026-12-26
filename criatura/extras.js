(() => {
 const dialog=document.getElementById('bookOpening'), opener=document.getElementById('openBook'), cover=document.getElementById('coverTrigger');
 const get=k=>{try{return (window.ReaderData||localStorage).getItem(k)}catch{return null}};
 function openBook(event){
   if(!dialog||typeof dialog.showModal!=='function')return;
   event?.preventDefault();
   const saved=get('criatura-chapter')!==null||get('criatura-mobile-chapter')!==null;
   document.getElementById('openingContinue').textContent=saved?'Continuar de onde parei':'Começar a leitura';
   document.getElementById('openingRestart').hidden=!saved;
   document.getElementById('resumeMessage').hidden=!saved;
   dialog.showModal(); dialog.classList.remove('is-open');requestAnimationFrame(()=>requestAnimationFrame(()=>dialog.classList.add('is-open')));
 }
 opener?.addEventListener('click',openBook);cover?.addEventListener('click',openBook);
 const jacket=document.getElementById('bookJacket'),flip=document.getElementById('flipCover');
 flip?.addEventListener('click',()=>{
   const back=jacket.classList.toggle('show-back');flip.setAttribute('aria-pressed',String(back));flip.innerHTML=(back?'Ver capa':'Ver contracapa')+' <span aria-hidden="true">↻</span>';
   jacket.querySelector('.jacket-front').setAttribute('aria-hidden',String(back));jacket.querySelector('.jacket-back').setAttribute('aria-hidden',String(!back));
 });
 document.getElementById('closeBook')?.addEventListener('click',()=>dialog.close());
 dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog?.addEventListener('close',()=>dialog.classList.remove('is-open'));
 if(new URLSearchParams(location.search).has('contracapa'))flip?.click();
 const form=document.getElementById('reviewForm');
 form?.addEventListener('submit',async e=>{
  e.preventDefault();
  const rating=new FormData(form).get('rating'),name=document.getElementById('reviewName').value.trim(),message=document.getElementById('reviewText').value.trim(),status=document.getElementById('reviewStatus');
  if(!rating||!message){status.textContent='Escolha as estrelas e escreva seu comentário.';return;}
  const text='Olá, Camille! Gostaria de deixar uma avaliação de Criatura.\n\nAvaliação: '+rating+'/5 estrelas\nNome: '+(name||'Anônimo')+'\nComentário: '+message;
  const url='https://www.instagram.com/mille_.mart/';
  const copy=document.getElementById('reviewCopy');
  copy.hidden=true;
  try {
    await navigator.clipboard.writeText(text);
    status.textContent='Avaliação copiada! Abra o Instagram, toque em Mensagem, cole o texto e envie.';
  } catch {
    copy.value=text;copy.hidden=false;copy.focus();copy.select();
    status.textContent='Não foi possível copiar automaticamente. Copie o texto abaixo, abra o Instagram e cole em uma mensagem direta.';
  }
  const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=' Abrir Instagram (@mille_.mart).';status.append(link);
 });
})();
