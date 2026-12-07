"""Deterministic original illustrative Earth shots. Maps are credited separately."""
import sys, math, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from subprocess import Popen, PIPE
stage=Path(sys.argv[1]); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
W,H,FPS=1920,1080,25
N=760; frames=7*FPS
def load(p):
    return np.asarray(Image.open(p).convert('RGB'),dtype=np.float32)/255
day=load(stage/'earth/day.webp')
night=load(stage/'earth/night.webp')
cloud=load(stage/'universe/maps/earth_clouds.webp')[:,:,0]
rng=np.random.default_rng(491)
bg=Image.new('RGB',(W,H),(2,4,9)); draw=ImageDraw.Draw(bg)
for i in range(660):
    x=int(rng.integers(W)); y=int(rng.integers(H)); b=int(rng.integers(20,108)); r=1 if i%53==0 else 0
    draw.ellipse((x-r,y-r,x+r,y+r),fill=(b,int(b*1.06),min(255,int(b*1.24))))
xy=np.linspace(-1.035,1.035,N,dtype=np.float32)
x,y=np.meshgrid(xy,-xy); r2=x*x+y*y; z=np.sqrt(np.maximum(0,1-r2))
mask=r2<=1; halo=(r2>1)&(r2<1.07)
# Obliquity-inspired tilt of the presentation, not an ephemeris.
tilt=.20
X=x*np.cos(tilt)+y*np.sin(tilt);Y=-x*np.sin(tilt)+y*np.cos(tilt)
lat=np.arcsin(np.clip(Y,-1,1)); lon=np.arctan2(X,z)
v=np.clip((.5-lat/np.pi)*(day.shape[0]-1),0,day.shape[0]-1)
sun=np.array([-.62,.26,.74],dtype=np.float32);sun/=np.linalg.norm(sun)
mu=x*sun[0]+y*sun[1]+z*sun[2]; light=.018+.982*np.power(np.maximum(mu,0),.66)
nightweight=1-np.clip((mu+.075)/.19,0,1)
rim=np.power(np.maximum(0,1-z),3.1)*np.clip((mu+.2)/.8,0,1)
def sample(im,u,v):
    h,w=im.shape[:2]; u=(u%1)*w; vv=np.clip(v,0,1)*(h-1)
    ix=np.floor(u).astype(np.int32)%w; iy=np.floor(vv).astype(np.int32); jx=(ix+1)%w; jy=np.minimum(iy+1,h-1)
    a=(u-np.floor(u)).astype(np.float32); b=(vv-iy).astype(np.float32)
    if im.ndim==3:a=a[...,None];b=b[...,None]
    return (im[iy,ix]*(1-a)+im[iy,jx]*a)*(1-b)+(im[jy,ix]*(1-a)+im[jy,jx]*a)*b
def font(size,serif=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf' if serif else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',size)
def typography(kind):
    lay=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(lay)
    if kind==0:
        d.text((128,330),'A F T E R L I G H T',font=font(28),fill=(221,195,163,255))
        d.text((120,394),'A light',font=font(104,True),fill=(240,241,243,255))
        d.text((120,506),'in the dark.',font=font(104,True),fill=(240,241,243,255))
        d.text((128,670),'An astronomical short film',font=font(28),fill=(184,202,221,255))
    else:
        d.text((128,385),'Everything',font=font(86,True),fill=(240,241,243,255))
        d.text((128,483),'returns here.',font=font(86,True),fill=(240,241,243,255))
        d.text((128,632),'The only home we know.',font=font(27),fill=(188,205,224,255))
    d.text((128,993),'Illustrative Earth render · NASA Earth maps / Solar System Scope clouds',font=font(19),fill=(175,188,205,255))
    return lay
def smooth(t):return t*t*(3-2*t)
for kind in (0,1):
    text=typography(kind); dest=out/('opening.mp4' if kind==0 else 'return.mp4')
    proc=Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-threads','3','-movflags','+faststart',str(dest)],stdin=PIPE)
    for i in range(frames):
        t=i/(frames-1); f=smooth(t)
        u=lon/(2*np.pi)+(.51 if kind==0 else .86)+.07*t
        d=sample(day,u,.5-lat/np.pi); n=sample(night,u,.5-lat/np.pi)
        c=sample(cloud,u+.015*t,.5-lat/np.pi); c=np.clip((c-.13)/.72,0,1)*.78
        col=(d*(1-c[...,None])+np.array([.91,.94,.98],dtype=np.float32)*c[...,None])*light[...,None]
        col+=n*nightweight[...,None]*.8
        col+=rim[...,None]*np.array([.06,.16,.31],dtype=np.float32)
        rgba=np.zeros((N,N,4),dtype=np.uint8)
        rgba[:,:,:3]=np.clip(col*255,0,255).astype(np.uint8)
        rgba[:,:,3]=np.where(mask,255,0)
        rgba[halo,:3]=[66,139,223];rgba[halo,3]=(np.maximum(0,1-(r2[halo]-1)/.07)**2*105*np.clip((mu[halo]+.3)/1.1,0,1)).astype(np.uint8)
        size=int((790+80*f) if kind==0 else (835-72*f))
        planet=Image.fromarray(rgba).resize((size,size),Image.Resampling.LANCZOS)
        shot=bg.copy().convert('RGBA'); cx=int(1395+(f-.5)*55); cy=520
        shot.alpha_composite(planet,(cx-size//2,cy-size//2))
        opacity=min(1,max(0,(t-.055)*4),max(0,(1-t)*8) if kind==0 else 1)
        title=text.copy(); title.putalpha(title.getchannel('A').point(lambda a:int(a*opacity)));shot.alpha_composite(title)
        fade=min(1,t*7) if kind==0 else min(1,(1-t)*5)
        final=Image.blend(Image.new('RGB',(W,H),(2,4,9)),shot.convert('RGB'),fade)
        if i==100:final.save(out/('opening-preview.jpg' if kind==0 else 'return-preview.jpg'),quality=88)
        proc.stdin.write(final.tobytes())
    proc.stdin.close()
    if proc.wait():raise RuntimeError('FFmpeg failed')
# Original ambient composition: evolving, stereo additive synthesis; no sampled music.
sr=48000; duration=46
t=np.arange(sr*duration,dtype=np.float32)/sr
L=np.zeros_like(t);R=np.zeros_like(t)
for start,notes in [(0,[55,82.4069,110,164.8138]),(7,[49,73.416,98,146.832]),(15,[58.2705,87.307,116.541,174.614]),(23,[43.6535,65.406,87.307,130.813]),(31,[41.2034,61.735,82.407,123.471]),(39,[55,82.4069,110,164.8138])]:
    local=t-start; env=np.clip(local/2.2,0,1)*np.clip((10.3-local)/3,0,1)
    for j,f in enumerate(notes):
        tone=np.sin(2*np.pi*f*t+0.21*np.sin(2*np.pi*.14*t+j))*env*(.065/(j+1)**.72)
        tone+=np.sin(2*np.pi*(f*2.001)*t+j)*env*.006
        L+=tone*(.65+.17*(-1)**j);R+=tone*(.65-.17*(-1)**j)
    pulse=np.exp(-np.maximum(local,0)*.92)*(local>=0)*np.sin(2*np.pi*notes[0]*.5*t)*.026
    L+=pulse;R+=pulse
fade=np.clip(t/1.8,0,1)*np.clip((duration-t)/4,0,1)
stereo=np.stack([L*fade,R*fade],axis=1)
with wave.open(str(out/'score.wav'),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((np.clip(stereo,-1,1)*32767).astype('<i2').tobytes())
