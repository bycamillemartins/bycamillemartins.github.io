(()=>{'use strict';
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
if(!standalone()||location.pathname!=='/livros/'||new URLSearchParams(location.search).get('estante')==='1')return;
const KEY='camille-app-welcome-v1',get=id=>document.getElementById(id),welcome=get('appWelcome'),push=get('appWelcomePush'),sound=get('appWelcomeSound'),enter=get('appWelcomeEnter'),pushStatus=get('appWelcomePushStatus'),soundStatus=get('appWelcomeSoundStatus'),bell=get('openRelease'),panel=get('releaseDialog');
if(!welcome||!push||!sound||!enter||!pushStatus||!soundStatus||!bell||!panel||typeof welcome.showModal!=='function')return;
let remembered=false;
try{remembered=localStorage.getItem(KEY)==='seen'}catch{try{remembered=sessionStorage.getItem(KEY)==='seen'}catch{}}
if(remembered)return;
let requested=false,observer=null,soundTimer=null;
const active=()=>bell.hasAttribute('data-active');
function syncPush(){
 if(!welcome.open)return;
 if(active()){push.disabled=true;push.textContent='Recados ativados';pushStatus.textContent='Pronto. Seus recados estão ativados.';requested=false;return}
 if(!requested)return;
 if(bell.disabled){push.disabled=true;pushStatus.textContent='Aguardando a permissão e a confirmação…';return}
 if(panel.open){
  const message=[get('pushSupport')?.textContent,get('pushFeedback')?.textContent].filter(Boolean).join(' ');
  pushStatus.textContent=message||'Os recados não foram ativados. Você pode tentar em Preferências > Notificações.';
  panel.close();requested=false;push.disabled=false;push.textContent='Tentar novamente';
 }else{push.disabled=false;pushStatus.textContent='Os recados não foram ativados. Você pode permitir em Preferências > Notificações, depois.';requested=false}
}
push.addEventListener('click',()=>{
 if(active()||bell.disabled)return;
 requested=true;push.disabled=true;pushStatus.textContent='Aguardando sua escolha…';
 if(panel.open)panel.close();
 // Reuse the existing opt-in action synchronously within this explicit reader click.
 bell.click();syncPush();
});
sound.addEventListener('click',()=>{
 const rain=document.querySelector('#camilleQuickTools button[aria-label="Tema chuva"],#camilleQuickTools button[aria-label="Controles da chuva"]');
 if(!rain){soundStatus.textContent='O som ainda não está pronto. Você pode ativá-lo pelo guarda-chuva.';return}
 let control=get('ambientRainControl');
 if(!control){rain.click();control=get('ambientRainControl');control?.classList.remove('camille-expanded')}
 else{const audioButton=control.querySelectorAll('button')[1];if(audioButton?.textContent==='Ativar som')audioButton.click()}
 if(!control){soundStatus.textContent='Não foi possível ativar a chuva agora. Tente pelo guarda-chuva.';return}
 sound.disabled=true;soundStatus.textContent='Preparando o som…';
 clearTimeout(soundTimer);soundTimer=setTimeout(()=>{
  if(!welcome.open)return;
  const audioButton=get('ambientRainControl')?.querySelectorAll('button')[1];
  if(audioButton?.textContent==='Silenciar'){sound.textContent='Som de chuva ativado';soundStatus.textContent='Pronto. A chuva começou.'}
  else{sound.disabled=false;sound.textContent='Tentar ativar som';soundStatus.textContent='O navegador pode ter bloqueado o som. Toque novamente ou use o guarda-chuva.'}
 },350)
});
function remember(){try{localStorage.setItem(KEY,'seen')}catch{try{sessionStorage.setItem(KEY,'seen')}catch{}}}
function close(){if(welcome.open)welcome.close()}
enter.addEventListener('click',close);
welcome.addEventListener('close',()=>{observer?.disconnect();clearTimeout(soundTimer)});
function show(){
 if(!standalone()||document.hidden)return;const opening=get('camilleInteractiveOpening');if(opening?.open){opening.addEventListener('close',show,{once:true});return}if(document.querySelector('dialog[open]'))return;
 try{welcome.showModal()}catch{return}
 remember();
 if(active()){push.disabled=true;push.textContent='Recados ativados';pushStatus.textContent='Já estão ativados neste aparelho.'}
 observer=new MutationObserver(syncPush);
 observer.observe(bell,{attributes:true,attributeFilter:['data-active','disabled']});observer.observe(panel,{attributes:true,childList:true,subtree:true,characterData:true});
}
if(document.readyState==='complete')show();else window.addEventListener('load',show,{once:true});
})();
