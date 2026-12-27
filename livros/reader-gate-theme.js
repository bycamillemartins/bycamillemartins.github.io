(()=>{'use strict';
const body=document.body,root=document.documentElement,button=document.getElementById('gateTheme');
if(!button||!body.dataset.gateBook)return;
const key=body.dataset.gateBook+'-reader-settings-v1';
function settings(){try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}}
function apply(){const dark=root.dataset.theme==='dark';button.textContent=dark?'☀ Claro':'☾ Escuro';button.setAttribute('aria-label',dark?'Ativar tema claro':'Ativar tema escuro');button.setAttribute('aria-pressed',String(dark));}
button.addEventListener('click',()=>{const prefs=settings(),dark=root.dataset.theme==='dark';const last=['light','sepia'].includes(prefs.lastLight)?prefs.lastLight:'sepia';const theme=dark?last:'dark';try{localStorage.setItem(key,JSON.stringify({...prefs,theme,lastLight:dark?last:root.dataset.theme}))}catch{}root.dataset.theme=theme;apply()});
apply();
})();
