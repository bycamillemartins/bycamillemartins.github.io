"""LILIES — Generative Art · Camille Martins · New Year 2027"""
import numpy as np,sys
from numpy import sin,cos,pi
from PIL import Image, ImageFilter,ImageChops,ImageDraw
rng=np.random.default_rng(42)
r=rng.random
parts=[]
def add(x,y,z,c,b=1):
  p=np.stack(np.broadcast_arrays(x,y,z),-1).reshape(-1,3)
  parts.append(np.c_[p,np.broadcast_to(np.array(c)*np.asarray(b)[...,None],p.shape)*(.62+.55*r((len(p),1)))])
def line(A,B,c,n=150,w=1):
  p=np.array(A)+r((n,1))*(np.array(B)-A)+rng.normal(0,w,(n,3))
  add(*p.T,c)
def uv(n):return r(n),2*r(n)-1
for i in range(19):
  a=i*2.4
  X=285*cos(a);Z=180*sin(a)
  Y=330+220*r(1)[0]
  u,v=uv(2700)
  d=(sin(pi*u)**.84)*v*34
  add(X*sin(u*1.9)+d,Y+410*(1-u)-110*sin(pi*u)+135*u**6,Z*u-100+15*v,[53,166,128],.53+.35*v+.4*(abs(v)<.06)+.17*u)
for X,Y,Z,R,ax,ay,rot in [(-116,337,-65,149,-.47,.85,.32),(102,312,-48,147,.44,.89,.1),(0,246,24,138,-.17,.85,.54),(-177,453,34,132,-.77,.26,.21),(174,428,50,140,.63,.47,.4),(44,505,126,135,.22,.06,.18),(-74,383,154,152,-.18,.31,.7)]:
  C=np.array([X,Y,Z])
  line(C,[0,985,0],[63,154,99],1200,4)
  N=np.array([sin(ax)*cos(ay),-sin(ay),cos(ax)*cos(ay)])
  A=np.array([cos(ax),0,-sin(ax)])
  B=np.cross(N,A)
  for k in range(6):
    u, v = uv(2900)
    a = rot + k*pi/3 + .08*r(1)[0]
    d = u * (1 - .1 * (k % 2))
    ripple = 1 + .11 * sin(17*u + k)
    w = .35*v * sin(pi*u)**.77 * ripple
    h = .56*sin(2.9*u) - .2*u**6
    h += .14 * (k % 2) * u
    h += .14 * v*v * sin(pi*u)
    h += .034 * sin(27*u) * v**3
    dx = d*cos(a) - w*sin(a)
    dy = d*sin(a) + w*cos(a)
    petal = dx*A[:,None] + dy*B[:,None]
    P = C[:,None] + R*(petal+h*N[:,None])
    edge = .14 + .69*abs(v)**1.7
    f = edge + .24*u + .12*sin(24*v+u*3)
    rose = [235, 28, 105]
    col = rose + f[:,None]*[26,199,141]
    col[u < .18] = [255, 172, 72]
    spots = r(len(u)) < .058
    mask = (u > .2) & (u < .6) & spots
    col[mask] = [102, 17, 71]
    add(*P, col, .73+.28*u+.18*(k%2))
  for k in range(7):
    a=k*2*pi/7
    T=C+R*(N*(.75+.32*r(1)[0])+.31*(A*cos(a)+B*sin(a)))
    line(C,T,[255,237,172],220,1)
    line(T-A*7,T+A*7,[255,147,36],140,3)
# pleated paper
u,v=uv(82000)
a=pi*v
x=(82+197*u)*sin(a)
z=(52+154*u)*cos(a)
y=970-u*(319+58*sin(3*a+.7)+26*sin(6*a)-22*cos(a))
add(x,y,z,[255,162,194],.62+.18*cos(5*a+u*2)+.15*u+.2*(u>.977))
for s in [-1,1]:
  u,v=uv(24000)
  x=s*(-62+269*u+54*v*u)
  y=976-300*u+58*v*u
  add(x,y,87+142*u-30*v+(s==1)*15,[255,174,204],.67+.23*cos(v*4+u)+.22*(abs(v)>.946)+.08*s)
