/* Original cinematic interstitial. Perspective-projected particles in a
   seeded 3D volume, with time-based camera travel. An artistic transition,
   not a physical flight path or a simulation of relativistic travel. */
window.AF_PASSAGE=(()=>{
'use strict';
const $=id=>document.getElementById(id),panel=$('passage'),canvas=$('passageCanvas'),ctx=canvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
let raf=0,seq=0,active=false,started=0,W=1,H=1,previousFocus=null,frames=0,lastDraw=0;const duration=2400;
const chapters=[
 ['First light','A universe written in light.'],
 ['The ringed world','Matter gathers into worlds.'],
 ['Tarantula Nebula','The darkness is a birthplace.'],
 ['The phantom galaxy','Stars gather into islands.'],
 ['The deep field','Distance becomes history.'],
 ['Event horizon','Light encounters the limits of escape.'],
 ['The return','Every journey leads back to perspective.']
];
let seed=78041;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const points=Array.from({length:760},()=>{const a=rand()*Math.PI*2,r=.13+Math.pow(rand(),.7)*3.4,z=rand()*10+.35;return {x:Math.cos(a)*r,y:Math.sin(a)*r,z,c:rand(),size:.4+rand()*1.4}});
const dust=Array.from({length:24},()=>({a:rand()*Math.PI*2,r:.8+rand()*2.3,z:rand()*8+.7,t:rand()}));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=x=>x*x*(3-2*x);
function size(){const r=panel.getBoundingClientRect(),scale=Math.min(devicePixelRatio||1,1.5,900/Math.max(1,r.width),600/Math.max(1,r.height));W=Math.max(1,Math.round(r.width*scale));H=Math.max(1,Math.round(r.height*scale));canvas.width=W;canvas.height=H}
function glow(x,y,r,color){ctx.drawImage(sprite(color),x-r,y-r,r*2,r*2)}
const sprites={};function sprite(col){if(sprites[col])return sprites[col];const im=document.createElement('canvas');im.width=im.height=96;const c=im.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,col);g.addColorStop(1,'rgba(7,10,18,0)');c.fillStyle=g;c.fillRect(0,0,96,96);return sprites[col]=im}
function render(p,to){
 const t=ease(p),phase=clamp(p*1.25,0,1),travel=phase*5.7,angle=(to===5?-.24:.14)*Math.sin(p*Math.PI),cs=Math.cos(angle),sn=Math.sin(angle);
 const cx=W*(.55+.045*Math.sin(p*Math.PI)),cy=H*.45,f=Math.min(W,H)*.73;
 ctx.fillStyle='#070a12';ctx.fillRect(0,0,W,H);
 glow(cx,cy,Math.max(W,H)*.58,to===5?'rgba(137,57,23,.46)':'rgba(45,77,136,.58)');
 ctx.globalCompositeOperation='screen';
 for(const d of dust){let z=((d.z-travel+10)%10)+.15;let x=Math.cos(d.a)*d.r,y=Math.sin(d.a)*d.r;let xx=(x*cs-y*sn)*f/z+cx,yy=(x*sn+y*cs)*f/z+cy;let r=clamp(f*.8/z,8,Math.max(W,H)*.48);glow(xx,yy,r,d.t>.62?'rgba(137,63,39,.08)':'rgba(43,78,152,.075)')}
 for(const s of points){let z=((s.z-travel+10)%10)+.12;let x=s.x*cs-s.y*sn,y=s.x*sn+s.y*cs,xx=cx+x*f/z,yy=cy+y*f/z;if(xx<0||xx>W||yy<0||yy>H)continue;
  const a=clamp((1-z/10)*.65+.12,.12,.75),r=clamp(s.size*f/(z*450),.4,2.5);
  ctx.fillStyle=s.c>.78?'rgba(252,209,157,'+a+')':'rgba(198,220,255,'+a+')';ctx.fillRect(xx-r/2,yy-r/2,r,r);
  if(s.c>.987&&z<3.2){glow(xx,yy,r*8,'rgba(205,222,255,.13)')}
 }
 if(to===2||to===3||to===4){const spiral=to===3,spread=Math.min(W,H)*(.24+.38*t);for(let j=0;j<480;j++){const a=j*2.39996323,r=Math.sqrt((j+.5)/480),a2=a+(spiral?r*5:0)+p*.7,px=cx+Math.cos(a2)*r*spread,py=cy+Math.sin(a2)*r*spread*(spiral?.46:.75);const intensity=(1-r)*.36+.055;ctx.fillStyle=spiral?'rgba(220,184,141,'+intensity+')':'rgba(136,185,250,'+intensity+')';ctx.fillRect(px,py,j%29===0?2:1,j%29===0?2:1)}glow(cx,cy,spread*.72,spiral?'rgba(240,178,93,.22)':'rgba(90,145,232,.24)')}
 ctx.globalCompositeOperation='source-over';
 if(to===5){ctx.save();ctx.translate(cx,cy);ctx.rotate(-.21);const radius=Math.min(W,H)*(.16+.29*t);ctx.strokeStyle='rgba(250,184,112,.90)';ctx.lineWidth=Math.max(1,radius*.032);ctx.shadowColor='#ed9d55';ctx.shadowBlur=0;for(let j=0;j<4;j++){ctx.globalAlpha=1-j*.17;ctx.beginPath();ctx.ellipse(0,0,radius*(1.18+j*.18),radius*(.40+j*.06),0,0,Math.PI*2);ctx.stroke()}ctx.shadowBlur=0;ctx.globalAlpha=1;ctx.fillStyle='#070a12';ctx.beginPath();ctx.arc(0,0,radius*.74,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,197,130,.85)';ctx.lineWidth=Math.max(1,radius*.025);ctx.beginPath();ctx.arc(0,0,radius*.81,Math.PI*1.05,Math.PI*1.95);ctx.stroke();ctx.restore()}
 // A readable editorial vignette, not a flash or strobing warp.
 const g=ctx.createLinearGradient(0,H*.45,0,H);g.addColorStop(0,'rgba(7,10,18,0)');g.addColorStop(1,'rgba(7,10,18,.92)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function finish(restore=true){if(!active)return;active=false;seq++;cancelAnimationFrame(raf);raf=0;panel.hidden=true;panel.style.opacity='';$('passageProgress').style.width='0%';if(restore&&document.activeElement===$('passageSkip'))previousFocus?.focus({preventScroll:true});}
function go(from,to){if(!ctx||reduced.matches||document.hidden||from===to)return;finish(false);previousFocus=document.activeElement;active=true;frames=0;lastDraw=0;panel.dataset.frames='0';const id=++seq;panel.hidden=false;panel.style.opacity='0';$('passageName').textContent=chapters[to][0];$('passageLine').textContent=chapters[to][1];$('passageCount').textContent=String(to+1).padStart(2,'0')+' / 07';size();render(0,to);panel.dataset.frames=String(++frames);started=performance.now();
 const tick=now=>{if(!active||id!==seq)return;const p=clamp((now-started)/duration,0,1);panel.style.opacity=String(Math.min(ease(clamp(p/.13,0,1)),ease(clamp((1-p)/.24,0,1))));if(now-lastDraw>=32||p>=1){lastDraw=now;$('passageProgress').style.width=(p*100)+'%';render(p,to);panel.dataset.frames=String(++frames)}if(p<1)raf=requestAnimationFrame(tick);else finish()};
 raf=requestAnimationFrame(tick)
}
$('passageSkip').onclick=()=>finish();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){finish();e.stopImmediatePropagation()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish(false)});
reduced.addEventListener?.('change',()=>{if(reduced.matches)finish()});
window.addEventListener('resize',()=>{if(active)size()});
return {go,finish};
})();
