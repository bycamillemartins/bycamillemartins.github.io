(()=>{'use strict';
const get=id=>document.getElementById(id),dialog=get('shareCardDialog'),canvas=get('shareCardCanvas'),ctx=canvas.getContext('2d'),download=get('downloadBookCard'),send=get('sendBookCard'),link=get('sendBookLink'),status=get('bookCardStatus'),urlField=get('bookCardUrl');let file=null,filename='',book=null,version=0;const picker=get('shareBookSelect'),actions=get('shareBookActions'),catalog={'mal-de-mim':{title:'Mal de mim',url:location.origin+'/mal-de-mim/',cover:'/mal-de-mim/assets/capa.webp',genre:'Romance psicológico'},criatura:{title:'Criatura',url:location.origin+'/criatura/',cover:'/livros/assets/share-criatura.jpg',genre:'Romance psicológico'},linger:{title:'Linger',url:location.origin+'/linger/',cover:'/livros/assets/share-linger.jpg',genre:'Romance psicológico e sentimental'},voronova:{title:'Voronova',url:location.origin+'/voronova/',cover:'/livros/assets/share-voronova.jpg',genre:'Suspense psicológico e filosófico'}};
const palettes={'mal-de-mim':{paper:'#f4efe3',line:'#c0aa50',ink:'#28251f',muted:'#726348'},'por-que-ainda-arde':{paper:'#21100e',line:'#8d3b2d',ink:'#f4e8de',muted:'#e0b6a1'},criatura:{paper:'#f0ede6',line:'#aba397',ink:'#36332f',muted:'#655d53'},linger:{paper:'#eaf0f2',line:'#91a6b2',ink:'#233d50',muted:'#526b7b'},voronova:{paper:'#f8edf0',line:'#c799ab',ink:'#513540',muted:'#86546b'}};
const shareable=f=>{try{return typeof File==='function'&&f instanceof File&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[f]})}catch{return false}};
function fit(text,size,width,font='Georgia'){let n=size;do{ctx.font=n+'px '+font;if(ctx.measureText(text).width<=width)break;n-=2}while(n>12);return n}
window.showBookShareCard=async item=>{
 const request=++version;file=null;download.disabled=true;send.hidden=true;status.textContent='Preparando cartão…';
 const slug=typeof item==='string'?item:item.dataset.slug||item.querySelector('.shelf-link')?.pathname.split('/').filter(Boolean).pop();let data=catalog[slug];
 if(!data&&typeof item!=='string'){const source=item.querySelector('.flip-front img');data={title:item.dataset.title||item.querySelector('h3').textContent,url:item.querySelector('.shelf-link').href,genre:item.dataset.genre||'Publicação literária',cover:source?.src};catalog[slug]=data}
 if(!data){status.textContent='Escolha uma obra.';return}if(![...picker.options].some(o=>o.value===slug)){const option=document.createElement('option');option.value=slug;option.textContent=data.title;picker.append(option)}picker.value=slug;
 const {title,url,cover,genre}=data,p=palettes[slug]||palettes.criatura;book={title,url};urlField.value=url;urlField.hidden=false;canvas.hidden=false;actions.hidden=false;if(!dialog.open)dialog.showModal();
 ctx.fillStyle=p.paper;ctx.fillRect(0,0,1080,1350);
 try{
 const image=new Image();image.src=cover;await image.decode();if(request!==version)return;
 ctx.fillStyle=p.paper;ctx.fillRect(0,0,1080,1350);ctx.strokeStyle=p.line;ctx.lineWidth=2;ctx.strokeRect(38,38,1004,1274);ctx.textAlign='center';ctx.fillStyle=p.muted;ctx.font='26px Georgia';ctx.fillText('CAMILLE MARTINS DE ALMEIDA',540,112);
 const w=Math.min(625,795*image.naturalWidth/image.naturalHeight),h=w*image.naturalHeight/image.naturalWidth,x=(1080-w)/2,y=172+(795-h)/2;
 ctx.save();ctx.shadowColor='#30221555';ctx.shadowBlur=26;ctx.shadowOffsetX=13;ctx.shadowOffsetY=16;ctx.drawImage(image,x,y,w,h);ctx.restore();
 ctx.fillStyle=p.ink;fit(title,76,910);ctx.fillText(title,540,1060,910);ctx.fillStyle=p.muted;fit(genre||'Publicação literária',29,900);ctx.fillText(genre||'Publicação literária',540,1112,900);
 ctx.strokeStyle=p.line;ctx.beginPath();ctx.moveTo(440,1155);ctx.lineTo(640,1155);ctx.stroke();ctx.fillStyle=p.ink;ctx.font='24px Georgia';ctx.fillText(slug==='criatura'?'Leia a obra':'Conheça a obra',540,1200);
 const display=url.replace(/^https:\/\//,'');fit(display,28,930,'Arial');ctx.fillText(display,540,1246,930);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(request!==version)return;if(!blob)throw Error('PNG');filename=title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-')+'-cartao.png';file=typeof File==='function'?new File([blob],filename,{type:'image/png'}):blob;download.disabled=false;send.hidden=!shareable(file);status.textContent='';
 }catch(e){if(request===version)status.textContent='A imagem não colaborou. Que novidade. Você ainda pode compartilhar o link.'}
};
function addCatalogOptions(){for(const item of document.querySelectorAll('.shelf-item')){const slug=item.dataset.slug||item.querySelector('.shelf-link')?.pathname.split('/').filter(Boolean).pop();if(!slug||catalog[slug])continue;const url=item.querySelector('.shelf-link')?.href,cover=item.dataset.shareCover||item.querySelector('.flip-front img')?.src;if(!url||!cover)continue;const title=item.dataset.title||item.querySelector('h3')?.textContent||slug;catalog[slug]={title,url,cover,genre:item.dataset.genre||'Publicação literária'};const o=document.createElement('option');o.value=slug;o.textContent=title;picker.append(o)}}
function chooseBook(){addCatalogOptions();version++;file=null;book=null;picker.value='';canvas.hidden=true;actions.hidden=true;urlField.hidden=true;urlField.value='';status.textContent='';if(!dialog.open)dialog.showModal();picker.focus()}
get('shareLibrary').onclick=chooseBook;picker.onchange=()=>{if(picker.value)window.showBookShareCard(picker.value);else chooseBook()};document.addEventListener('click',e=>{const b=e.target.closest('[data-share-book]');if(b)window.showBookShareCard(b.dataset.shareBook)});
get('closeShareCard').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{version++;});
download.onclick=()=>{if(!file)return;const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
send.onclick=async()=>{if(!file||!book)return;try{await navigator.share({files:[file],title:book.title,text:'Conheça '+book.title+': '+book.url})}catch(e){if(e.name!=='AbortError')status.textContent='A imagem resolveu ficar por aqui. Baixe o cartão para compartilhar.'}};
link.onclick=async()=>{if(!book)return;try{if(navigator.clipboard){await navigator.clipboard.writeText(book.url);status.textContent='Link copiado.';return}}catch(e){if(e.name==='AbortError')return}urlField.select();status.textContent='Copie o endereço acima.'};
const install=get('installLibrary'),installDialog=get('installDialog'),instructions=get('installInstructions'),confirm=get('installConfirm');let prompt=null,installed=false,busy=false;const displayMode=matchMedia('(display-mode: standalone)'),standalone=()=>displayMode.matches||navigator.standalone===true;
function update(){const hide=installed||standalone();install.hidden=hide;const invite=get('appInvite');if(invite)invite.hidden=hide;}update();
if(displayMode.addEventListener)displayMode.addEventListener('change',update);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();if(installed||standalone())return;prompt=e;update();if(installDialog.open)showInstructions()});
window.addEventListener('appinstalled',()=>{prompt=null;installed=true;update();if(installDialog.open)installDialog.close()});
function showInstructions(){
 confirm.hidden=!prompt;
 if(prompt){instructions.textContent='Instale gratuitamente e abra seus livros com um toque, direto da tela inicial.';return}
 const ua=navigator.userAgent||'',ios=/iPad|iPhone|iPod/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),inApp=/Instagram|FBAN|FBAV|FB_IAB|Line\/|TikTok|; wv\)/i.test(ua);
 if(inApp){instructions.textContent='Você está em um navegador interno. Copie o endereço abaixo e abra '+(ios?'no Safari':'no Chrome')+' para instalar o aplicativo.'}
 else if(ios){instructions.textContent='No Safari, toque em Compartilhar (quadrado com seta para cima), escolha Adicionar à Tela de Início e depois Adicionar. Se aparecer a opção Abrir como App da Web, mantenha-a ativada.'}
 else if(/Android/i.test(ua)){instructions.textContent='No Chrome, toque no menu de três pontinhos ⋮, escolha Instalar aplicativo ou Adicionar à tela inicial e confirme.'}
 else if(/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Chromium|CriOS|Edg\//.test(ua)){instructions.textContent='No Safari do Mac, abra o menu Arquivo e escolha Adicionar ao Dock, se essa opção estiver disponível.'}
 else{instructions.textContent='No Chrome ou Edge, procure o ícone de instalação na barra de endereços ou a opção Instalar aplicativo no menu. Se não aparecer, você pode continuar lendo pelo navegador normalmente.'}
}
function openInstall(){if(installed||standalone())return;showInstructions();get('installCopyStatus').textContent='';get('installAddress').hidden=true;if(!installDialog.open)installDialog.showModal()}
async function askInstall(){
 if(busy||installed||standalone())return;
 if(!prompt){openInstall();return}
 const p=prompt;prompt=null;busy=true;install.disabled=true;confirm.disabled=true;
 try{await p.prompt();const result=await p.userChoice;if(result.outcome==='accepted'){if(installDialog.open)installDialog.close()}else if(installDialog.open)showInstructions()}
 catch{openInstall()}
 finally{busy=false;install.disabled=false;confirm.disabled=false}
}
install.onclick=askInstall;get('copyInstallAddress').onclick=async()=>{const field=get('installAddress'),status=get('installCopyStatus');try{if(navigator.clipboard){await navigator.clipboard.writeText(field.value);status.textContent='Endereço copiado.';return}}catch{}field.hidden=false;field.focus();field.select();status.textContent='Copie o endereço acima.'};get('closeInstall').onclick=()=>installDialog.close();confirm.onclick=askInstall;
if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('controllerchange',()=>{window.dispatchEvent(new Event('camille:library-update'))});navigator.serviceWorker.register('/livros/sw.js',{scope:'/livros/'}).then(reg=>{const check=()=>reg.update().catch(()=>{});check();document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})}).catch(()=>{})}
})();