"""AFTERLIGHT: a six-second original astronomical illustration, not observed data."""
import argparse, os, subprocess
from pathlib import Path
import numpy as np
from scipy.ndimage import zoom, gaussian_filter
from PIL import Image
from numba import set_num_threads
from fast_nebula import integrate
p=argparse.ArgumentParser();p.add_argument('output',type=Path);p.add_argument('--width',type=int,default=1920);p.add_argument('--height',type=int,default=1080);p.add_argument('--steps',type=int,default=80);p.add_argument('--frames',type=int,default=144);p.add_argument('--fps',type=int,default=24);p.add_argument('--time',type=float,default=.45);a=p.parse_args()
set_num_threads(min(4,os.cpu_count() or 1))
W,H,N=a.width,a.height,144
rng=np.random.default_rng(70893)
def noise(n):
 v=rng.random((n,n,n)).astype(np.float32);return zoom(v,(N/n,)*3,order=3,mode='reflect',prefilter=True)[:N,:N,:N].astype('f')
z,y,x=np.mgrid[-1:1:complex(N),-1:1:complex(N),-1:1:complex(N)].astype('f')
f=noise(5)*.30+noise(12)*.31+noise(25)*.23+noise(51)*.12+noise(93)*.04
fine=noise(19)*.65+noise(47)*.35
wall=-.25+.20*np.sin(3.8*z+1.4*y)+.20*np.sin(5.3*y-2.1*z)+.12*np.sin(8*z+5*y)+.16*(fine-.5)
ridge=np.exp(-((x-wall)/(.10+.17*f))**2)
shoulder=np.exp(-((y-.42+.18*np.sin(5*x-3*z))/.37)**2-((x-.30)/.64)**2)
knots=np.exp(-((x+.48-.14*np.sin(5*z))/.24)**2-((y+.34)/.43)**2)
fade=np.clip((1-np.maximum.reduce([abs(x),abs(y),abs(z)]))/.19,0,1)**1.5
cloud=np.clip(np.maximum(0,(f-.36)*3.8)**2.3*(ridge*1.25+shoulder*.52+knots*.50)*fade,0,1.4).astype('f')
sm=gaussian_filter(cloud,.9);gz,gy,gx=np.gradient(sm);lighting=np.clip(.40+(gx*.85+gy*.52-gz*.22)*22,.06,2.1).astype('f')
ion=np.clip((x-wall)*2.3+.36+(fine-.5)*1.2,0,1).astype('f')
# Distant stars have world-space positions rather than screen-locked pixels.
srng=np.random.default_rng(1234);directions=srng.normal(size=(14000,3)).astype('f');directions/=np.linalg.norm(directions,axis=1,keepdims=True);star_positions=directions*80
brightness=np.minimum(srng.lognormal(-3.7,1.25,len(directions)),1.3).astype('f')
X,Y=np.meshgrid(np.linspace(-1,1,W,dtype='f')*W/H,np.linspace(1,-1,H,dtype='f'))
def render(t):
 e=t*t*(3-2*t);origin=np.array([.56-.18*e,-.12+.23*e,-2.12+.90*e],dtype='f');target=np.array([.02,.09,.26],dtype='f');forward=target-origin;forward/=np.linalg.norm(forward);right=np.cross(forward,[0,1,0]).astype('f');right/=np.linalg.norm(right);up=np.cross(right,forward);rays=forward[:,None,None]+.52*(right[:,None,None]*X+up[:,None,None]*Y);rays/=np.linalg.norm(rays,axis=0)
 inv=1/np.where(abs(rays)<1e-5,1e-5,rays);aa=(-1-origin[:,None,None])*inv;bb=(1-origin[:,None,None])*inv;near=np.maximum(np.max(np.minimum(aa,bb),axis=0),0);far=np.min(np.maximum(aa,bb),axis=0);ds=np.maximum(0,far-near)/a.steps
 rgb,trans=integrate(cloud,lighting,ion,origin,rays,near,ds,a.steps)
 relative=star_positions-origin;depth=relative@forward;front=depth>1;relative=relative[front];depth=depth[front];energy=brightness[front];xx=(relative@right/depth/.52/(W/H)+1)*.5*(W-1);yy=(1-relative@up/depth/.52)*.5*(H-1);ix=np.floor(xx).astype(int);iy=np.floor(yy).astype(int);ok=(ix>=0)&(ix<W-1)&(iy>=0)&(iy<H-1);ix,iy,xx,yy,energy=(q[ok] for q in (ix,iy,xx,yy,energy));du=xx-ix;dv=yy-iy;star_field=np.zeros((H,W),dtype='f')
 for sx,sy,weight in [(0,0,(1-du)*(1-dv)),(1,0,du*(1-dv)),(0,1,(1-du)*dv),(1,1,du*dv)]:np.add.at(star_field,(iy+sy,ix+sx),energy*weight)
 star_field+=gaussian_filter(star_field,.8)*.55;stars=star_field[...,None]*np.array([.8,.88,1.],dtype='f')
 star_pos=np.array([.88,.28,1.8],dtype='f')-origin;star_pos/=np.linalg.norm(star_pos)
 sxp=np.dot(star_pos,right)/np.dot(star_pos,forward)/.52;syp=np.dot(star_pos,up)/np.dot(star_pos,forward)/.52
 rr=(X-sxp)**2+(Y-syp)**2;halo=np.exp(-rr/.006)*.17+np.exp(-rr/.00013)*1.35+np.exp(-rr/.000009)*7.
 rgb+=trans[...,None]*(stars+halo[...,None]*np.array([.90,.94,1.],dtype='f')+np.array([.002,.003,.008],dtype='f'));rgb+=gaussian_filter(rgb,(1.5,1.5,0))*.045
 vign=np.clip(1-.13*(X*X+Y*Y),.48,1)[...,None];rgb=(1-np.exp(-rgb*1.45))*vign;rgb=np.clip(rgb+.45*(rgb-gaussian_filter(rgb,(1.8,1.8,0))),0,1);return np.uint8(np.clip(rgb**.80*255,0,255))
a.output.parent.mkdir(parents=True,exist_ok=True)
if a.frames==1:Image.fromarray(render(a.time)).save(a.output,quality=95);raise SystemExit()
proc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(a.fps),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','18','-threads','2','-pix_fmt','yuv420p','-movflags','+faststart',str(a.output)],stdin=subprocess.PIPE)
try:
 for i in range(a.frames):
  frame=render(i/max(1,a.frames-1));proc.stdin.write(frame.tobytes())
  if i in (0,a.frames//2,a.frames-1):Image.fromarray(frame).save(a.output.with_name(a.output.stem+f'-{i:04}.jpg'),quality=95)
  if i%24==0:print(f'Rendered {i+1}/{a.frames}',flush=True)
finally:proc.stdin.close();code=proc.wait()
if code:raise SystemExit(code)
