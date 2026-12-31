'use strict';
const sky=$('#sky'),gpu=$('#gpu'),fx=$('#fx'),ctx=fx.getContext('2d'),stats=$('#stats'),boot=$('#boot');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, tau=2*Math.PI;
let W,H,D,paint,count=0,time=0,yaw=0,pitch=0,spin=0,paused=reduced,ready=false,videoMode=false;
let engine='WebGL';let down=null,target=null,scatter=-10,age=0,frames=0,fps=0,stamp=0,flyX,flyY;
const points=Array.from({length:95},()=>[Math.random(),Math.random(),Math.random()*tau]);
function resize(){
 W=sky.clientWidth;H=sky.clientHeight;D=Math.min(2,devicePixelRatio||1);
 for(const c of [fx,gpu]){c.width=Math.round(W*D);c.height=Math.round(H*D)}
 ctx.setTransform(D,0,0,D,0,0);flyX=W*.2;flyY=H*.59;
}
new ResizeObserver(resize).observe(sky);resize();
function renderer(bytes){
 const gl=gpu.getContext('webgl',{alpha:true,antialias:false,depth:true});
 if(!gl)throw Error('WebGL');
 const program=gl.createProgram();
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);
 }
 shader(gl.VERTEX_SHADER,vertex);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 color;
 void main(){
  float d=length(gl_PointCoord-.5);
  if(d>.5)discard;
  gl_FragColor=vec4(color*(1.-.55*d*d),1.);
 }`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
 function attr(name,n,type,norm,offset){
  const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,type,norm,10,offset);
 }
 attr('pos',3,gl.SHORT,false,0);attr('tint',3,gl.UNSIGNED_BYTE,true,6);attr('seed',1,gl.UNSIGNED_BYTE,true,9);
 const petal=gl.getAttribLocation(program,'petal');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,groups,gl.STATIC_DRAW);
 gl.enableVertexAttribArray(petal);gl.vertexAttribPointer(petal,1,gl.UNSIGNED_BYTE,false,0,0);
 const u={};for(const key of ['scale','rotation','size','t','burst','opening','elapsed','gravity'])u[key]=gl.getUniformLocation(program,key);
 const total=bytes.byteLength/10;
 return (angle,burst,opening)=>{
  const scale=Math.min(H/1130,W/825);
  gl.viewport(0,0,gpu.width,gpu.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(u.scale,2*scale/W,-2*scale/H);
  gl.uniform2f(u.rotation,angle,pitch);gl.uniform1f(u.t,time);
  gl.uniform1f(u.size,Math.max(1.4,scale*D*2.55*Math.sqrt(total/count)));
  gl.uniform1f(u.burst,burst);gl.uniform1f(u.opening,opening);
  gl.uniform1f(u.elapsed,age-reconstruction);gl.uniform1f(u.gravity,cfg.gravity);
  gl.drawArrays(gl.POINTS,0,count);
 };
}
function fallback(){
 if(videoMode)return;videoMode=true;ready=true;surface.hidden=true;
 for(const id of ['wire','config','rebuild'])$('#'+id).hidden=true;boot.hidden=true;
 v.src='lirios.mp4';$('#hint').textContent='Toque para acender os fogos';stats.textContent='Python  /  MP4';
 sky.setAttribute('aria-label','Toque para acender os fogos');controls();
}
gpu.addEventListener('webglcontextlost',fallback);
function controls(){
 btn.textContent=paused?'▶':'Ⅱ';btn.setAttribute('aria-label',paused?'Reproduzir':'Pausar');
 if(videoMode){if(paused)v.pause();else v.play().catch(()=>{paused=true;controls()})}
}
btn.onclick=()=>{paused=!paused;controls()};
bar.oninput=()=>{paused=true;controls();time=+bar.value/30;if(videoMode)v.currentTime=time;draw(+bar.value)};
function pointer(e){
 const rect=sky.getBoundingClientRect();target=[e.clientX-rect.left,e.clientY-rect.top,age];
}
sky.onpointerdown=e=>{
 if(!e.isPrimary)return;sky.setPointerCapture(e.pointerId);
 down={x:e.clientX,y:e.clientY,a:yaw,b:pitch,moved:false};pointer(e);
};
sky.onpointermove=e=>{
 if(!e.isPrimary)return;pointer(e);if(!down||videoMode)return;
 const x=e.clientX-down.x,y=e.clientY-down.y;
 if(Math.hypot(x,y)>5)down.moved=true;
 if(down.moved){yaw=down.a+tau*x/W;pitch=Math.max(-.5,Math.min(.5,down.b+y*2/H))}
};
sky.onpointerup=e=>{if(e.isPrimary&&down&&!down.moved)explode();down=null};
sky.onpointercancel=()=>down=null;
sky.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=(e.key==='ArrowLeft'?-1:1)*.2;
 else if(e.key==='Enter'||e.key===' ')explode();else return;e.preventDefault()
};
function butterfly(dt){
 const follow=target&&age-target[2]<1.7,phase=time*tau/8;
 const x=follow?target[0]:W*(.5-.33*Math.cos(phase)),y=follow?target[1]:H*(.38+.195*Math.cos(phase*2)+.06*Math.sin(phase*3));
 const k=1-Math.exp(-dt*6);
 flyX+=(x-flyX)*k;flyY+=(y-flyY)*k;
 ctx.save();ctx.translate(flyX,flyY);ctx.rotate(.4*Math.cos(phase*3));
 const size=Math.min(W/375,H/410);ctx.scale(size*(.68+.31*Math.cos(phase*15)),size);
 ctx.shadowColor='#198dff';ctx.shadowBlur=9;
 const g=ctx.createLinearGradient(0,-20,0,14);
 g.addColorStop(0,'#c9faff');g.addColorStop(.36,'#21bfff');g.addColorStop(.8,'#3058e7');g.addColorStop(1,'#80ddff');
 ctx.fillStyle=g;
 for(const sign of [-1,1]){
  ctx.save();ctx.scale(sign,1);ctx.beginPath();ctx.moveTo(0,2);
  ctx.bezierCurveTo(6,-14,27,-23,21,-9);ctx.quadraticCurveTo(19,0,9,2);
  ctx.bezierCurveTo(24,7,7,23,1,6);ctx.fill();
  ctx.strokeStyle='#bceaff';ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(5,-12);ctx.stroke();ctx.restore();
 }
 ctx.fillStyle='#c5f8ff';ctx.fillRect(-1,-6,2,15);ctx.restore();
}
const deadline=Date.parse('2027-01-01T00:00:00-03:00');
let fired=false,party=-100,letters=[],lastSecond;
function celebrate(){
 const c=document.createElement('canvas');c.width=600;c.height=125;
 const pen=c.getContext('2d');pen.font='bold italic 76px Georgia,serif';pen.textAlign='center';
 pen.fillText('Feliz Ano Novo!',300,87,570);
 const img=pen.getImageData(0,0,600,125).data;
 letters=[];party=age;
 for(let y=0;y<125;y+=3)for(let x=0;x<600;x+=3)if(img[(y*600+x)*4+3]>95)letters.push([x/600,y/600,Math.random()*6.28,Math.random()]);
}
function clock(now){
 const secs=Math.max(0,Math.ceil((deadline-now)/1000));
 if(secs===lastSecond)return;lastSecond=secs;
 const z=x=>String(x).padStart(2,'0');
 $('#clock').textContent=secs?'2027  ·  '+[Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(z).join(':')+'  BRT':'✦   2027   ✦';
 if(!secs&&!fired&&ready){fired=true;if(!reduced)celebrate()}
}
function explode(){setWire(false);reconstruction=-20;scatter=age;if(videoMode||fired)celebrate()}
function fireworks(){
 const t=age-party;if(t>7)return;
 for(let i=0;i<8;i++){
  const a=t-i*.66;if(a<0||a>1.7)continue;
  ctx.fillStyle=['#ff97ca','#a3deff','#ffe3b1'][i%3];ctx.globalAlpha=1-a/1.7;
  for(let n=0;n<108;n++){
   const b=n*2.4,r=W*(1-Math.exp(-a*2.4))*(.07+.18*(n%13)/13);
   ctx.fillRect(W*(.16+(i*.43)% .68)+r*Math.cos(b),H*(.2+(i*.37)%.55)+r*Math.sin(b)+32*a*a,2,2);
  }
 }
 const spread=Math.max(0,1-t/2)**2+Math.max(0,t-5)**2*.4;
 ctx.globalAlpha=Math.min(1,(7-t)/1.5);ctx.fillStyle='#ffeafa';ctx.shadowColor='#ff3a98';ctx.shadowBlur=0;
 for(const [x,y,a,r] of letters)ctx.fillRect(W*(x+spread*r*Math.cos(a)),H*.46+W*(y-.1+spread*r*Math.sin(a)),1.85,1.85);
 ctx.shadowBlur=0;ctx.globalAlpha=1;
}
let surface=gpu;
let old=0,start=0,previous=0;
// Fall back to a timed frame when the browser throttles animation callbacks.
let raf,timer;
function schedule(){
 if(document.hidden)return;
 const tick=()=>{cancelAnimationFrame(raf);clearTimeout(timer);if(!document.hidden)loop(performance.now())};
 raf=requestAnimationFrame(tick);
 timer=setTimeout(tick,paused&&age-scatter>2&&age-reconstruction>4&&age-party>8&&age-start>2?120:55);
}
document.addEventListener('visibilitychange',()=>{
 cancelAnimationFrame(raf);clearTimeout(timer);old=0;stamp=performance.now();frames=0;
 if(!document.hidden)schedule()
});
function loop(now){
 const dt=old?Math.max(0,Math.min(1.5,(now-old)/1000)):0;old=now;age=now/1000;
 clock(Date.now());
 if(!ready){schedule();return}
 if(!paused)time=videoMode?v.currentTime:(time+dt*cfg.speed)%8;
 const i=Math.min(239,Math.floor(time*30));draw(i);
 const angle=yaw+.29*Math.sin(time*tau/8);
 const t=age-scatter;
 const burst=t<2?Math.sin(Math.PI*t/2)**2:0;
 const opening=reduced?0:Math.min(1,Math.max(0,1-(age-start)/1.45))**3;
 ctx.clearRect(0,0,W,H);
 if(!videoMode){
  count=Math.round(capacity*cfg.density/100);
  paint(angle,burst,opening);finish(surface,angle);
  for(const [x,y,p] of points){
   ctx.fillStyle='rgba(211,224,255,'+(.38+.32*Math.cos(time*tau/4+p))+')';
   ctx.fillRect(x*W,((y+1-time/8)%1)*H,1.4,1.4)
  }
  butterfly(dt);
  frames++;
  if(now-stamp>1000){
   fps=Math.round(frames*1000/(now-stamp));stamp=now;frames=0;
   if(fps<23&&fps>2&&age-start>2)capacity=Math.max(engine==="Canvas"?45000:120000,Math.floor(capacity*.8));
  }
  if(now-previous>120){
   stats.textContent=engine+' · '+count.toLocaleString('pt-BR')+' pts · '+(fps||'—')+' FPS · X '+Math.round(pitch*360/tau)+'° Y '+((Math.round(angle*360/tau)%360+360)%360)+'°';previous=now;
  }
 }
 fireworks();schedule()
}
async function init(){
 controls();draw(0);schedule();
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,reduced?0:ms));
 const intro=(async()=>{
  for(const line of ['  geometry   /  42 petals','  particles  /  356,240','  shader     /  shader.glsl']){
   await wait(240);boot.textContent+='\n'+line;
  }
  await wait(220)
 })();
 try{
  const load=async(name,format)=>{
   const r=await fetch(name,{signal:AbortSignal.timeout?.(16000)});
   if(!r.ok)throw Error(name);return r[format]()
  };
  const [bytes,ids,grid,shaderText]=await Promise.all([
   load('petalas.bin','arrayBuffer'),load('groups.bin','arrayBuffer'),
   load('mesh.json','json'),load('shader.glsl?v=31','text')
  ]);
  groups=new Uint8Array(ids);mesh=grid;vertex=shaderText;
  if(bytes.byteLength!==3562400||ids.byteLength!==356240||mesh.length!==42)throw Error('size');
  try{paint=renderer(bytes)}catch(e){capacity=90000;engine='Canvas';paint=software(bytes)}
  await intro;
  v.hidden=true;boot.hidden=true;start=performance.now()/1000;ready=true;stamp=performance.now();lastSecond=null;
 }catch(e){fallback();lastSecond=null}
}
init();
// Canvas renderer for browsers without a WebGL context.
function software(bytes){
 const canvas=document.createElement('canvas');gpu.replaceWith(canvas);surface=canvas;
 const c=canvas.getContext('2d'),p=new Int16Array(bytes),rgb=new Uint8Array(bytes);
 const colors=new Uint32Array(90000),flare=new Uint32Array(90000),phase=new Uint8Array(90000);
 const dx=new Float32Array(90000),dy=new Float32Array(90000);
 for(let i=0;i<90000;i++){
  const k=i*10, r=rgb[k+6],g=rgb[k+7],b=rgb[k+8];
  colors[i]=0xff000000|(b<<16)|(g<<8)|r;
  flare[i]=0xff000000|(Math.min(255,b+80)<<16)|(Math.min(255,g+80)<<8)|Math.min(255,r+80);
  phase[i]=rgb[k+9];
  const a=phase[i]*.173+p[i*5+1]*.002, d=24*(110+phase[i]*.7);
  dx[i]=d*Math.cos(a);dy[i]=d*Math.sin(a);
 }
 let img,pix,depth;
 return (angle,burst,opening)=>{
  const n=count,d=Math.min(n < 50000 ? .82 : 1.18,D),w=Math.round(W*d),h=Math.round(H*d);
  if(!w||!h)return;
  if(canvas.width!==w||canvas.height!==h||!img){
   canvas.width=w;canvas.height=h;img=c.createImageData(w,h);depth=new Float32Array(w*h);
   pix=new Uint32Array(img.data.buffer);
  }
  pix.fill(0);depth.fill(-40000);
  const scale=Math.min(h/1130,w/825)/24,expand=scale*(1+.35*burst);
  const sx=Math.sin(angle),cx=Math.cos(angle),sy=Math.sin(pitch),cy=Math.cos(pitch);
  const movement=(burst+opening)*scale,shift=h*.5+(opening*5400+burst*cfg.gravity*3480)*scale,flash=(time*160)|0;
  const progress=age-reconstruction;
  const offsets=new Float32Array(43);
  if(progress<3.4)for(let id=0;id<=42;id++){
   const step=Math.max(0,Math.min(1,(progress-.3-id*.045)/1.15));
   offsets[id]=1-step*step*(3-2*step)
  }
  for(let i=0,j=0;i<n;i++,j+=5){
   const offset=offsets[groups[i]],move=movement+offset*scale*1.5;
   const x=p[j],y=p[j+1],z=p[j+2],b=z*cx-x*sx;
   const xx=(w*.5+(x*cx+z*sx)*expand+dx[i]*move)|0;
   const yy=(shift+(y*cy-b*sy)*expand+dy[i]*move+offset*5760*scale)|0;
   if(xx<0||yy<0||xx>=w-1||yy>=h-1)continue;
   const m=xx+yy*w,zz=b*cy+y*sy;if(depth[m]>zz)continue;depth[m]=zz;
   const color=((phase[i]+flash)&255)<16?flare[i]:colors[i];
   pix[m]=pix[m+1]=pix[m+w]=pix[m+w+1]=color;
  }
  c.putImageData(img,0,0)
 }
}
