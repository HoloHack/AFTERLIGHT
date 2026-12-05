/* Original educational ray-marched emission/absorption field, not a measured nebula. */
window.AF_NEBULA=(()=>{
'use strict';
const $=id=>document.getElementById(id),d=$('nebula'),canvas=$('nebulaCanvas'),still=$('nebulaStill'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let gl,program,loc={},active=false,raf=0,playing=false,drag=null,failed=false,last=0;
const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fs=`precision highp float;
uniform vec2 res;uniform vec3 params;uniform float detail;
float hash(vec3 p){p=fract(p*.3183099+vec3(.13,.71,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float n=0.,a=.53;for(int i=0;i<4;i++){n+=a*noise(p);p=mat3(.8,.6,0.,-.48,.64,.6,.36,-.48,.8)*p*2.04+7.1;a*=.48;}return n;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 starfield(vec2 uv){vec2 q=uv*180.,i=floor(q),f=fract(q)-.5;float h=hash(vec3(i,5.));float v=exp(-dot(f,f)*80.)*step(.981,h);return vec3(.62,.77,1.)*v*(.3+hash(vec3(i,12.))*1.3);}
void main(){
float mobile=step(res.x,res.y*.82);
vec2 center=vec2(mix(.68,.50,mobile),mix(.54,.75,mobile))*res;
vec2 uv=(gl_FragCoord.xy-center)/min(res.x,res.y);
vec3 ro=vec3(0.,0.,-4.8),rd=normalize(vec3(uv*1.42,1.4));
ro.xz=rot(params.x)*ro.xz;rd.xz=rot(params.x)*rd.xz;
ro.yz=rot(params.y)*ro.yz;rd.yz=rot(params.y)*rd.yz;
vec3 lightPos=vec3(-.8,.52,.45);
float b=dot(ro,rd),cc=dot(ro,ro)-5.7,disc=b*b-cc;
vec3 bg=vec3(.006,.009,.022)+starfield(gl_FragCoord.xy/min(res.x,res.y));
vec3 sum=vec3(0.);float tr=1.;
if(disc>0.){
float t0=max(0.,-b-sqrt(disc)),t1=-b+sqrt(disc);
float ds=(t1-t0)/detail;
float jitter=hash(vec3(floor(gl_FragCoord.xy),2.));
for(int i=0;i<56;i++){
if(float(i)>=detail||tr<.012)break;
vec3 p=ro+rd*(t0+(float(i)+jitter)*ds);
float n=fbm(p*1.9+vec3(0.,2.,0.));
float warp=fbm(p*3.1+vec3(6.4,1.2,9.));
float shell=1.-smoothstep(1.38,2.35,length(p*vec3(.78,1.0,1.)));
float sheet=exp(-pow((p.y+.32*sin(p.x*2.4)+.19*sin(p.z*3.)-.45*(n-.5))*1.65,2.));
float ridge=pow(max(0.,1.-abs(2.*warp-1.)),5.);
float density=max(0.,n-.30)*shell*(.25+2.2*sheet)*(.35+1.25*ridge)*params.z;
float dust=smoothstep(.46,.67,warp)*sheet*shell*1.45;
float light=exp(-length(p-lightPos)*.8);
float ion=smoothstep(.34,.74,n+.28*light);
vec3 gas=mix(vec3(.28,.035,.10),vec3(.10,.42,.83),ion);
gas=mix(gas,vec3(1.,.40,.12),smoothstep(.38,.68,ridge)*(.35+.35*(1.-ion)));
vec3 emission=gas*density*(.55+3.8*light)*(.88+.65*ridge);
float a=1.-exp(-(density*1.8+dust)*ds);
sum+=tr*emission*ds;tr*=1.-a;
}
}
vec3 col=bg*tr+sum;
vec3 lp=lightPos-ro;float st=dot(lp,rd),sd=length(lp-rd*st);
float star=exp(-sd*sd*1600.)*2.8+exp(-sd*sd*58.)*.25;
col+=vec3(1.,.83,.57)*star*(.15+.85*tr);
col=1.-exp(-col*1.65);col=pow(col,vec3(.91));gl_FragColor=vec4(col,1.);
}`;
function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function init(){gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);let a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const n of ['res','params','detail'])loc[n]=gl.getUniformLocation(program,n)}
function stop(){playing=false;cancelAnimationFrame(raf);raf=0;$('nebulaRotate').textContent='Rotate cloud';$('nebulaRotate').setAttribute('aria-pressed','false')}
function fallback(){failed=true;stop();canvas.hidden=true;still.hidden=false;$('nebulaStatus').textContent='Static reference · real Webb observation';document.querySelectorAll('.nebula-controls input,.nebula-controls button:not(#nebulaContinue)').forEach(e=>e.disabled=true)}
function draw(){if(!active||failed)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const scale=Math.min(.85,900/w,600/h);const x=Math.max(1,Math.round(w*scale)),y=Math.max(1,Math.round(h*scale));if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y;gl.viewport(0,0,x,y)}gl.useProgram(program);gl.uniform2f(loc.res,x,y);gl.uniform3f(loc.params,+$('nebulaYaw').value*Math.PI/180,+$('nebulaPitch').value*Math.PI/180,+$('nebulaDensity').value/100);gl.uniform1f(loc.detail,w<700?32:48);gl.drawArrays(gl.TRIANGLES,0,3)}
function update(){for(const [id,suffix]of [['Yaw','°'],['Pitch','°'],['Density','%']])$('nebula'+id+'Value').textContent=$('nebula'+id).value+suffix;draw()}
function loop(t){raf=0;if(!active||!playing||document.hidden)return;if(t-last>100){let v=+$('nebulaYaw').value;$('nebulaYaw').value=v>=180?-180:v+1;last=t;update()}raf=requestAnimationFrame(loop)}
function start(){active=true;still.src=window.AF_MEDIA?.weic2212a||still.src;if(failed)return;try{if(!program)init();canvas.hidden=false;still.hidden=true;$('nebulaStatus').textContent='Live volume · emission and absorption';update()}catch(e){console.info('AFTERLIGHT nebula fallback',e.message);fallback()}}
$('nebulaRotate').onclick=()=>{if(playing){stop();return}if(reduce.matches){$('nebulaYaw').value=(+$('nebulaYaw').value+195)%360-180;update();return}playing=true;last=0;$('nebulaRotate').textContent='Pause rotation';$('nebulaRotate').setAttribute('aria-pressed','true');raf=requestAnimationFrame(loop)};
for(const id of ['Yaw','Pitch','Density'])$('nebula'+id).oninput=()=>{stop();update()};
$('nebulaReset').onclick=()=>{stop();$('nebulaYaw').value=0;$('nebulaPitch').value=0;$('nebulaDensity').value=100;update()};
canvas.addEventListener('pointerdown',e=>{stop();drag={x:e.clientX,y:e.clientY,yaw:+$('nebulaYaw').value,pitch:+$('nebulaPitch').value};canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;$('nebulaYaw').value=Math.round(((drag.yaw+(e.clientX-drag.x)*.25+180)%360+360)%360-180);$('nebulaPitch').value=Math.round(Math.max(-65,Math.min(65,drag.pitch+(e.clientY-drag.y)*.18)));update()});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});window.addEventListener('resize',draw);d.addEventListener('close',()=>{active=false;stop()});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});reduce.addEventListener?.('change',stop);
return {start};
})();
