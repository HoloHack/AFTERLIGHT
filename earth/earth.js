/* NASA texture projection with approximate Lambertian lighting and atmospheric rim. */
(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('globe'),fallback=$('fallback'),reduce=matchMedia('(prefers-reduced-motion: reduce)'),PI=Math.PI,rad=PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dayURL='https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg';
const nightURL='https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_01deg.jpg';
let gl=null,program=null,loc={},maps=[],raw=[],ready=false,software=false,air=true,lights=true,spin=false,raf=0,last=0,drag=null;
const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fs=`precision highp float;
uniform vec2 res;uniform vec4 view;uniform vec2 flags;uniform sampler2D dayMap,nightMap;
const float PI=3.14159265;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
float mobile=step(res.x,res.y*.85);
vec2 center=vec2(mix(.69,.50,mobile),mix(.53,.78,mobile))*res;
float radius=min(res.x,res.y)*mix(.37,.43,mobile)*view.w;
vec2 p=(gl_FragCoord.xy-center)/radius;float r=length(p);
vec2 cell=floor(gl_FragCoord.xy/5.);vec2 q=fract(gl_FragCoord.xy/5.)-.5;
float h=hash(cell);float star=exp(-dot(q,q)*75.)*step(.983,h)*(.25+.7*hash(cell+13.));
vec3 col=vec3(.004,.008,.016)+vec3(.72,.82,1.)*star;
float lon=view.x,lat=view.y;vec3 sun=vec3(sin(view.z-lon),0.,cos(view.z-lon));sun=vec3(sun.x,-sin(lat)*sun.z,cos(lat)*sun.z);
if(r<1.){
float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(p,z);
float yy=p.y*cos(lat)+z*sin(lat),zz=z*cos(lat)-p.y*sin(lat);
float phi=atan(p.x,zz)+lon;vec2 uv=vec2(fract(phi/(2.*PI)+.5),.5-asin(clamp(yy,-1.,1.))/PI);
vec3 base=texture2D(dayMap,uv).rgb;vec3 night=texture2D(nightMap,uv).rgb;
float lit=dot(n,sun),day=smoothstep(-.10,.18,lit);
vec3 daylight=base*(.19+.92*max(0.,lit));float emission=max(0.,max(night.r,night.g)-night.b*.65);
vec3 dark=base*.037+vec3(1.,.71,.37)*pow(emission,1.18)*1.1*flags.y;
float rim=pow(1.-z,3.)*flags.x;col=mix(dark,daylight,day)+vec3(.10,.39,.83)*rim*(.13+.85*day);
col=mix(col,vec3(.008,.012,.028),smoothstep(.985,1.,r)*.06);
}else{float side=clamp(dot(normalize(vec3(p,.04)),sun)*.5+.5,0.,1.);float halo=exp(-max(0.,r-1.)*61.)*flags.x*(1.-smoothstep(1.09,1.16,r));col+=vec3(.10,.37,.93)*halo*(.13+.7*side);}
gl_FragColor=vec4(col,1.);
}`;
function state(){return [+$('longitude').value*rad,+$('latitude').value*rad,+$('sun').value*rad,+$('zoom').value/100]}
function load(url,local){return new Promise((resolve,reject)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>resolve(im);im.onerror=()=>{if(im.src!==url)im.src=url;else reject(Error('Satellite map unavailable'))};im.src=local})}
function texture(im,i){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);return t}
function init(){gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');function compile(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const key of ['res','view','flags','dayMap','nightMap'])loc[key]=gl.getUniformLocation(program,key);maps.forEach(texture);gl.uniform1i(loc.dayMap,0);gl.uniform1i(loc.nightMap,1)}
function initSoftware(){software=true;canvas.hidden=true;fallback.hidden=false;raw=maps.map(im=>{let c=document.createElement('canvas');c.width=1024;c.height=512;let ctx=c.getContext('2d');ctx.drawImage(im,0,0,1024,512);return ctx.getImageData(0,0,1024,512).data});$('renderer').textContent='Satellite textures · software renderer'}
function smooth(a,b,x){let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function drawSoftware(){const ctx=fallback.getContext('2d'),w=fallback.width,h=fallback.height,im=ctx.createImageData(w,h),[lon,lat,sun,zoom]=state(),mobile=w<h*.85,cx=w*(mobile?.50:.69),cy=h*(mobile?.22:.47),r=Math.min(w,h)*(mobile?.43:.37)*zoom,sx=Math.sin(sun-lon),sy=-Math.sin(lat)*Math.cos(sun-lon),sz=Math.cos(lat)*Math.cos(sun-lon);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=(x-cx)/r,b=(cy-y)/r,d=Math.hypot(a,b),k=(y*w+x)*4,rr=1,gg=2,bb=4;if(d<1){let z=Math.sqrt(1-d*d),yy=b*Math.cos(lat)+z*Math.sin(lat),zz=z*Math.cos(lat)-b*Math.sin(lat),u=((Math.atan2(a,zz)+lon)/(2*PI)+.5)%1;u=(u+1)%1;let v=.5-Math.asin(clamp(yy,-1,1))/PI,j=(Math.min(511,Math.floor(v*512))*1024+Math.floor(u*1024))*4,l=a*sx+b*sy+z*sz,t=smooth(-.1,.18,l),f=.19+.92*Math.max(0,l),e=Math.pow(Math.max(0,Math.max(raw[1][j],raw[1][j+1])-raw[1][j+2]*.65)/255,1.18)*280*(lights?1:0),rim=Math.pow(1-z,3)*(air?1:0)*(.13+.85*t);rr=raw[0][j]*(t*f+(1-t)*.037)+(1-t)*e+25*rim;gg=raw[0][j+1]*(t*f+(1-t)*.037)+(1-t)*e*.71+99*rim;bb=raw[0][j+2]*(t*f+(1-t)*.037)+(1-t)*e*.37+211*rim}else if(air&&d<1.16){let glow=Math.exp(-(d-1)*61)*(.13+.7*clamp((a*sx+b*sy)/d*.5+.5,0,1));rr+=25*glow;gg+=94*glow;bb+=237*glow}im.data[k]=rr;im.data[k+1]=gg;im.data[k+2]=bb;im.data[k+3]=255}ctx.putImageData(im,0,0)}
function draw(){if(!ready)return;if(software){drawSoftware();return}gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.uniform2f(loc.res,canvas.width,canvas.height);gl.uniform4fv(loc.view,state());gl.uniform2f(loc.flags,air?1:0,lights?1:0);gl.drawArrays(gl.TRIANGLES,0,3)}
function resize(){let w=canvas.parentElement.clientWidth,h=canvas.parentElement.clientHeight;if(software){let scale=Math.min(1,420/Math.max(w,h));fallback.width=Math.round(w*scale);fallback.height=Math.round(h*scale)}else{let scale=Math.min(devicePixelRatio||1,1.5,1400/w,1000/h);canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)}draw()}
function labels(){for(const id of ['longitude','latitude','sun']){let x=+$(id).value,dir=id==='latitude'?(x<0?'S':'N'):(x<0?'W':'E');$(id+'Value').textContent=Math.abs(x)+'°'+(x?' '+dir:'')} $('zoomValue').textContent=$('zoom').value+'%'}
function update(){labels();draw()}
function stop(){spin=false;cancelAnimationFrame(raf);raf=0;$('spin').textContent='Rotate Earth';$('spin').setAttribute('aria-pressed','false')}
function frame(t){raf=0;if(!spin||document.hidden)return;let dt=t-last;if(dt>70){$('longitude').value=String((+$('longitude').value+181)%360-180);last=t;update()}raf=requestAnimationFrame(frame)}
$('spin').onclick=()=>{if(!ready)return;if(spin){stop();return}if(reduce.matches){$('longitude').value=String((+$('longitude').value+190)%360-180);update();return}spin=true;last=performance.now();$('spin').textContent='Pause rotation';$('spin').setAttribute('aria-pressed','true');raf=requestAnimationFrame(frame)};
for(const id of ['longitude','latitude','sun','zoom'])$(id).oninput=()=>{stop();update()};
$('air').onclick=()=>{air=!air;$('air').textContent='Atmosphere '+(air?'on':'off');$('air').setAttribute('aria-pressed',String(air));draw()};$('night').onclick=()=>{lights=!lights;$('night').textContent='Night lights '+(lights?'on':'off');$('night').setAttribute('aria-pressed',String(lights));draw()};
$('reset').onclick=()=>{stop();for(const [id,val]of Object.entries({longitude:20,latitude:15,sun:-45,zoom:100}))$(id).value=val;air=lights=true;for(const [id,label]of [['air','Atmosphere on'],['night','Night lights on']]){$(id).textContent=label;$(id).setAttribute('aria-pressed','true')}update()};
for(const c of [canvas,fallback]){c.addEventListener('pointerdown',e=>{stop();drag={x:e.clientX,y:e.clientY,lon:+$('longitude').value,lat:+$('latitude').value};c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',e=>{if(!drag)return;$('longitude').value=Math.round(((drag.lon+(e.clientX-drag.x)*.3+180)%360+360)%360-180);$('latitude').value=Math.round(clamp(drag.lat+(e.clientY-drag.y)*.25,-85,85));update()});for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,()=>drag=null)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});window.addEventListener('resize',resize);reduce.addEventListener?.('change',stop);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();if(ready){initSoftware();resize()}});
Promise.all([load(dayURL,'day.webp'),load(nightURL,'night.webp')]).then(v=>{maps=v;try{init();$('renderer').textContent='NASA satellite textures · WebGL renderer'}catch(e){initSoftware()}ready=true;resize();update()}).catch(()=>{$('renderer').textContent='Satellite maps unavailable. Reopen this view with an internet connection.';document.querySelectorAll('#instrument button,#instrument input').forEach(e=>e.disabled=true)});
})();
