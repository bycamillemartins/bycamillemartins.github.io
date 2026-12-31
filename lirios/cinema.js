'use strict';
// LILIES • Camille Martins / 2027
const pi2=2*Math.PI, sin=Math.sin, cos=Math.cos;
const clamp01=x=>Math.min(1,Math.max(0,x));
function ease(x){x=clamp01(x);return x*x*(3-2*x)}
let randSeed=2027;
function randomUnit(){
 randSeed=(Math.imul(randSeed,1664525)+1013904223)>>>0;
 return randSeed/4294967296
}
// Symmetric 3D point samples: four lobes, scalloped edges and radial veins.
const scales=Array.from({length:6},()=>[]);
for(const side of [-1,1]){
 for(let wing=0;wing<2;wing++){
  for(let i=0;i<1750;i++){
   const u=randomUnit(),v=i<200?1:Math.sqrt(randomUnit());
   const theta=wing?-.09+1.38*u:-1.06+1.18*u;
   const radius=wing?.69-.20*u+.15*sin(Math.PI*u):.64+.55*sin(Math.PI*u**.65)-.12*u;
   const r=v*radius*(1+.021*sin(u*47))*(.68+.32*sin(Math.PI*u)**.25);
   const x=r*cos(theta),y=r*sin(theta)+(wing?.1:-.02);
   const z=.13*sin(v*Math.PI)*sin(u*Math.PI);
   const vein=Math.abs(sin(22*u+v*.6))<.09;
   const color=i<200?4:vein?0:v>.86?(v>.94&&sin(31*u)>.4?5:0):v<.3?1:1+Math.floor(randomUnit()*3);
   scales[color].push([x,y,z,side,wing,randomUnit()])
  }
 }
}
for(let i=0;i<380;i++){
 const t=randomUnit(),r=.038*sin(Math.PI*t)**.65;
 scales[i%3?0:5].push([r*cos(i),t*.77-.34,r*sin(i),0,0,t]);
 if(i<90)for(const side of [-1,1])scales[4].push([side*.16*t*t,-.29-t*.38,.1*t,0,0,t])
}
// Project the same 7,560 particles into a single transparent sprite.
const wingSheet=document.createElement('canvas'),wingPen=wingSheet.getContext('2d');
const shades=new Uint32Array([0xff923b18,0xffe95c18,0xffff8f17,0xffffd64b,0xffffea84,0xfffffce7]);
let wingImage,wingPixels;
function morpho(x,y,size,t,roll,bank){
 const dim=size<50?288:size<104?512:896;
 if(!wingImage||wingSheet.width!==dim){
  wingSheet.width=wingSheet.height=dim;
  wingImage=wingPen.createImageData(dim,dim);wingPixels=new Uint32Array(wingImage.data.buffer)
 }
 const dst=wingPixels,mid=dim/2,k=dim/3.4,points=scales,palette=shades;
 dst.fill(0);
 const beat=sin(t*12.5+.3*sin(t*3));
 const ca=cos(bank),sa=sin(bank);
 const dot=Math.max(.017,.6/size)*k;
 for(let layer=0;layer<points.length;layer++){
  const group=points[layer],color=palette[layer];
  for(let i=0;i<group.length;i++){
   const p=group[i],u=p[0],v=p[1],z=p[2],side=p[3],wing=p[4];
   const flap=.49+.78*beat-.16*wing+.16*v;
   const c=Math.cos(flap),s=Math.sin(flap);
   const X=side?side*(u*c-z*s):u;
   const Z=side?u*s+z*c:z;
   const depth=1/(1-.24*(Z*ca-X*sa));
   const px=(mid+(X*ca+Z*sa)*depth*k)|0,py=(mid+(v+.19*Z)*depth*k)|0;
   const d=Math.max(1,(dot*depth*(.62+p[5])+.5)|0);
   if(px<0||py<0||px+d>dim||py+d>dim)continue;
   const radius=d*.5;
   for(let yy=0,m=py*dim+px;yy<d;yy++,m+=dim){
    const dy=yy+.5-radius;
    for(let xx=0;xx<d;xx++){
     const dx=xx+.5-radius;
     if(dx*dx+dy*dy<=radius*radius)dst[m+xx]=color
    }
   }
  }
 }
 wingPen.putImageData(wingImage,0,0);
 ctx.save();ctx.translate(x,y);ctx.rotate(roll);
 ctx.drawImage(wingSheet,-size*1.7,-size*1.7,size*3.4,size*3.4);ctx.restore()
}
function butterfly(dt){
 const follow=target&&age-target[2]<1.7,a=time*pi2/8;
 const x=follow?target[0]:W*(.5-.34*cos(a)),y=follow?target[1]:H*(.4+.19*cos(a*2)+.06*sin(a*3));
 const k=1-Math.exp(-dt*6);
 flyX+=(x-flyX)*k;flyY+=(y-flyY)*k;
 morpho(flyX,flyY,Math.min(W*.12,H*.093),time,.32*cos(a*3),.28*sin(a))
}
// Four continuous strokes in local coordinates. Gaps are flown without ink.
const two=[[0,.23],[.05,.11],[.16,.025],[.33,0],[.48,.05],[.55,.17],[.54,.29],[.47,.41],[.02,.96],[.02,1],[.58,1]];
const zero=Array.from({length:61},(_,i)=>[.29+.29*sin(pi2*i/60),.5-.5*cos(pi2*i/60)]);
const penPath=[];
for(const [n,stroke] of [two,zero,two,[[0,0],[.6,0],[.14,1]]].entries()){
 const base=n*.81-1.51;
 for(let i=1;i<stroke.length;i++){
  const [a,b]=stroke[i-1],[x,y]=stroke[i],length=Math.ceil(Math.hypot(x-a,y-b)*84);
  for(let j=0;j<length;j++)penPath.push([base+a+(x-a)*j/length,b+(y-b)*j/length,true])
 }
 if(n<3){
  const [x,y]=penPath.at(-1),next=base+.81+(n===0?.29:0);
  for(let j=1;j<=14;j++)penPath.push([x+(next-x)*j/14,y*(1-j/14),false])
 }
}
const filmBuffer=document.createElement('canvas'),paper=filmBuffer.getContext('2d');
let raw,shorts,bases,targets=[],ink,filmTime=0,filmPaused=false,cinema=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let imageData,pixels,depthMap,tipX=0,tipY=0,codeLines=[],quality=164000;
const filmData={};
function prepareFilm(bytes){
 raw=new Uint8Array(bytes);shorts=new Int16Array(bytes);
 bases=[[0,0,0],...mesh.map(g=>[g[0][0]*24,(g[0][1]-620)*24,g[0][2]*24])];
 const font=document.createElement('canvas');font.width=900;font.height=350;
 const pen=font.getContext('2d');pen.fillStyle='white';pen.textAlign='center';
 pen.font='italic 152px Georgia,serif';pen.fillText('Feliz',450,137);
 pen.font='italic 165px Georgia,serif';pen.fillText('Ano Novo!',450,305,865);
 const img=pen.getImageData(0,0,900,350).data;
 for(let y=0;y<350;y++)for(let x=0;x<900;x++)if(img[(900*y+x)*4+3]>95)targets.push([(x-450)/900,(y-175)/900]);
 for(let i=targets.length-1;i>0;i--){const j=(randomUnit()*(i+1))|0;[targets[i],targets[j]]=[targets[j],targets[i]]}
 const normal=new Uint32Array(quality),bright=new Uint32Array(quality);
 const gx=new Float32Array(quality),gy=new Float32Array(quality);
 for(let i=0;i<quality;i++){
  const k=i*10,r=raw[k+6],g=raw[k+7],b=raw[k+8];
  normal[i]=0xff000000|(b<<16)|(g<<8)|r;
  bright[i]=0xff000000|(Math.min(255,b+109)<<16)|(Math.min(255,g+109)<<8)|Math.min(255,r+109);
  const goal=targets[i%targets.length];gx[i]=goal[0];gy[i]=goal[1]
 }
 Object.assign(filmData,{groups,shorts,raw,bases,normal,bright,gx,gy});
 targets.length=0;
 codeLines=Array.from(document.querySelectorAll('#lines pre'),p=>p.textContent.replace(/^\d+/,''));
}
function textAt(text,x,y,size,color,align='center',face='monospace'){
 ctx.fillStyle=color;ctx.font=size+'px '+face;ctx.textAlign=align;ctx.fillText(text,x,y)
}
function star(x,y,r,color){
 ctx.fillStyle=color;ctx.fillRect(x-r,y-.45,r*2,.9);ctx.fillRect(x-.45,y-r,.9,r*2)
}
const trail=document.createElement('canvas'),blue=trail.getContext('2d');
let trailEnd=-1,trailScale=0,finished=false;
function drawYear(t,x,y,unit){
 const end=Math.floor(clamp01((t-13)/5.4)*(penPath.length-1));
 if(trailScale!==unit||end<trailEnd){
  trailScale=unit;trailEnd=-1;trail.width=Math.ceil(7*unit+32);trail.height=Math.ceil(2*unit+32);
  blue.setTransform(2,0,0,2,trail.width/2,16);
  blue.fillStyle='#62bfff';blue.shadowColor='#177cff';blue.shadowBlur=6
 }
 for(let i=trailEnd+1;i<=end;i++){
  const [a,b,draw]=penPath[i];if(!draw)continue;
  const d=.85+unit*.012+.38*sin(i*72+t*3);
  blue.fillRect(a*unit,b*unit,d,d);
  if(i%2===0)blue.fillRect(a*unit+2.3*cos(i*13),b*unit+2*sin(i*37),.95,.95)
 }
 trailEnd=end;tipX=x+penPath[end][0]*unit;tipY=y+penPath[end][1]*unit;
 ctx.save();ctx.globalAlpha=ease((t-13)*6);
 ctx.drawImage(trail,x-trail.width/4,y-8,trail.width/2,trail.height/2);ctx.restore()
}
function renderFlower(t,cx,cy,scale,angle,tilt,progress){
 const {groups,shorts,raw,bases,normal,bright,gx,gy}=filmData;
 const n=quality;
 const ratio=D,w=Math.round(W*ratio),h=Math.round(H*ratio);
 if(!w||!h)return;
 if(!imageData||filmBuffer.width!==w||filmBuffer.height!==h){
  finished=false;filmBuffer.width=w;filmBuffer.height=h;imageData=paper.createImageData(w,h);
  pixels=new Uint32Array(imageData.data.buffer);depthMap=new Float32Array(w*h)
 }
 if(finished&&progress===1){
  ctx.drawImage(filmBuffer,0,0,W,H);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4;
  ctx.drawImage(ink,0,0,W,H);ctx.restore();return
 }
 finished=progress===1;
 const out=pixels,zbuffer=depthMap;
 out.fill(0);zbuffer.fill(-1e6);
 const ca=cos(angle),sa=sin(angle),cb=cos(tilt),sb=sin(tilt),s=scale*ratio/24;
 const unfold=new Float32Array(43),birth=new Float32Array(43);
 for(let id=1;id<=42;id++){
  const onset=3.5+((id*17)%43)*.061;
  unfold[id]=ease((t-onset)/1.95);birth[id]=ease((t-onset+.18)*2);
 }
 const expand=ease((t-1.55)/1.95),base=ease((t-2.4)/2.1);
 const flash=(t*123)|0,amount=Math.sin(progress*Math.PI),width=Math.min(W*.93,H*.91)*ratio;
 const destinationX=w*.5,destinationY=h*.51;
 for(let i=0;i<n;i++){
  const id=groups[i],j=i*5,k=i*10,seed=raw[k+9];
  if(seed>(id?birth[id]:base)*255)continue;
  let x=shorts[j],y=shorts[j+1],z=shorts[j+2];
  if(id&&unfold[id]<1){
   const f=unfold[id],root=bases[id],dx=x-root[0],dz=z-root[2];
   x=root[0]+dx*(.14+.86*f);z=root[2]+dz*(.14+.86*f);
   y=root[1]+(y-root[1])*f-(1-f)*Math.sqrt(dx*dx+dz*dz)*.84
  }
  const a=x*ca+z*sa,b=z*ca-x*sa,zz=b*cb+y*sb,ds=s*(1+zz*.000009);
  let u=(cx*ratio+a*ds),v=(cy*ratio+(y*cb-b*sb)*ds);
  if(expand<1){u+=(1-expand)*(seed-127)*4;v+=(1-expand)*(i%319-160)*4}
  if(progress>0){

   u+=(destinationX+gx[i]*width-u)*progress+amount*(seed-127)*w*.0035;
   v+=(destinationY+gy[i]*width-v)*progress+amount*(i%277-138)*h*.002;
  }
  const xx=u|0,yy=v|0;if(xx<0||yy<0||xx>=w-1||yy>=h-1)continue;
  const m=xx+yy*w;if(zbuffer[m]>zz)continue;zbuffer[m]=zz;
  let color=((seed+flash)&255)<13?bright[i]:normal[i];
  if(progress>.5&&seed<progress*250)color=seed%3===0?0xffdda5ff:0xffeddfff;
  out[m]=color;
  if(progress<.91||width>900||seed%5===0)out[m+1]=out[m+w]=out[m+w+1]=color;
  if(progress<.91&&seed<28&&xx>0&&yy>0){out[m-1]=out[m-w]=color}
 }
 paper.putImageData(imageData,0,0);
 ctx.drawImage(filmBuffer,0,0,W,H);
 ctx.save();ctx.globalAlpha=.4;ctx.globalCompositeOperation='lighter';
 const tiny=Math.max(1,Math.floor(w/9));
 if(!ink)ink=document.createElement('canvas');
 if(ink.width!==tiny||ink.height!==Math.max(1,Math.floor(h/9))){ink.width=tiny;ink.height=Math.max(1,Math.floor(h/9))}
 const glow=ink.getContext('2d');glow.clearRect(0,0,ink.width,ink.height);
 glow.drawImage(filmBuffer,0,0,ink.width,ink.height);ctx.drawImage(ink,0,0,W,H);ctx.restore()
}
function blueprint(t,cx,cy,scale,angle,tilt){
 const ca=cos(angle),sa=sin(angle),cb=cos(tilt),sb=sin(tilt);
 ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=ease((t-1.4)*2)*(1-ease((t-3.55)/2.1));
 ctx.lineWidth=.65;
 function project([x,Y,z]){
  const y=Y-620,a=x*ca+z*sa,b=z*ca-x*sa,k=scale*(1+(y*sb+b*cb)*.00021);
  return [a*k,(y*cb-b*sb)*k]
 }
 for(let n=0;n<Math.min(42,(t-1.45)*29);n++){
  const g=mesh[n].map(project);ctx.strokeStyle=n%2?'#f5a1ceaa':'#94cbffa8';ctx.beginPath();
  for(let i=0;i<7;i+=2){ctx.moveTo(...g[i]);for(let j=1;j<15;j++)ctx.lineTo(...g[i+j*7])}
  for(let i=0;i<15;i+=2){ctx.moveTo(...g[i*7]);for(let j=1;j<7;j++)ctx.lineTo(...g[i*7+j])}
  if(n%6===0){ctx.moveTo(...g[0]);ctx.lineTo(...project([0,985,0]))}
  ctx.stroke()
 }
 for(let i=0;i<3;i++){
  const point=mesh[i*12][84],p=project(point);
  star(...p,4,'#fff');
  textAt('('+point.map(Math.round).join(', ')+')',p[0],p[1]-10,10,'#dcefff')
 }
 ctx.restore()
}
const wingSource=morpho.toString().split('\n');
const wingStart=wingSource.findIndex(l=>l.includes('const flap='));
function filmFrame(t){
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
 const w=Math.min(W,H*.86),land=W>H*1.25,cx=W*.5,cy=H*(land?.46:.423);
 const a=yaw+1.1*(1-ease((t-1.5)/5))+.58*sin((t-6)*.52)*(1-ease((t-13)/5));
 const tilt=pitch+.21*sin((t-3)*.64);
 const close=ease((t-7)/2)*(1-ease((t-10)/2.8));
 const s=Math.min(W/815,H*(land?.00076:.00065))*(1+.57*close)*(1-.15*ease((t-11)/2));
 const y=cy+close*H*.16+ease((t-11.3)/1.7)*H*.048;
 const x=cx+sin(t*.65)*close*w*.125;
 const progress=ease((t-18.8)/3.4),end=ease((t-27)/1.5);
 ctx.save();ctx.globalAlpha=1-end;
 for(const [u,v,p] of points){
  const X=W*u+4*sin(p+t),Y=H*v+6*cos(p+t*.46);
  ctx.fillStyle='rgba(203,222,255,'+(.27+.25*sin(p+t*1.7))+')';ctx.fillRect(X,Y,1.3,1.3)
 }
 if(t<2.35){
  ctx.save();ctx.globalAlpha=1-ease((t-1.5)/.85);
  const cmd='$ python main.py\n  mesh       42 petals\n  vertices   356240\n  project    xyz → screen';
  const typed=cmd.slice(0,Math.floor(t*68))+'▍';
  typed.split('\n').forEach((l,i)=>textAt(l,cx-w*.32,H*.4+i*22,Math.min(14,w*.04),i?'#adc7db':'#ffbddc','left'));ctx.restore()
 }
 if(t>1.45&&t<5.7)blueprint(t,x,y,s,a,tilt);
 if(t>2.35)renderFlower(t,x,y,s,a,tilt,progress);
 const unit=Math.min(W*.20,H*.106);
 if(t>=13)drawYear(t,cx,H*.059+ease((t-19)/3)*H*.125,unit);
 if(t>5.25){
  const enter=ease((t-5.25)/1.4),near=ease((t-8.2)/2)*(1-ease((t-10.9)/2));
  let bx=cx+w*(.34*cos((t-6)*.89)-.54*(1-enter)),by=H*(.42+.205*sin((t-6)*1.1));
  bx+=(cx-bx)*near*.7;by+=(H*.4-by)*near;
  const pull=ease((t-11.6)/1.4);
  bx+=((t<13?cx-unit*1.51:tipX)-bx)*pull;
  by+=((t<13?H*.059+unit*.23:tipY)-by)*pull;
  const leave=ease((t-18.4)/2);
  bx+=(cx+w*.17-bx)*leave;by+=(H*.724-by)*leave;
  const size=w*(.107+.19*near-.063*pull+.023*leave);
  if(t>18.4&&t<20.4)bx+=w*.29*sin(leave*Math.PI);
  morpho(bx,by,size,t,.3*sin(t*2),.42*sin(t*1.4))
 }
 if(t>2&&t<19.5){
  const index=t<6?27:t<10?31:t<13?91:110;
  const size=Math.min(12,w*.031,H*.0175);
  ctx.save();ctx.globalAlpha=ease(t-2)*(1-ease(t-18.2))*.8;
  const step=Math.floor(t*3)%4;
  for(let i=0;i<4;i++){
   const l=index+i,px=land?Math.max(12,cx-w*.80):cx-w*.413,py=Math.min(H*.81,H-52-size*4.65)+size*1.55*i;
   const line=t>=10?wingSource[wingStart+i].trim():codeLines[l-1]||'';
   const fontSize=Math.min(size,w*.74/(.61*line.length));
   textAt(String(t>=10?wingStart+i+37:l+1).padStart(3,'0'),px,py,size,'#857388','left');
   textAt(line,px+size*2.7,py,fontSize,i===step?'#ffd2e5':'#90a8bd','left')
  }ctx.restore()
 }
 if(t>21){
  ctx.save();ctx.globalAlpha=ease(t-21)*(1-end);
  textAt('CAMILLE MARTINS  /  GENERATIVE ART  /  2027',cx,H*.84,Math.min(12,W*.032),'#efd7e6');ctx.restore()
 }
 ctx.restore()
}
function setFilm(on){
 cinema=on;document.body.classList.toggle('film',on);
 $('#tools').textContent=on?'</>':'▷ Filme';
 $('#tools').setAttribute('aria-label',on?'Abrir estúdio':'Ver filme');
 if(on){filmTime=0;yaw=pitch=0;filmPaused=false;$('#hold').textContent='Ⅱ';$('#hold').setAttribute('aria-label','Pausar filme')}
 $('#sky').setAttribute('aria-label',on?'Lírios em partículas. Toque para pausar ou continuar. Arraste para girar.':'Arraste para girar ou toque para dispersar.');
}
function holdMovie(){
 filmPaused=!filmPaused;$('#hold').textContent=filmPaused?'▷':'Ⅱ';
 $('#hold').setAttribute('aria-label',filmPaused?'Continuar filme':'Pausar filme')
}
$('#hold').onclick=holdMovie;
$('#again').onclick=()=>setFilm(true);
$('#tools').onclick=()=>setFilm(!cinema);
