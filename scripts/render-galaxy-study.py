"""AFTERLIGHT: layered optical galaxy illustration, deterministic seeded art."""
import argparse, math, subprocess
from pathlib import Path
import numpy as np
import cv2
p=argparse.ArgumentParser();p.add_argument('output',type=Path);p.add_argument('--width',type=int,default=1920);p.add_argument('--height',type=int,default=1080);p.add_argument('--fps',type=int,default=24);p.add_argument('--seconds',type=float,default=4);p.add_argument('--still',type=float);a=p.parse_args()
W,H=a.width,a.height; rng=np.random.default_rng(61042);cv2.setNumThreads(2);K=5
# Smooth radial taper, not a clipped radius (which creates a false outer ring).
def arm(n,offset,spread,thickness):
 r=rng.gamma(2.45,1.82,n); side=rng.integers(0,2,n); branch=rng.random(n)<(.10+.22*np.clip(r/8,0,1)); phase=side*np.pi+(2.33+.18*side)*np.log(r+.68)+.26*np.sin(r*1.23+side*1.7)+.12*np.sin(r*3.9+side)+branch*(.38+.17*np.sin(r*.8)); t=phase+rng.normal(offset,spread+.037*r,n); z=rng.normal(0,thickness+.018*r,n); taper=np.exp(-(r/11)**4)*(.15+.85*(1-np.exp(-(r/2.0)**2))); cl=.24+.76*(.5+.5*np.sin(3.6*r+side*2.1+.7*np.sin(r*2.9)))**1.5
 return np.stack([r*np.cos(t),r*np.sin(t),z],1).astype('f'),(taper*cl).astype('f')
def pop(n,offset,spread,thickness,scale):
 xyz,w=arm(n,offset,spread,thickness);return xyz,(w*rng.lognormal(-.6,.66,n)*scale).astype('f')
def diffuse(n):
 r=rng.gamma(2,1.9,n);t=rng.uniform(0,2*np.pi,n);return np.stack([r*np.cos(t),r*np.sin(t),rng.normal(0,.24,n)],1).astype('f'),(np.exp(-(r/9)**4)*rng.lognormal(-.7,.6,n)*.23).astype('f')
stars=pop(220000,0,.20,.17,1.);disk=diffuse(100000);dust=pop(150000,.15,.14,.15,1.8);dust=(dust[0],dust[1]*np.clip((np.linalg.norm(dust[0][:,:2],axis=1)-.55)/1.6,0,1));blue=pop(40000,-.16,.13,.10,1.05);pink=pop(10000,-.08,.07,.09,.9)
bulge=(rng.normal(size=(80000,3))*[1.18,.81,.55]).astype('f');bw=(rng.lognormal(-.5,.5,len(bulge))*.30).astype('f')
stars=(np.concatenate([stars[0],disk[0],bulge]),np.concatenate([stars[1],disk[1],bw]))
# Static distant star field is illustrative. The galaxy itself is perspective projected.
back=np.zeros((H,W,3),np.float32);sx=rng.integers(0,W,3300);sy=rng.integers(0,H,3300);v=np.minimum(rng.lognormal(-3.6,1.,3300),.6);back[sy,sx]=v[:,None]*[.80,.89,1.];back+=cv2.GaussianBlur(back,(0,0),max(.7,H/1080))*1.2
Y,X=np.mgrid[-1:1:complex(H),-1:1:complex(W)].astype('f');vign=np.clip(1-.12*(X*X+Y*Y),.65,1)[...,None]
def layers(pop,az,elev,dist,cx,cy):
 pts,w=pop;ca,sa=np.cos(az),np.sin(az);ce,se=np.cos(elev),np.sin(elev);x=pts[:,0]*ca-pts[:,1]*sa;y=pts[:,0]*sa+pts[:,1]*ca;z=pts[:,2];depth=y*ce+z*se;vert=y*se-z*ce;scale=H*1.52/(dist+depth);u=cx+x*scale;v=cy+vert*scale;iu=np.floor(u).astype('i');iv=np.floor(v).astype('i');ok=(iu>=0)&(iu<W-1)&(iv>=0)&(iv<H-1)&(dist+depth>1);iu,iv,u,v,depth,scale,w=(q[ok] for q in (iu,iv,u,v,depth,scale,w));idx=np.clip(((depth+9)/18*K).astype('i'),0,K-1)*W*H+iv*W+iu;du=u-iu;dv=v-iv;weight=w*(scale/(H*1.52/dist))**2*(H/720)**2
 out=np.zeros(K*W*H,np.float32)
 for shift,f in [(0,(1-du)*(1-dv)),(1,du*(1-dv)),(W,(1-du)*dv),(W+1,du*dv)]:
  np.add.at(out,idx+shift,weight*f)
 return out.reshape(K,H,W)
def blur(x,s):return cv2.GaussianBlur(x,(0,0),max(.5,s*H/720))
def render(t):
 # Elevated orbital reveal into a nearly face-on composition.
 e=t*t*(3-2*t);az=-.80+.58*e;el=.56+.54*e;dist=30-7.5*e;cx=W*(.56-.08*e);cy=H*(.49+.015*e)
 s,d,b,p=(layers(q,az,el,dist,cx,cy) for q in (stars,dust,blue,pink))
 rgb=back.copy()+np.array([.0015,.0025,.005],np.float32)
 # Far-to-near compositing: each dust layer attenuates prior emission only.
 for k in reversed(range(K)):
  opacity=np.exp(-1.3*blur(d[k],1.35)); rgb*=opacity[...,None]
  warm=(blur(s[k],.72)*.42+blur(s[k],2.3)*.70+blur(s[k],10)*.56)
  young=blur(b[k],.8)*.38+blur(b[k],3.2)*.83;neb=blur(p[k],1.3)*.6+blur(p[k],5.0)*.7
  rgb+=(warm[...,None]*np.array([1.,.79,.56],np.float32)*.33+young[...,None]*np.array([.30,.54,1.],np.float32)*1.35+neb[...,None]*np.array([1.,.24,.37],np.float32)*1.8)*np.sqrt(opacity[...,None])
 rgb+=blur(rgb,9)*.065;rgb=(rgb/(rgb+.7))*vign
 return np.uint8(np.clip(np.power(rgb,.82)*255,0,255))
a.output.parent.mkdir(parents=True,exist_ok=True)
if a.still is not None:
 cv2.imwrite(str(a.output),cv2.cvtColor(render(a.still),cv2.COLOR_RGB2BGR));raise SystemExit()
n=round(a.seconds*a.fps);proc=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(a.fps),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','17','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',str(a.output)],stdin=subprocess.PIPE)
try:
 for i in range(n):
  frame=render(i/max(1,n-1));proc.stdin.write(frame.tobytes())
  if i in (0,n//2,n-1):cv2.imwrite(str(a.output.with_name(a.output.stem+f'-{i:04}.jpg')),cv2.cvtColor(frame,cv2.COLOR_RGB2BGR))
finally:
 proc.stdin.close();code=proc.wait()
if code:raise SystemExit(code)
