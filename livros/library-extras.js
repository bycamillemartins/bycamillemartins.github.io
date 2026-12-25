(()=>{'use strict';
const get=id=>document.getElementById(id),dialog=get('shareCardDialog'),canvas=get('shareCardCanvas'),ctx=canvas.getContext('2d'),download=get('downloadBookCard'),send=get('sendBookCard'),link=get('sendBookLink'),status=get('bookCardStatus'),urlField=get('bookCardUrl');let file=null,book=null,version=0;
function fit(text,size,width,font='Georgia'){let n=size;do{ctx.font=n+'px '+font;if(ctx.measureText(text).width<=width)break;n-=2}while(n>12);return n}
window.showBookShareCard=async item=>{
 const request=++version;file=null;download.disabled=true;send.hidden=true;status.textContent='Preparando cartão…';const title=item.dataset.title||item.querySelector('h3').textContent,url=item.querySelector('.shelf-link').href,source=item.querySelector('.flip-front img');book={title,url};urlField.value=url;dialog.showModal();
 ctx.fillStyle='#f4efe5';ctx.fillRect(0,0,1080,1350);
 try{
 const image=new Image();image.src=source.src;await image.decode();if(request!==version)return;
 ctx.fillStyle='#f4efe5';ctx.fillRect(0,0,1080,1350);ctx.strokeStyle='#ad987d';ctx.lineWidth=2;ctx.strokeRect(38,38,1004,1274);ctx.textAlign='center';ctx.fillStyle='#725b45';ctx.font='26px Georgia';ctx.fillText('CAMILLE MARTINS DE ALMEIDA',540,112);
 const w=Math.min(625,795*image.naturalWidth/image.naturalHeight),h=w*image.naturalHeight/image.naturalWidth,x=(1080-w)/2,y=172+(795-h)/2;
 ctx.save();ctx.shadowColor='#30221555';ctx.shadowBlur=26;ctx.shadowOffsetX=13;ctx.shadowOffsetY=16;ctx.drawImage(image,x,y,w,h);ctx.restore();
 ctx.fillStyle='#3f3025';fit(title,76,910);ctx.fillText(title,540,1060,910);ctx.fillStyle='#725b45';fit(item.dataset.genre||'Publicação literária',29,900);ctx.fillText(item.dataset.genre||'Publicação literária',540,1112,900);
 ctx.strokeStyle='#ad987d';ctx.beginPath();ctx.moveTo(440,1155);ctx.lineTo(640,1155);ctx.stroke();ctx.fillStyle='#3f3025';ctx.font='24px Georgia';ctx.fillText('Leia a obra',540,1200);
 const display=url.replace(/^https:\/\//,'');fit(display,28,930,'Arial');ctx.fillText(display,540,1246,930);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(request!==version)return;if(!blob)throw Error('PNG');file=new File([blob],title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-')+'-cartao.png',{type:'image/png'});download.disabled=false;send.hidden=!(navigator.canShare&&navigator.canShare({files:[file]}));status.textContent='';
 }catch(e){if(request===version)status.textContent='Não foi possível gerar a imagem. Você ainda pode compartilhar o link.'}
};
get('closeShareCard').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{version++;});
download.onclick=()=>{if(!file)return;const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
send.onclick=async()=>{if(!file||!book)return;try{await navigator.share({files:[file],title:book.title,text:'Leia '+book.title+': '+book.url})}catch(e){if(e.name!=='AbortError')status.textContent='Não foi possível compartilhar a imagem. Baixe o cartão.'}};
link.onclick=async()=>{if(!book)return;try{if(navigator.share){await navigator.share({title:book.title,url:book.url});return}if(navigator.clipboard){await navigator.clipboard.writeText(book.url);status.textContent='Link copiado.';return}}catch(e){if(e.name==='AbortError')return}urlField.select();status.textContent='Copie o endereço acima.'};
const install=get('installLibrary'),installDialog=get('installDialog'),instructions=get('installInstructions'),confirm=get('installConfirm');let prompt=null;const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function update(){install.hidden=standalone();}update();
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;update();if(installDialog.open)showInstructions()});
window.addEventListener('appinstalled',()=>{prompt=null;install.hidden=true;if(installDialog.open)installDialog.close()});
function showInstructions(){confirm.hidden=!prompt;if(prompt){instructions.textContent='Adicione a biblioteca à tela inicial para abrir seus livros com um toque.'}else if(/iPad|iPhone|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)){instructions.textContent='No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Se estiver dentro de outro aplicativo, abra no Safari.'}else{instructions.textContent='No Chrome, toque nos três pontinhos ⋮ ao lado da barra de endereços. Escolha Instalar aplicativo ou Adicionar à tela inicial e confirme. No computador, procure o ícone de instalação na barra de endereços.'}}
install.onclick=()=>{showInstructions();get('installCopyStatus').textContent='';get('installAddress').hidden=true;installDialog.showModal()};get('copyInstallAddress').onclick=async()=>{const field=get('installAddress'),status=get('installCopyStatus');try{if(navigator.clipboard){await navigator.clipboard.writeText(field.value);status.textContent='Endereço copiado.';return}}catch{}field.hidden=false;field.focus();field.select();status.textContent='Copie o endereço acima.'};get('closeInstall').onclick=()=>installDialog.close();confirm.onclick=async()=>{if(!prompt)return;const p=prompt;prompt=null;try{await p.prompt();const result=await p.userChoice;if(result.outcome==='accepted'){installDialog.close()}else showInstructions()}catch{showInstructions()}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('/livros/sw.js',{scope:'/livros/'}).catch(()=>{});
})();