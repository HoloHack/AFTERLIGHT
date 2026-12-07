"""Deterministic artistic 3D barred spiral study, not observation data."""
import argparse, math, subprocess
from pathlib import Path
import numpy as np
import cv2
p=argparse.ArgumentParser();p.add_argument('output',type=Path);p.add_argument('--width',type=int,default=1280);p.add_argument('--height',type=int,default=720);p.add_argument('--seconds',type=float,default=6);p.add_argument('--fps',type=int,default=25);a=p.parse_args()
W,H=a.width,a.height;rng=np.random.default_rng(7319);cv2.setNumThreads(2)
def population(n,offset,spread,height,rate):
 r=np.clip(rng.gamma(2.1,1.9,n),.08,10);arm=rng.integers(0,4,n);theta=arm*math.pi/2+2.25*np.log(r+.65)+.17*np.sin(r*1.3+arm*2.2)+rng.normal(offset,spread+.025*r,n);z=rng.normal(0,height+.012*r,n);xyz=np.stack([r*np.cos(theta),r*np.sin(theta),z],1).astype('float32');energy=(rng.lognormal(-.5,.6,n)*np.exp(-r*.19)*rate*(.65+.35*np.sin(theta*5+r*2)**2)).astype('float32');return xyz,energy
stars=population(180000,0,.11,.09,1);dust=population(100000,.22,.075,.12,2);clusters=population(22000,-.19,.07,.08,.8)
bulge=(rng.normal(size=(45000,3))*[1.2,.75,.46]).astype('float32');be=rng.lognormal(-.1,.55,len(bulge)).astype('float32')*.7
back=np.zeros((H,W,3),np.float32);sx=rng.integers(0,W,2200);sy=rng.integers(0,H,2200);v=np.minimum(rng.lognormal(-3.4,.9,2200),.55);back[sy,sx]=v[:,None]*np.array([.82,.90,1.]);back+=cv2.GaussianBlur(back,(0,0),1.1)*.45
Y,X=np.mgrid[-1:1:complex(H),-1:1:complex(W)].astype('float32');vign=np.clip(1-.23*(X*X+Y*Y),.48,1)[...,None]
a.output.parent.mkdir(parents=True,exist_ok=True)
cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(a.fps),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(a.output)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
def project(points,weights,az,elev,dist):
 ca,sa=np.cos(az),np.sin(az);ce,se=np.cos(elev),np.sin(elev);x=points[:,0]*ca-points[:,1]*sa;y=points[:,0]*sa+points[:,1]*ca;z=points[:,2];depth=y*ce+z*se;vert=y*se-z*ce;scale=H*1.34/(dist+depth);u=(W*.53+x*scale).astype(np.int32);v=(H*.48+vert*scale).astype(np.int32);ok=(u>=0)&(u<W)&(v>=0)&(v<H);return np.bincount(v[ok]*W+u[ok],weights=weights[ok]*(scale[ok]/(H*1.34/dist))**2,minlength=W*H).reshape(H,W).astype('float32')
def glow(x,sigma):return cv2.GaussianBlur(x,(0,0),sigma)
try:
 for i in range(round(a.seconds*a.fps)):
  t=i/max(1,round(a.seconds*a.fps)-1);ease=t*t*(3-2*t);az=-.45+.42*ease;elev=.45+.37*ease;dist=27-5*ease
  s=project(*stars,az,elev,dist);b=project(bulge,be,az,elev,dist);c=project(*clusters,az,elev,dist);d=project(*dust,az,elev,dist);scale=H/720
  opacity=np.exp(-.68*glow(d,2.6*scale));disc=(glow(s,1.1*scale)*.65+glow(s,4.5*scale)*1.4+glow(s,15*scale)*1.05)*opacity;core=glow(b,2.5*scale)*.60+glow(b,12*scale)*1.6+glow(b,35*scale)*.8;blue=(glow(c,.9*scale)*.5+glow(c,4*scale)*1.1)*opacity
  rgb=np.full((H,W,3),[.004,.007,.014],np.float32)+back;rgb+=disc[...,None]*np.array([.72,.60,.48],np.float32)*.65+core[...,None]*np.array([1.,.82,.57],np.float32)*.24+blue[...,None]*np.array([.22,.48,1.],np.float32)*2.1;rgb+=np.minimum(s,2)[...,None]*np.array([.22,.19,.16],np.float32)*.13*opacity[...,None];rgb+=glow(rgb,8*scale)*.10;rgb=(1-np.exp(-rgb*.84))*vign;frame=np.uint8(np.clip(np.power(np.clip(rgb,0,1),.77)*255,0,255))
  if i in (0,round(a.seconds*a.fps)//2,round(a.seconds*a.fps)-1):cv2.imwrite(str(a.output.with_name(a.output.stem+f'-{i:04}.jpg')),cv2.cvtColor(frame,cv2.COLOR_RGB2BGR))
  proc.stdin.write(frame.tobytes())
finally:
 proc.stdin.close();code=proc.wait()
if code:raise SystemExit(code)
