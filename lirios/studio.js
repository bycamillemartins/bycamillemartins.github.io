'use strict';
const settings=$('#settings'),editor=$('#editor'),cfg={},sliders=[],sourceCache=new Map();
let wire=false,reconstruction=-20,groups,mesh,vertex,capacity=356240;
for(const [key,title,min,max,step,initial,unit] of [
 ['speed','Velocidade',.25,2,.05,1,'×'],['gravity','Gravidade na dispersão',-1,2,.1,1,' g'],
 ['light','Luminosidade',40,160,5,100,'%'],['density','Densidade',20,100,5,100,'%'],
 ['hue','Matiz',-180,180,1,0,'°'],['bloom','Brilho difuso',0,100,5,35,'%']
]){
 const label=document.createElement('label'),slider=document.createElement('input'),value=document.createElement('output');
 label.append(title,value,slider);slider.type='range';Object.assign(slider,{min,max,step,value:initial});
 slider.setAttribute('aria-label',title);
 slider.oninput=()=>{cfg[key]=Number(slider.value);value.textContent=slider.value+unit};
 slider.oninput();sliders.push(()=>{slider.value=initial;slider.oninput()});
 if(key==='gravity')slider.onchange=()=>explode();
 $('#sliders').append(label);
}
$('#reset').onclick=()=>sliders.forEach(fn=>fn());
$('#config').onclick=()=>settings.showModal();
for(const dlg of [editor,settings]){
 dlg.querySelector('header button').onclick=()=>dlg.close();
 dlg.addEventListener('click',e=>{
  if(e.target!==dlg)return;const r=dlg.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
 })
}
function immersive(on){
 document.body.classList.toggle('immersive',on);$('#exit').hidden=!on;
 if(on)$('#sky').focus();else $('#focus').focus()
}
$('#focus').onclick=()=>immersive(true);$('#exit').onclick=()=>immersive(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#exit').hidden)immersive(false)});
function setWire(on){
 wire=on;$('#wire').setAttribute('aria-pressed',String(on));
 $('#hint').textContent=on?'Malha de 42 pétalas · Arraste para girar':'Arraste para girar · Toque para dispersar';
}
$('#wire').onclick=()=>setWire(!wire);
$('#rebuild').onclick=()=>{setWire(false);reconstruction=age;scatter=-20};
function highlight(text){
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return text.split('\n').map((line,n)=>{
  const re=/(\/\/.*|#.*|".*?"|'.*?'|\b(?:import|from|return|function|void|for|if|in|while|def|const|let|else|uniform|attribute|float|vec[234]|new|async|await|varying|try|catch)\b|\b\d+(?:\.\d*)?\b)/g;
  return '<i>'+(n+1)+'</i>'+line.split(re).map((s,i)=>{
   if(!(i%2))return escape(s);
   const tag=/^(#|\/\/)/.test(s)?'span':/^['"]/.test(s)?'em':/^\d/.test(s)?'u':'strong';
   return '<'+tag+'>'+escape(s)+'</'+tag+'>'
  }).join('')
 }).join('\n')
}
async function openSource(file){
 const out=$('#source');out.dataset.file=file;
 $('#draft').hidden=true;out.hidden=false;$('#edit').textContent='Editar cópia';
 $('#github').href='https://github.com/bycamillemartins/bycamillemartins.github.io/blob/main/lirios/'+file;
 document.querySelectorAll('#editor [data-file]').forEach(b=>b.classList.toggle('current',b.dataset.file===file));
 if(!editor.open)editor.showModal();
 out.textContent='Carregando…';
 try{
  if(!sourceCache.has(file)){
   const r=await fetch(file+'?v=31');if(!r.ok)throw Error();
   sourceCache.set(file,await r.text())
  }
  if(out.dataset.file===file){out.innerHTML=highlight(drafts[file]??sourceCache.get(file));out.scrollTop=out.scrollLeft=0}
 }catch{out.textContent='Abra o arquivo no GitHub pelo link abaixo.'}
}
document.querySelectorAll('[data-file]').forEach(b=>b.onclick=()=>openSource(b.dataset.file));
$('section [data-file]').classList.add('current');
$('#code').onclick=()=>openSource('main.py');
function drawMesh(angle){
 const ca=Math.cos(angle),sa=Math.sin(angle),cb=Math.cos(pitch),sb=Math.sin(pitch);
 const s=Math.min(H/1130,W/825);
 ctx.save();ctx.translate(W/2,H/2);ctx.scale(s,s);
 ctx.lineWidth=.75/s;
 for(let i=0;i<mesh.length;i++){
  const points=mesh[i].map(([x,y,z])=>{
   const a=x*ca+z*sa,b=z*ca-x*sa,k=1+((y-620)*sb+b*cb)*.00021;
   return [a*k,((y-620)*cb-b*sb)*k]
  });
  ctx.strokeStyle=i%2?'#ffabd2a3':'#9ddcff9c';ctx.beginPath();
  for(let u=0;u<15;u+=2){
   ctx.moveTo(...points[7*u]);for(let j=1;j<7;j++)ctx.lineTo(...points[7*u+j])
  }
  for(let j=0;j<7;j+=2){
   ctx.moveTo(...points[j]);for(let u=1;u<15;u++)ctx.lineTo(...points[7*u+j])
  }
  ctx.stroke()
 }
 ctx.restore()
}
const bloomCanvas=document.createElement('canvas'),blur=bloomCanvas.getContext('2d');
function finish(surface,angle){
 const filter='hue-rotate('+cfg.hue+'deg) brightness('+cfg.light+'%)';
 surface.style.filter=cfg.hue||cfg.light!==100?filter:'none';
 surface.style.opacity=wire?'.18':'1';
 if(wire){drawMesh(angle);return}
 if(!cfg.bloom)return;
 const w=Math.max(1,Math.floor(W/12)),h=Math.max(1,Math.floor(H/12));
 if(bloomCanvas.width!==w||bloomCanvas.height!==h){bloomCanvas.width=w;bloomCanvas.height=h}
 blur.clearRect(0,0,w,h);blur.drawImage(surface,0,0,w,h);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cfg.bloom*.006;
 if(cfg.hue||cfg.light!==100)ctx.filter=filter;
 ctx.drawImage(bloomCanvas,0,0,W,H);ctx.restore();
}
const drafts={},draft=$('#draft'),sourceBox=$('#source');
$('#edit').onclick=()=>{
 const file=sourceBox.dataset.file;if(!sourceCache.has(file))return;
 if(!draft.hidden){openSource(file);return}
 draft.value=drafts[file]??sourceCache.get(file);
 sourceBox.hidden=true;draft.hidden=false;draft.focus();$('#edit').textContent='Visualizar'
};
draft.oninput=()=>{drafts[sourceBox.dataset.file]=draft.value};
$('#download').onclick=()=>{
 const file=sourceBox.dataset.file;if(!sourceCache.has(file))return;
 const a=document.createElement('a');a.download=file;
 a.href=URL.createObjectURL(new Blob([drafts[file]??sourceCache.get(file)],{type:'text/plain;charset=utf-8'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
};
$('#restore').onclick=()=>{
 const file=sourceBox.dataset.file;
 if(Object.hasOwn(drafts,file)&&!confirm('Descartar as alterações locais de '+file+'?'))return;
 delete drafts[file];openSource(file)
};
