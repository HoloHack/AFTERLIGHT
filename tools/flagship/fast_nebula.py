"""Compiled front-to-back integration for an illustrative nebula."""
import numpy as np
from numba import njit, prange
@njit(inline='always')
def trilerp(field,x,y,z):
 n=field.shape[0];x=(x+1)*(n-1)*.5;y=(y+1)*(n-1)*.5;z=(z+1)*(n-1)*.5
 if x<0 or y<0 or z<0 or x>=n-1 or y>=n-1 or z>=n-1:return 0.
 i=int(x);j=int(y);k=int(z);u=x-i;v=y-j;w=z-k
 return ((field[k,j,i]*(1-u)+field[k,j,i+1]*u)*(1-v)+(field[k,j+1,i]*(1-u)+field[k,j+1,i+1]*u)*v)*(1-w)+((field[k+1,j,i]*(1-u)+field[k+1,j,i+1]*u)*(1-v)+(field[k+1,j+1,i]*(1-u)+field[k+1,j+1,i+1]*u)*v)*w
@njit(parallel=True,fastmath=True,cache=True)
def integrate(cloud,lighting,ion,origin,rays,near,ds,steps):
 h,w=near.shape;rgb=np.zeros((h,w,3),np.float32);trans=np.ones((h,w),np.float32)
 for y in prange(h):
  for x in range(w):
   step=ds[y,x]
   if step<=0:continue
   dx,dy,dz=rays[0,y,x],rays[1,y,x],rays[2,y,x];tr=1.;r=g=b=0.
   # Fixed spatial jitter decorrelates visible ray-march strata without temporal flicker.
   jitter=((x*73856093 ^ y*19349663)&1023)/1024.
   for i in range(steps):
    d=near[y,x]+(i+.15+.7*jitter)*step;px=origin[0]+dx*d;py=origin[1]+dy*d;pz=origin[2]+dz*d
    rho=trilerp(cloud,px,py,pz)
    if rho<.0001:continue
    L=trilerp(lighting,px,py,pz);q=trilerp(ion,px,py,pz);alpha=1-np.exp(-rho*step*7.8);weight=tr*alpha*(.10+1.35*L)*(.60+.40*q)
    r+=weight*(1.-.82*q);g+=weight*(.5-.01*q);b+=weight*(.25+.70*q);tr*=1-alpha
    if tr<.001:break
   rgb[y,x,0]=r;rgb[y,x,1]=g;rgb[y,x,2]=b;trans[y,x]=tr
 return rgb,trans
