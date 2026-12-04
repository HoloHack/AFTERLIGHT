/* Logarithmic light-travel atlas. Artistic objects; not astrometric navigation. */
(()=>{'use strict';
const $=id=>document.getElementById(id), canvas=$('space'), c=canvas.getContext('2d'), slider=$('scale'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
const LY=9460730472580, YEAR=31557600, C=299792.458;
const items=[
 {name:'The Moon',short:'Moon',group:'The neighbourhood',km:384400,desc:'The nearest world beyond our own. Its light reaches us just over a second after leaving its surface.',type:'moon'},
 {name:'The Sun',short:'Sun',group:'Our star',km:149597870.7,desc:'The light warming Earth began its journey roughly eight minutes earlier.',type:'sun'},
 {name:'Proxima Centauri',short:'Proxima',group:'Interstellar space',km:4.24*LY,desc:'Our nearest known star beyond the Sun. Even light needs more than four years to bridge this distance.',type:'red'},
 {name:'Galactic centre',short:'Galactic centre',group:'Our galaxy',km:26000*LY,desc:'Toward the heart of the Milky Way, where dust, stars and a supermassive black hole lie tens of thousands of light-years away.',type:'galaxy'},
 {name:'Andromeda',short:'Andromeda',group:'Beyond the Milky Way',km:2500000*LY,desc:'Our nearest major galactic neighbour. Its light set out approximately 2.5 million years before arriving here.',type:'andromeda'}
];
const lo=Math.log10(items[0].km),hi=Math.log10(items.at(-1).km), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
items.forEach(o=>o.p=(Math.log10(o.km)-lo)/(hi-lo));
const fmt=new Intl.NumberFormat('en-AU',{maximumSignificantDigits:4});
function distance(km){return km>=LY*.1?fmt.format(km/LY)+' light-years':fmt.format(km)+' km'}
function time(km){let s=km/C;return (s<60?fmt.format(s)+' seconds':s<3600?fmt.format(s/60)+' minutes':s<86400?fmt.format(s/3600)+' hours':s<YEAR?fmt.format(s/86400)+' days':fmt.format(s/YEAR)+' years')+' at light speed'}
let target=0,pos=0,yaw=-.3,pitch=.28,playing=false,raf=0,last=0,lastIndex=-1,W=1,H=1,dpr=1,drag=null,visible=true;
let seed=73681;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const stars=Array.from({length:1450},()=>{const a=random()*Math.PI*2,z=random()*2-1,r=Math.sqrt(1-z*z);return [r*Math.cos(a),z,r*Math.sin(a),random(),random()]});
const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(random(),1e-7)))*Math.cos(2*Math.PI*random());
const galaxy=Array.from({length:10500},(_,i)=>{let r=Math.pow(random(),1.5),a=(i%4)*Math.PI/2+r*5.1+gaussian()*(.15+.18*r),h=gaussian()*(.025+.05*(1-r));if(i%6===0){a=random()*Math.PI*2;r*=.45;h*=2}return [r*Math.cos(a),h,r*Math.sin(a),r,random()]});
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),f=x-ix,g=y-iy;const h=(a,b)=>{let n=Math.imul(a,374761393)+Math.imul(b,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};const u=f*f*(3-2*f),v=g*g*(3-2*g);return (h(ix,iy)*(1-u)+h(ix+1,iy)*u)*(1-v)+(h(ix,iy+1)*(1-u)+h(ix+1,iy+1)*u)*v}
function terrain(x,y){let sum=0,a=.53,f=3;for(let i=0;i<5;i++){sum+=a*noise(x*f+9.3,y*f+31.4);f*=2.12;a*=.48}return sum}
const moon=document.createElement('canvas');moon.width=moon.height=512;const mc=moon.getContext('2d');let pixels=mc.createImageData(512,512);
const craters=Array.from({length:45},()=>[random()*2-1,random()*2-1,.025+random()*.14,random()]);
for(let y=0;y<512;y++)for(let x=0;x<512;x++){let nx=(x-256)/255,ny=(y-256)/255,r2=nx*nx+ny*ny,i=(y*512+x)*4;if(r2>=1)continue;let z=Math.sqrt(1-r2),light=Math.max(.025,nx*-.6+ny*-.36+z*.71),n=.17+terrain(nx,ny)*.92;for(const [cx,cy,r,k]of craters){let d=Math.hypot(nx-cx,ny-cy)/r;if(d<1.13)n-=.18*Math.exp(-d*d*3)+.02*k; if(d>.82&&d<1.16)n+=.08*Math.exp(-Math.pow((d-.98)*11,2))}let v=clamp((.39+n*.61)*light*260,0,255);pixels.data[i]=v*.97;pixels.data[i+1]=v*.98;pixels.data[i+2]=v*1.04;pixels.data[i+3]=Math.min(255,(1-r2)*10000)}
mc.putImageData(pixels,0,0);
function resize(){dpr=Math.min(devicePixelRatio||1,1.5);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);draw()}
function glow(x,y,r,stops){const g=c.createRadialGradient(x,y,0,x,y,r);for(const [p,col]of stops)g.addColorStop(p,col);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function project(x,y,z){const a=yaw,b=pitch,xx=x*Math.cos(a)-z*Math.sin(a),zz=x*Math.sin(a)+z*Math.cos(a),yy=y*Math.cos(b)-zz*Math.sin(b),depth=y*Math.sin(b)+zz*Math.cos(b);return [xx,yy,depth]}
function background(){c.fillStyle='#080b12';c.fillRect(0,0,W,H);let cx=W*.67,cy=H*.42;glow(cx,cy,Math.max(W,H)*.8,[[0,'rgba(38,48,76,.25)'],[1,'rgba(8,11,18,0)']]);for(const s of stars){const q=project(s[0],s[1],s[2]);let depth=q[2]+1.65,x=W*.5+q[0]/depth*W*.75,y=H*.45+q[1]/depth*H*.75;if(x<0||x>W||y<0||y>H)continue;let brightness=.15+s[3]*.6,r=.45+Math.pow(s[4],8)*1.8;c.fillStyle='rgba(214,225,248,'+brightness+')';c.fillRect(x,y,r,r);if(s[4]>.996)glow(x,y,6,[[0,'rgba(227,235,255,.8)'],[1,'rgba(227,235,255,0)']])}}
function object(o,alpha,scale){if(alpha<.003)return;c.save();c.globalAlpha=alpha;let mobile=W<750,cx=W*(mobile?.50:.68),cy=H*(mobile?.20:.40),r=Math.min(W,H)*(mobile?.24:.28)*scale;c.translate(cx,cy);
if(o.type==='moon'){c.drawImage(moon,-r,-r,r*2,r*2);c.strokeStyle='rgba(191,208,235,.32)';c.lineWidth=1;c.beginPath();c.arc(0,0,r+12,0,Math.PI*2);c.stroke()}
else if(o.type==='sun'||o.type==='red'){let red=o.type==='red';glow(0,0,r*2.1,[[0,red?'rgba(235,77,43,.9)':'rgba(255,213,126,.94)'],[.40,red?'rgba(255,99,47,.45)':'rgba(255,177,56,.45)'],[.52,'rgba(255,121,38,.12)'],[1,'rgba(255,90,20,0)']]);c.save();c.beginPath();c.arc(0,0,r*.86,0,Math.PI*2);c.clip();const g=c.createRadialGradient(-r*.22,-r*.22,0,0,0,r);g.addColorStop(0,red?'#ffca92':'#fff5c9');g.addColorStop(.65,red?'#e46a3e':'#f1ad42');g.addColorStop(1,'#9b3a1b');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);for(let i=0;i<850;i++){let a=i*2.399963,d=Math.sqrt(i/850)*r*.86,xx=Math.cos(a)*d,yy=Math.sin(a)*d;c.strokeStyle=i%3?'rgba(255,230,155,.13)':'rgba(123,47,24,.17)';c.beginPath();c.arc(xx,yy,r*(.008+(i%11)*.001),a,a+2.4);c.stroke()}c.restore()}
else{let rr=r*(mobile?1.8:2.05),old=pitch;pitch=o.type==='andromeda'?pitch+.89:pitch+.67;glow(0,0,rr*1.1,[[0,'rgba(239,189,121,.50)'],[.18,'rgba(207,154,113,.16)'],[.58,'rgba(86,127,194,.09)'],[1,'rgba(90,110,170,0)']]);for(const p of galaxy){let q=project(p[0],p[1],p[2]);let perspective=1/(1+q[2]*.25),x=q[0]*rr*perspective,y=q[1]*rr*perspective;let a=(.15+(1-p[3])*.48)*(.55+p[4]*.45);c.fillStyle=p[3]<.22?'rgba(255,211,145,'+a+')':'rgba(165,188,235,'+a+')';let size=(.8+(1-p[3])*1.9)*perspective;c.fillRect(x,y,size,size)}pitch=old;glow(0,0,r*.24,[[0,'rgba(255,240,197,.9)'],[.2,'rgba(255,208,135,.45)'],[1,'rgba(255,184,100,0)']])}
c.restore()}
function nearest(p){return items.reduce((best,o,i)=>Math.abs(o.p-p)<Math.abs(items[best].p-p)?i:best,0)}
function draw(){if(!c)return;background();let i=items.findIndex(o=>o.p>=pos);if(i<=0)object(items[0],1,1);else{let a=items[i-1],b=items[i],f=clamp((pos-a.p)/(b.p-a.p),0,1),blend=f*f*(3-2*f);object(a,1-blend,1+.38*f);object(b,blend,.64+.36*f)}}
function update(){let k=10**(lo+(hi-lo)*pos),i=nearest(pos),o=items[i];$('landmarkNote').textContent=Math.abs(pos-o.p)<.001?'At this landmark':'Nearest landmark shown';$('distance').textContent=distance(k);$('lightTime').textContent=time(k);if(i!==lastIndex){lastIndex=i;$('object').textContent=o.name+'.';$('chapter').textContent=String(i+1).padStart(2,'0')+' / '+o.group;$('description').textContent=o.desc;[...$('destinations').children].forEach((b,j)=>b.setAttribute('aria-current',String(j===i)));$('announce').textContent=o.name}slider.value=Math.round(target*1000);slider.setAttribute('aria-valuetext',distance(10**(lo+(hi-lo)*target)))}
function frame(t){raf=0;let dt=last?Math.min((t-last)/1000,.05):.016;last=t;if(playing){target=Math.min(1,target+dt*.036);if(target>=1)stopPlay()}let diff=target-pos;pos=reduce.matches?target:pos+diff*(1-Math.exp(-dt*6));if(Math.abs(diff)<.00005)pos=target;update();draw();if(visible&&(playing||pos!==target))request()}
function request(){if(!raf&&visible)raf=requestAnimationFrame(frame)}
function set(p){target=clamp(p,0,1);if(reduce.matches){pos=target;update();draw()}else request()}
function stopPlay(){playing=false;$('auto').setAttribute('aria-pressed','false');$('auto').textContent=reduce.matches?'Next landmark':'Play journey'}
slider.oninput=()=>{stopPlay();set(Number(slider.value)/1000)};
for(const [i,o]of items.entries()){const b=document.createElement('button');let label=document.createElement('span'),sub=document.createElement('small');label.textContent=o.short;sub.textContent=distance(o.km);b.append(label,sub);b.onclick=()=>{stopPlay();set(o.p)};$('destinations').append(b)}
$('auto').onclick=()=>{if(playing){stopPlay();return}if(target>=.999)set(0);if(reduce.matches){set(items[(nearest(target)+1)%items.length].p);return}playing=true;$('auto').setAttribute('aria-pressed','true');$('auto').textContent='Pause journey';request()};
$('reset').onclick=()=>{yaw=-.3;pitch=.28;draw()};$('orbitLeft').onclick=()=>{yaw-=.22;draw()};$('orbitRight').onclick=()=>{yaw+=.22;draw()};
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag.yaw+(e.clientX-drag.x)*.006;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.005,-1.2,1.2);draw()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>drag=null);
window.addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible){cancelAnimationFrame(raf);raf=0;stopPlay()}else{last=0;request()}});reduce.addEventListener?.('change',()=>{stopPlay();set(target)});
if(reduce.matches)$('auto').textContent='Next landmark';resize();update();draw();
})();
