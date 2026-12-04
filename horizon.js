/* AFTERLIGHT / Genesis: original, illustrative live gravitational lens. */
(()=>{'use strict';
const canvas=document.getElementById('horizonCanvas'),fallback=document.getElementById('horizonFallback'),status=document.getElementById('horizonStatus');
if(!canvas||!fallback)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const controls={tilt:document.getElementById('horizonTilt'),lens:document.getElementById('horizonLens'),zoom:document.getElementById('horizonZoom')};
let gl=null,program=null,loc={},raf=0,active=false,mode='software',yaw=-.12,elapsed=0,last=0,drag=null;
const vertex='attribute vec2 aPosition; void main(){gl_Position=vec4(aPosition,0.,1.);}';
const source=`precision highp float;
uniform vec2 uResolution;
uniform float uTime,uTilt,uLens,uZoom,uYaw;
#define PI 3.14159265359
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p*2.03+17.1;a*=.48;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 stars(vec2 p,float density,float seed){
 vec2 cell=floor(p*density), q=fract(p*density)-.5;
 float h=hash(cell+seed),h2=hash(cell+seed+23.8);
 q-=vec2(hash(cell+8.3)-.5,hash(cell+13.7)-.5)*.64;
 float size=mix(.022,.105,pow(h2,9.));
 float point=exp(-dot(q,q)/(size*size))*step(.88,h);
 float aura=exp(-dot(q,q)/(size*size*9.))*step(.986,h)*.3;
 vec3 c=mix(vec3(.58,.72,1.),vec3(1.,.80,.58),hash(cell+4.2));
 return c*(point*mix(.45,2.6,pow(h2,7.))+aura);
}
void main(){
 vec2 res=uResolution;
 float mobile=step(res.x,res.y);
 vec2 center=vec2(mix(.67,.51,mobile),mix(.53,.70,mobile))*res;
 vec2 uv=(gl_FragCoord.xy-center)/min(res.x,res.y)/uZoom;
 float r=length(uv),angle=atan(uv.y,uv.x);
 vec2 deflected=uv*(1.-uLens*.047/(r*r+.0028));
 vec2 sky=deflected+vec2(.45,-.18);
 float dust=fbm(sky*5.+vec2(4.,1.));
 float cloud=pow(max(0.,dust-.29),2.5);
 float band=exp(-abs(sky.y+.24*sin(sky.x*1.5))*.95);
 vec3 color=vec3(.005,.008,.016)+cloud*band*vec3(.09,.12,.22);
 color+=stars(sky,124.,6.)+stars(sky,245.,37.)*.48;
 color+=stars(sky,48.,93.)*.95;
 vec2 p=rot(uYaw)*uv;
 float flattening=mix(.075,.65,uTilt);
 float d=length(vec2(p.x,p.y/flattening));
 float phi=atan(p.y/flattening,p.x);
 float edge=smoothstep(.184,.225,d)*(1.-smoothstep(.56,.96,d));
 float spiral=fbm(vec2(log(max(d,.04))*18.,phi*3.+uTime*.10));
 float fine=.5+.5*sin(log(max(d,.03))*88.+spiral*10.+sin(phi*4.-uTime*.13)*2.);
 float filaments=pow(.16+.84*spiral,1.6)*(.48+.52*fine);
 float inner=exp(-max(0.,d-.19)*4.9);
 float doppler=.55+.65*smoothstep(-.5,.5,p.x);
 vec3 plasma=mix(vec3(.90,.20,.035),vec3(1.,.88,.61),pow(inner,.65));
 vec3 disk=plasma*edge*filaments*inner*doppler*5.0;
 // Approximate higher-order lensed images of the disk. Not relativistic ray tracing.
 float upper=step(0.,p.y);
 float arcR=.203+.115*pow(abs(sin(angle+uYaw)),1.5)*(1.-uTilt*.68);
 float arcWidth=.016+.020*(1.-abs(cos(angle)));
 float arc=exp(-pow((r-arcR)/arcWidth,2.));
 float arc2=exp(-pow((r-(.185+.044*abs(sin(angle+uYaw))))/.007,2.));
 float texture=.45+.55*fbm(vec2(angle*8.,r*90.+uTime*.08));
 vec3 ring=vec3(1.,.53,.19)*(arc*(.28+.72*upper)*texture*2.8+arc2*1.15)*uLens*doppler;
 float glow=exp(-abs(r-.203)*25.)*.12*uLens;
 color+=vec3(.90,.30,.08)*glow;
 color*=smoothstep(.158,.169,r);
 color+=ring*smoothstep(.156,.166,r);
 color+=disk*max(smoothstep(.159,.169,r),1.-upper);
 float photon=exp(-pow((r-.172)/.0035,2.))*.38*uLens;
 color+=photon*vec3(1.,.76,.40);
 color=1.-exp(-color*1.18);
 color=pow(color,vec3(.93));
 float vig=1.-.22*clamp(length((gl_FragCoord.xy/res-.5)*1.2),0.,1.);
 gl_FragColor=vec4(color*vig,1.);
}`;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function init(){try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL unavailable');program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,source));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'aPosition');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const n of ['uResolution','uTime','uTilt','uLens','uZoom','uYaw'])loc[n]=gl.getUniformLocation(program,n);mode='WebGL';}catch(e){mode='software';console.info('AFTERLIGHT: using illustrative Canvas fallback',e.message)}}
function values(){return {tilt:+controls.tilt.value/100,lens:+controls.lens.value/100,zoom:+controls.zoom.value/100}}
function drawFallback(){let c=fallback.getContext('2d'),w=fallback.width,h=fallback.height,v=values(),m=Math.min(w,h),mobile=w<h,cx=w*(mobile?.51:.67),cy=h*(mobile?.30:.47),r=m*.17*v.zoom;c.fillStyle='#080b13';c.fillRect(0,0,w,h);for(let i=0;i<650;i++){let x=(Math.sin(i*73.41)*43758.5453)%1,y=(Math.sin(i*19.22)*16721.487)%1;x=(x+1)%1*w;y=(y+1)%1*h;let dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d<r)continue;let lens=1+v.lens*r*r/(d*d+1)*.4;c.fillStyle=i%13===0?'#ddd2af':'#99a8c0';c.globalAlpha=.2+(i%7)*.09;c.beginPath();c.arc(cx+dx*lens,cy+dy*lens,.35+(i%11===0?1.1:0),0,Math.PI*2);c.fill()}c.globalAlpha=1;c.save();c.translate(cx,cy);c.rotate(-yaw);let g=c.createRadialGradient(0,0,r*.6,0,0,r*2.5);g.addColorStop(0,'#100604');g.addColorStop(.4,'#efa051');g.addColorStop(.65,'#672719');g.addColorStop(1,'#08090b00');c.fillStyle=g;c.beginPath();c.ellipse(0,0,r*2.5,r*(.25+v.tilt*1.2),0,0,Math.PI*2);c.fill();c.restore();c.fillStyle='#010204';c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,170,91,'+v.lens*.9+')';c.lineWidth=Math.max(1,r*.035);c.beginPath();c.arc(cx,cy,r*1.13,0,Math.PI*2);c.stroke();c.save();c.translate(cx,cy);c.rotate(-yaw);c.strokeStyle='#eea868';c.globalAlpha=.7;c.lineWidth=r*.09;c.beginPath();c.ellipse(0,0,r*2.15,r*(.17+v.tilt*.67),0,0,Math.PI);c.stroke();c.restore()}
function resize(){if(!active)return;let w=canvas.parentElement.clientWidth,h=canvas.parentElement.clientHeight;if(!w||!h)return;let scale=Math.min(1,1250/w,850/h);let x=Math.max(1,Math.round(w*scale)),y=Math.max(1,Math.round(h*scale));if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y;fallback.width=x;fallback.height=y;if(mode==='WebGL')gl.viewport(0,0,x,y)}}
function draw(t){if(!active)return;resize();let v=values();if(mode==='WebGL'){gl.useProgram(program);gl.uniform2f(loc.uResolution,canvas.width,canvas.height);gl.uniform1f(loc.uTime,t);gl.uniform1f(loc.uTilt,v.tilt);gl.uniform1f(loc.uLens,v.lens);gl.uniform1f(loc.uZoom,v.zoom);gl.uniform1f(loc.uYaw,yaw);gl.drawArrays(gl.TRIANGLES,0,3)}else drawFallback()}
function loop(t){raf=0;if(!active||document.hidden||reduce.matches)return;if(t-last>32){elapsed+=Math.min((t-last)/1000,.12);last=t;draw(elapsed)}raf=requestAnimationFrame(loop)}
function start(){if(active&&!raf&&!reduce.matches&&!document.hidden)raf=requestAnimationFrame(loop)}
function stop(){cancelAnimationFrame(raf);raf=0}
function renderState(){canvas.hidden=mode!=='WebGL'||!active;fallback.hidden=mode==='WebGL'||!active;status.textContent=mode==='WebGL'?'Live WebGL illustration':'Canvas illustration / GPU unavailable';}
function activate(){if(!gl&&!program&&mode!=='WebGL')init();active=true;renderState();draw(elapsed);start()}
function deactivate(){active=false;stop();canvas.hidden=true;fallback.hidden=true}
for(const [name,el] of Object.entries(controls)){el.addEventListener('input',()=>{document.getElementById('horizon'+name[0].toUpperCase()+name.slice(1)+'Value').textContent=el.value+'%';if(active)draw(elapsed)})}
document.getElementById('horizonReset').onclick=()=>{controls.tilt.value=24;controls.lens.value=100;controls.zoom.value=100;yaw=-.12;Object.values(controls).forEach(e=>e.dispatchEvent(new Event('input')))};
let stage=document.getElementById('main');stage.addEventListener('pointerdown',e=>{if(!active||e.target.closest('button,a,input,nav,header,footer,.horizon-controls'))return;drag={id:e.pointerId,x:e.clientX,yaw};stage.setPointerCapture(e.pointerId)});stage.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId){yaw=drag.yaw+(e.clientX-drag.x)*.004;draw(elapsed)}});['pointerup','pointercancel'].forEach(k=>stage.addEventListener(k,()=>drag=null));window.addEventListener('resize',()=>{if(active)draw(elapsed)});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start()});reduce.addEventListener?.('change',()=>{if(reduce.matches){stop();if(active)draw(elapsed)}else start()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();mode='software';renderState();if(active)draw(elapsed)});canvas.addEventListener('webglcontextrestored',()=>{init();renderState();if(active)draw(elapsed)});
window.AF_HORIZON={activate,deactivate,get mode(){return mode}};
})();
