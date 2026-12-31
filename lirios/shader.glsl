attribute vec3 pos, tint;
 attribute float seed,petal;
 uniform float elapsed,gravity;
 uniform vec2 scale,rotation;
 uniform float t,size,burst,opening;
 varying vec3 color;
 void main(){
  vec3 p=pos/24.;
  float a=rotation.x,b=rotation.y;
  p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
  p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;
  float f=seed*6.283185;
  float r=sin(f*17.+pos.x*.003);
  float q=f*7.+pos.y*.002;
  vec3 dir=vec3(cos(q),sin(q),r);
  p+=burst*(dir*(125.+165.*abs(r))+p*.35);
  float offset=petal>0.?petal*.045:0.;
  float rebuild=1.-smoothstep(.3+offset,1.45+offset,elapsed);
  p.y+=gravity*burst*145.;
  p+=rebuild*(dir*370.+p*.4+vec3(0.,240.,0.));
  p+=opening*(dir*340.+vec3(0.,225.,0.));
  p.y+=6.*sin(t*.785);
  float depth=1.+p.z*.00021;
  gl_Position=vec4(p.xy*scale*depth,-p.z/1500.,1.);
  float sparkle=pow(max(0.,cos(f+t*3.927)),36.);
  gl_PointSize=max(1.,size*depth*(.84+.28*seed+.48*sparkle));
  color=tint*(.86+.2*seed+.00038*p.z)+sparkle*.58;
 }