u,v=uv(8200)
add((64+27*u)*v,966+124*u-24*v*v*u,60-30*v*v,[238,136,170],.7+.21*cos(11*v))
for s in [-1,1]:
  u,v=uv(4200);a=2*pi*u
  add(s*(56+59*cos(a)+v*7),964+30*sin(a)-23*cos(a)+10*v,151+23*v+12*sin(a),[255,238,208],.93+.14*v)
  u,v=uv(4200)
  add(s*(68*u+21*v+11*sin(6*u)),970+159*u-28*abs(v)*u,158+v*8,[255,231,204],.87+.16*sin(9*u+v))
line([-13,970,187],[13,970,187],[255,243,218],2100,11)
p=np.vstack(parts).astype('f')
p=p[p[:,2].argsort()]
x,y,z=p[:,:3].T
phase=r(len(x)).astype('f')*6.28
sx,sy=r((2,270))
wing=[]
for s in [-1,1]:
  for j in [0,1]:
    u,v=uv(1500)
    a=pi*2*u;d=np.sqrt((v+1)/2)
    wing.append((s*(22+21*d*cos(a)),(-16 if j==0 else 13)+(18 if j==0 else 14)*d*sin(a)-9*d*cos(a),d))
def frame(i):
  t=2*pi*i/240
  im=np.zeros((1280,720,3),np.uint8)
  for a,b,c in zip((sx*720+13*sin(t+sy*15)).astype(int)%720,((sy-t/(2*pi))*1280).astype(int)%1280,125+100*sin(t*3+sx*118)):
    im[b:b+2,a:a+2]=[c,c*.87,c*.94]
  angle = .29 * sin(t)
  drift = 9 * sin(t)
  rx = x*cos(angle) + z*sin(angle)
  tilt = .055 * z * sin(2*t)
  X = (360 + rx + drift).astype(int)
  Y = (y + 10*cos(t) + tilt).astype(int)
  pulse = cos(phase + 5*t)
  glow = np.maximum(0, pulse)**40
  rgb = p[:, 3:] * .81
  light = glow[:, None] * 108
  col = np.minimum(255, rgb + light)
  col = col.astype('uint8')
  for j,k in [(0,0),(1,0),(1,1),(0,1)]:
    im[Y+j, X+k] = col
  for a,b in zip(X[::997],Y[::997]):
    q=max(0,sin(t*4+a*.002+b))**18
    if q>.03:
      for h in range(-9,10):
        for yy,xx in [(b+h,a),(b,a+h)]:im[yy,xx]=np.maximum(im[yy,xx],int(255*q*(1-abs(h)/10)))
  bx = 360 - 240 * cos(t)
  arc = 222 * (1 - cos(2*t))
  by = 612 - arc + 32 * sin(3*t)
  for a, b, d in wing:
    flap = .63 + .36 * cos(15*t)
    h = a * flap
    l = .45 * cos(3*t)
    dx = h*cos(l) - b*sin(l)
    dy = h*sin(l) + b*cos(l)
    xx = (bx + dx).astype(int)
    yy = (by + dy).astype(int)
    im[yy,xx]=np.array([22+60*d,80+119*d,255+0*d]).T*np.where(d[:,None]>.88,.34,1)
  I=Image.fromarray(im)
  D=ImageDraw.Draw(I)
  for s in [-1,1]:D.line((bx,by-8,bx+s*10,by-26),'#afdfff',1)
  D.line((bx,by-12,bx,by+14),'#82ddff',4)
  small=I.resize((180,320))
  return ImageChops.add(ImageChops.add(I,small.filter(ImageFilter.GaussianBlur(1.3)).resize(I.size).point(lambda x:x*.32)),small.filter(ImageFilter.GaussianBlur(6)).resize(I.size).point(lambda x:x*.18))
if len(sys.argv)==1:frame(0).resize((450,800)).save('test.png')
else:
  for i in range(240):sys.stdout.buffer.write(frame(i).tobytes())
