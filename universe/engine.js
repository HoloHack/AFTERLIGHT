import * as THREE from '../vendor/three.module.js';

const AU_KM=149597870.7,AU_PER_LY=63241.077;
const BODY=window.Astronomy.Body;
const loader=new THREE.TextureLoader();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rad=Math.PI/180;

function positionFromRaDec(ra,dec,distanceLy){
  const a=ra*rad,d=dec*rad;
  const v=new THREE.Vector3(Math.cos(d)*Math.cos(a),Math.sin(d),-Math.cos(d)*Math.sin(a));
  return v.multiplyScalar(18*Math.log1p(distanceLy*AU_PER_LY));
}
function vectorToScene(v){
  const q=new THREE.Vector3(v.x,v.z,-v.y),d=q.length();
  return d?q.normalize().multiplyScalar(18*Math.log1p(d)):q;
}
function makeGlowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(230,207,170,.75)');
  g.addColorStop(.36,'rgba(156,194,230,.18)');g.addColorStop(1,'rgba(80,130,190,0)');
  x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
const glowTexture=makeGlowTexture();
function glow(color,opacity,scale){
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));
  s.scale.set(scale,scale,1);return s;
}
function labelSprite(text,scale=1){
  const c=document.createElement('canvas');c.width=768;c.height=170;const x=c.getContext('2d');
  x.font='500 34px Arial';x.textAlign='center';x.fillStyle='#d9e6f4';x.fillText(text,384,78);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));
  s.scale.set(10*scale,2.2*scale,1);return s;
}
function canvasTexture(draw,w=1024,h=512){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function planetTexture(name,colors,seed){
  return canvasTexture((x,w,h)=>{
    let state=seed>>>0;const rand=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,colors[0]);g.addColorStop(.5,colors[1]);g.addColorStop(1,colors[2]);x.fillStyle=g;x.fillRect(0,0,w,h);
    const gas=['Jupiter','Saturn','Uranus','Neptune'].includes(name);
    if(gas){
      const bands=name==='Jupiter'?48:30;
      for(let i=0;i<bands;i++){const y=i*h/bands,phase=rand()*6.28,amp=3+rand()*9;x.beginPath();x.moveTo(0,y);for(let xx=0;xx<=w;xx+=16)x.lineTo(xx,y+Math.sin(xx*.018+phase)*amp+Math.sin(xx*.043+phase*2)*3);x.strokeStyle=i%3===0?'rgba(255,239,212,.23)':'rgba(25,34,47,.18)';x.lineWidth=3+rand()*8;x.stroke();}
      if(name==='Jupiter'){x.save();x.translate(w*.72,h*.62);x.scale(1.8,1);const r=x.createRadialGradient(0,0,2,0,0,38);r.addColorStop(0,'rgba(178,82,54,.92)');r.addColorStop(.75,'rgba(190,112,78,.65)');r.addColorStop(1,'rgba(190,112,78,0)');x.fillStyle=r;x.beginPath();x.ellipse(0,0,48,25,0,0,Math.PI*2);x.fill();x.restore();}
    }else{
      for(let i=0;i<420;i++){const px=rand()*w,py=rand()*h,r=2+rand()*23;const rg=x.createRadialGradient(px,py,0,px,py,r);rg.addColorStop(0,'rgba(245,220,185,'+(rand()*.13)+')');rg.addColorStop(1,'rgba(10,15,25,0)');x.fillStyle=rg;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
      if(['Mars','Mercury','Moon'].includes(name))for(let i=0;i<110;i++){const px=rand()*w,py=rand()*h,r=2+rand()*15;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fillStyle='rgba(10,12,18,.12)';x.fill();x.beginPath();x.arc(px-r*.15,py-r*.15,r*.72,0,Math.PI*2);x.strokeStyle='rgba(255,238,212,.13)';x.stroke();}
    }
    const shade=x.createLinearGradient(0,0,0,h);shade.addColorStop(0,'rgba(0,0,0,.22)');shade.addColorStop(.5,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.24)');x.fillStyle=shade;x.fillRect(0,0,w,h);
  });
}

function cloudTexture(){
  return canvasTexture((x,w,h)=>{
    let seed=411;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    x.clearRect(0,0,w,h);x.globalCompositeOperation='screen';
    for(let i=0;i<1500;i++){
      const px=rand()*w,py=rand()*h,rx=8+rand()*34,ry=3+rand()*12;
      const g=x.createRadialGradient(px,py,0,px,py,Math.max(rx,ry));
      g.addColorStop(0,'rgba(235,243,249,'+(.035+rand()*.1)+')');
      g.addColorStop(.65,'rgba(205,223,238,.025)');g.addColorStop(1,'rgba(180,205,230,0)');
      x.fillStyle=g;x.beginPath();x.ellipse(px,py,rx,ry,rand()*Math.PI,0,Math.PI*2);x.fill();
    }
    x.globalCompositeOperation='source-over';
  },1024,512);
}

function ringTexture(){
  return canvasTexture((x,w,h)=>{
    let seed=77;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    x.clearRect(0,0,w,h);
    for(let i=0;i<100;i++){const y=i*h/100;x.fillStyle='rgba(218,203,171,'+(.08+rand()*.4)+')';x.fillRect(0,y,w,1+rand()*2);}
    const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.2,'rgba(255,238,204,.24)');g.addColorStop(.55,'rgba(175,160,135,.08)');g.addColorStop(.8,'rgba(245,222,187,.22)');g.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=g;x.fillRect(0,0,w,h);
  },1024,256);
}
function nebulaMaterial(seed,colors){
  const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
  const fragment=[
    'precision highp float;varying vec2 vUv;uniform float uTime;uniform float uSeed;uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSeed)*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.52;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}',
    'void main(){vec2 p=vUv*2.0-1.0;p.x*=1.32;float n=fbm(p*3.2+vec2(uTime*.012,-uTime*.006));float w=fbm(p*6.4+vec2(n*2.1,-n*1.4));float f=fbm(p*11.0+vec2(w*1.5,n*2.));float edge=1.0-smoothstep(.18,1.08,length(p*vec2(.78,1.0)));float cloud=smoothstep(.30,.84,n*.50+w*.35+f*.15);float a=edge*cloud*.55;vec3 col=mix(uA,uB,smoothstep(.25,.78,n));col=mix(col,uC,smoothstep(.45,.85,w)*.6);col*=.75+f*.8;gl_FragColor=vec4(col,a);}'
  ].join('\n');
  return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    uniforms:{uTime:{value:0},uSeed:{value:seed},uA:{value:new THREE.Color(colors[0])},uB:{value:new THREE.Color(colors[1])},uC:{value:new THREE.Color(colors[2])}},
    vertexShader:vertex,fragmentShader:fragment});
}
function createNebula(position,seed,colors,size,materials,planes){
  const group=new THREE.Group();group.position.copy(position);
  for(let i=0;i<3;i++){const mat=nebulaMaterial(seed+i*.7,colors),plane=new THREE.Mesh(new THREE.PlaneGeometry(size*(1+i*.16),size*.58*(1+i*.12)),mat);plane.rotation.z=(i-1)*.32;plane.position.z=(i-1)*-1.5;group.add(plane);materials.push(mat);planes.push(plane);}
  const halo=glow(new THREE.Color(colors[1]),.22,size*.8);group.add(halo);return group;
}
function createGalaxy(position,seed=1,arms=2,size=38){
  let state=seed>>>0;const rand=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
  const count=size<8?900:42000,pos=new Float32Array(count*3),col=new Float32Array(count*3),inner=new THREE.Color('#f2c998'),outer=new THREE.Color('#729bd1'),pink=new THREE.Color('#d28682');
  const gaussian=()=>Math.sqrt(-2*Math.log(Math.max(.00001,rand())))*Math.cos(rand()*6.28318);
  for(let i=0;i<count;i++){
    const core=rand()<.23, diffuse=rand()<.32;
    const r=core?Math.pow(rand(),2.1)*size*.32:Math.sqrt(rand())*size;
    const arm=Math.floor(rand()*arms),angle=diffuse?rand()*6.28318:arm*6.28318/arms+2.9*Math.log1p(r/4)+gaussian()*(.13+.008*r);
    const spread=core?1.7:.36+r*.034;
    pos[i*3]=Math.cos(angle)*r+gaussian()*spread;
    pos[i*3+1]=gaussian()*(core?1.6:.22+r*.018);
    pos[i*3+2]=Math.sin(angle)*r+gaussian()*spread;
    const c=inner.clone().lerp(outer,Math.min(1,r/size)).lerp(pink,rand()<.12?.6:0);
    c.multiplyScalar((core?1.3:.60)+rand()*.85);
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const group=new THREE.Group();group.position.copy(position);
  group.add(new THREE.Points(geo,new THREE.PointsMaterial({map:glowTexture,size:.82,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true})));
  group.add(glow(0xf0c99a,.42,size*.38));group.add(glow(0x83a9d4,.17,size*1.75));
  group.rotation.x=.78;return group;
}
function createBlackHole(position){
  const group=new THREE.Group();group.position.copy(position);
  group.add(new THREE.Mesh(new THREE.SphereGeometry(3.4,64,48),new THREE.MeshBasicMaterial({color:0x010206})));
  const ring=new THREE.Mesh(new THREE.RingGeometry(3.8,10.5,160),new THREE.MeshBasicMaterial({map:ringTexture(),transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.95}));ring.rotation.x=1.17;group.add(ring);
  const inner=new THREE.Mesh(new THREE.RingGeometry(3.7,4.8,160),new THREE.MeshBasicMaterial({color:0xf4c38c,transparent:true,opacity:.72,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));inner.rotation.x=1.17;group.add(inner);
  group.add(glow(0xd58e62,.36,42));return group;
}
function createSun(){
  const group=new THREE.Group();
  const vertex='varying vec2 vUv;varying vec3 vNormal;void main(){vUv=uv;vNormal=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
  const fragment=[
    'precision highp float;varying vec2 vUv;varying vec3 vNormal;uniform float uTime;',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'void main(){float n=noise(vUv*42.+uTime*.035);float n2=noise(vUv*90.-uTime*.02);float bands=sin(vUv.y*72.+n*8.)*.5+.5;vec3 c=mix(vec3(.55,.13,.035),vec3(1.,.77,.38),smoothstep(.18,.78,n*.55+n2*.28+bands*.28));float limb=pow(max(dot(normalize(vNormal),vec3(0.,0.,1.)),0.),.35);gl_FragColor=vec4(c*(.72+.55*limb),1.);}'
  ].join('\n');
  const mat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},vertexShader:vertex,fragmentShader:fragment});
  group.add(new THREE.Mesh(new THREE.SphereGeometry(4.4,64,64),mat));group.add(glow(0xffc37b,.55,34));group.add(glow(0xf3a25e,.24,54));
  return {group,material:mat};
}
function atmosphere(radius,color){
  const vertex='varying vec3 vNormal;varying vec3 vWorld;void main(){vNormal=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.);vWorld=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}';
  const fragment='varying vec3 vNormal;varying vec3 vWorld;uniform vec3 uColor;void main(){vec3 viewDir=normalize(cameraPosition-vWorld);float f=pow(1.-max(dot(normalize(vNormal),viewDir),0.),2.1);gl_FragColor=vec4(uColor,f*.27);}';
  return new THREE.Mesh(new THREE.SphereGeometry(radius,48,36),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms:{uColor:{value:new THREE.Color(color)}},vertexShader:vertex,fragmentShader:fragment}));
}
function createPlanet(p,renderer,selectable,labels){
  const group=new THREE.Group();group.userData={id:p.name.toLowerCase(),kind:'planet',data:p};
  const radius=({Sun:4.4,Mercury:.34,Venus:.68,Earth:1.5,Moon:.42,Mars:.55,Jupiter:2.1,Saturn:1.9,Uranus:1.05,Neptune:1.05})[p.name]||.8;
  let material;
  if(p.name==='Earth'){
    const day=loader.load('../earth/day.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;});
    const night=loader.load('../earth/night.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;});
    const vertex='varying vec2 vUv;varying vec3 vWorldNormal;void main(){vUv=uv;vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
    const fragment=[
      'precision highp float;varying vec2 vUv;varying vec3 vWorldNormal;uniform sampler2D uDay;uniform sampler2D uNight;uniform vec3 uSunDirection;',
      'void main(){float light=dot(normalize(vWorldNormal),normalize(uSunDirection));float day=smoothstep(-.16,.22,light);float twilight=smoothstep(-.48,-.06,light);vec3 d=texture2D(uDay,vUv).rgb;vec3 n=texture2D(uNight,vUv).rgb;vec3 col=mix(n*1.55,d,day);col=mix(col,d,twilight*.12);gl_FragColor=vec4(col,1.0);',
      '#include <colorspace_fragment>', '}'
    ].join('\n');
    material=new THREE.ShaderMaterial({uniforms:{uDay:{value:day},uNight:{value:night},uSunDirection:{value:new THREE.Vector3(-1,0,0)}},vertexShader:vertex,fragmentShader:fragment});
    group.userData.earthShader=material;
  }else{
    material=new THREE.MeshStandardMaterial({map:planetTexture(p.name,p.c||['#8a8f9b','#c4c7c9','#4d5660'],p.name.length*127),roughness:.92,metalness:0});
  }
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(radius,64,48),material);group.add(sphere);
  if(p.name==='Earth'){
    group.add(atmosphere(radius*1.022,0x70b9e8));
    const clouds=new THREE.Mesh(new THREE.SphereGeometry(radius*1.012,48,36),new THREE.MeshBasicMaterial({map:cloudTexture(),transparent:true,opacity:.28,depthWrite:false,side:THREE.FrontSide}));
    group.add(clouds);group.userData.cloudLayer=clouds;
  }
  if(p.name==='Jupiter')group.add(atmosphere(radius*1.025,0xd3a77b));
  if(p.name==='Saturn'){const ring=new THREE.Mesh(new THREE.RingGeometry(radius*1.2,radius*2.25,128),new THREE.MeshBasicMaterial({map:ringTexture(),transparent:true,side:THREE.DoubleSide,opacity:.82,depthWrite:false}));ring.rotation.x=-Math.PI/2.4;group.add(ring);}
  const halo=glow(p.name==='Sun'?0xffbd76:0x9dbfe2,p.name==='Sun'?.28:.12,radius*5);group.add(halo);
  const label=labelSprite(p.name,p.name==='Sun'?.9:.65);label.position.y=-radius-0.6;group.add(label);labels.push(label);
  const hit=new THREE.Mesh(new THREE.SphereGeometry(radius*1.35,12,10),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.userData=group.userData;group.add(hit);selectable.push(hit);
  return group;
}
function createImageCard(image,position,credit,selectable,id,data){
  const group=new THREE.Group();group.position.copy(position);group.userData={id:id,kind:'landmark',data:data};
  const tex=loader.load(image,t=>{t.colorSpace=THREE.SRGBColorSpace;});
  const w=22,h=w/1.72;
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  plane.userData=group.userData;group.add(plane);
  const frame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w+.7,h+.7)),new THREE.LineBasicMaterial({color:0xc7d8eb,transparent:true,opacity:.28}));group.add(frame);
  const tag=labelSprite('TELESCOPE OBSERVATION',.7);tag.position.y=-h*.58;group.add(tag);
  selectable.push(plane);return group;
}
function addStars(stars,scene,selectable){
  const objects=[];
  stars.forEach(star=>{
    const pos=positionFromRaDec(star[1],star[2],star[4]),bv=star[7]??.65;
    const color=bv<.1?0xbfd8ff:bv<.55?0xf0f4ff:bv<1?0xffe8b5:0xffbd8c;
    const size=clamp(2.2-star[3]*.38,.45,2.5);
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,opacity:clamp(1.1-star[3]*.19,.2,1),blending:THREE.AdditiveBlending,depthWrite:false}));
    sprite.position.copy(pos);sprite.scale.set(size*1.5,size*1.5,1);sprite.userData={id:'star:'+star[0],kind:'star',data:star};scene.add(sprite);objects.push(sprite);
    const hit=new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.1,size*.75),8,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
    hit.position.copy(pos);hit.userData=sprite.userData;scene.add(hit);selectable.push(hit);
  });
  const names=stars.map(s=>s[0]),byName=new Map(stars.map(s=>[s[0],s]));
  const patterns=[['Orion',['Betelgeuse','Bellatrix','Mintaka','Alnilam','Alnitak','Saiph','Rigel']],['Summer Triangle',['Vega','Deneb','Altair']],['Southern Cross',['Gacrux','Acrux','Mimosa']],['Big Dipper',['Dubhe','Merak','Phecda','Megrez','Alioth','Mizar','Alkaid']]];
  patterns.forEach(([name,chain])=>{const pts=chain.map(n=>byName.get(n)).filter(Boolean).map(s=>positionFromRaDec(s[1],s[2],s[4]));if(pts.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x93b8d9,transparent:true,opacity:.3}));line.userData.constellation=name;scene.add(line);}});
  return objects;
}
function addBackground(scene,isTouch){
  const count=isTouch?8500:20000,pos=new Float32Array(count*3),col=new Float32Array(count*3);
  let seed=20261206;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const blue=new THREE.Color('#a9c8f0'),white=new THREE.Color('#e5ebf4'),gold=new THREE.Color('#e6bf8e');
  for(let i=0;i<count;i++){const z=rand()*2-1,a=rand()*Math.PI*2,r=Math.sqrt(1-z*z),radius=850+rand()*800;pos[i*3]=Math.cos(a)*r*radius;pos[i*3+1]=z*radius;pos[i*3+2]=Math.sin(a)*r*radius;const c=rand()<.7?white.clone().lerp(blue,rand()*.45):white.clone().lerp(gold,rand()*.35);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const stars=new THREE.Points(geo,new THREE.PointsMaterial({map:glowTexture,alphaTest:.015,size:isTouch?1.05:1.2,vertexColors:true,transparent:true,opacity:.85,sizeAttenuation:false,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(stars);
  const n=12000,p=new Float32Array(n*3),c=new Float32Array(n*3);let s=944;const r=()=>((s=(1664525*s+1013904223)>>>0)/4294967296),c1=new THREE.Color('#b5c8e1'),c2=new THREE.Color('#d9a982');
  for(let i=0;i<n;i++){const d=Math.pow(r(),.58)*320,arm=Math.floor(r()*4),a=arm*Math.PI*.5+d*.012+(r()-.5)*.65;p[i*3]=Math.cos(a)*d;p[i*3+1]=(r()-.5)*(4+d*.055);p[i*3+2]=Math.sin(a)*d;const cc=c1.clone().lerp(c2,r()*.55);c[i*3]=cc.r;c[i*3+1]=cc.g;c[i*3+2]=cc.b;}
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(p,3));mg.setAttribute('color',new THREE.BufferAttribute(c,3));
  const milky=new THREE.Points(mg,new THREE.PointsMaterial({map:glowTexture,alphaTest:.01,size:.9,vertexColors:true,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));milky.rotation.z=.28;scene.add(milky);
  return stars;
}
function makeOrbit(body,period,earth,date,color){
  const pts=[],count=72;
  for(let i=0;i<=count;i++){const d=new Date(date.getTime()+period*86400000*i/count),v=window.Astronomy.HelioVector(body,d),q=vectorToScene({x:v.x-earth.x,y:v.y-earth.y,z:v.z-earth.z});pts.push(q);}
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color,transparent:true,opacity:.12}));
}
export async function createUniverseEngine(canvas,onProgress){
  const [planets,stars,landmarks]=await Promise.all([
    fetch('../data/planets.json').then(r=>r.json()),
    fetch('../data/stars.json').then(r=>r.json()),
    fetch('../data/landmarks.json').then(r=>r.json())
  ]);
  const isTouch=matchMedia('(pointer: coarse)').matches;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,alpha:false,powerPreference:'high-performance',stencil:false,depth:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isTouch?1.2:1.6));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x070b14);scene.fog=new THREE.FogExp2(0x070b14,.000075);
  const camera=new THREE.PerspectiveCamera(52,canvas.clientWidth/canvas.clientHeight,.1,5000);camera.position.set(0,2.3,8.8);camera.lookAt(0,0,0);camera.rotation.order='YXZ';
  scene.add(new THREE.AmbientLight(0x526783,.22));scene.add(new THREE.HemisphereLight(0x9bb7d5,0x090d17,.42));
  const selectable=[],labels=[],nebulaMaterials=[],nebulaPlanes=[],imageCards=[],planetObjects={},landmarkObjects={},orbitLines=[];
  const background=addBackground(scene,isTouch);
  const sunData=createSun(),sunGroup=sunData.group;scene.add(sunGroup);planetObjects.Sun=sunGroup;
  const sunLight=new THREE.DirectionalLight(0xffd9b0,2.4);scene.add(sunLight);scene.add(sunLight.target);
  const sunHit=new THREE.Mesh(new THREE.SphereGeometry(4.4,16,12),new THREE.MeshBasicMaterial({visible:false}));sunHit.userData={id:'sun',kind:'planet',data:planets.find(p=>p.name==='Sun')};sunGroup.add(sunHit);selectable.push(sunHit);const sunLabel=labelSprite('THE SUN',.85);sunLabel.position.y=7;sunGroup.add(sunLabel);labels.push(sunLabel);
  const radiusMap={Sun:4.4,Mercury:.34,Venus:.68,Earth:1.5,Moon:.42,Mars:.55,Jupiter:2.1,Saturn:1.9,Uranus:1.05,Neptune:1.05};
  for(const p of planets){if(p.name==='Sun')continue;const g=createPlanet(p,renderer,selectable,labels);scene.add(g);planetObjects[p.name]=g;}
  const dateForYear=y=>new Date(Date.UTC(Math.floor(y),0,1));
  function updateOrbits(earth,date){
    for(const l of orbitLines){scene.remove(l);l.geometry.dispose();l.material.dispose();}orbitLines.length=0;
    const colors={Mercury:0x8b91a0,Venus:0xd9b88b,Mars:0xc78365,Jupiter:0xd6c2a7,Saturn:0xd8c39d,Uranus:0x83b9d1,Neptune:0x739ad1};
    for(const p of planets){if(!p.period||['Sun','Earth','Moon'].includes(p.name))continue;const l=makeOrbit(BODY[p.name],p.period,earth,date,colors[p.name]||0x9fb8d4);l.visible=false;scene.add(l);orbitLines.push(l);}
  }
  function updateSolarSystem(year){
    const date=dateForYear(year),A=window.Astronomy,earth=A.HelioVector(BODY.Earth,date);
    for(const p of planets){const g=planetObjects[p.name];if(!g)continue;
      if(p.name==='Earth'){g.position.set(0,0,0);continue;}
      if(p.name==='Moon'){const m=A.GeoVector(BODY.Moon,date,false),q=new THREE.Vector3(m.x,m.z,-m.y).normalize().multiplyScalar(2.8);g.position.copy(q);continue;}
      if(p.name==='Sun'){const q=vectorToScene({x:-earth.x,y:-earth.y,z:-earth.z});g.position.copy(q);continue;}
      const v=A.HelioVector(BODY[p.name],date),q=vectorToScene({x:v.x-earth.x,y:v.y-earth.y,z:v.z-earth.z});g.position.copy(q);
    }
    updateOrbits(earth,date);
    sunLight.position.copy(planetObjects.Sun.position);sunLight.target.position.set(0,0,0);
    const earthShader=planetObjects.Earth.userData.earthShader;if(earthShader)earthShader.uniforms.uSunDirection.value.copy(planetObjects.Sun.position).normalize();
    return date;
  }
  let year=2026,solarDate=updateSolarSystem(year),blackHole=null;
  const positionFor=(data,type)=>{
    if(type==='planet')return planetObjects[data.name]?.position.clone()||new THREE.Vector3();
    if(type==='star')return positionFromRaDec(data[1],data[2],data[4]);
    return landmarkObjects[data.id]?.position.clone()||new THREE.Vector3();
  };
  for(const star of stars){const pos=positionFromRaDec(star[1],star[2],star[4]),bv=star[7]??.65,color=bv<.1?0xbfd8ff:bv<.55?0xf0f4ff:bv<1?0xffe8b5:0xffbd8c,size=clamp(2.2-star[3]*.38,.45,2.5);
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,opacity:clamp(1.1-star[3]*.19,.2,1),blending:THREE.AdditiveBlending,depthWrite:false}));s.position.copy(pos);s.scale.set(size*1.5,size*1.5,1);s.userData={id:'star:'+star[0],kind:'star',data:star};scene.add(s);
    const hit=new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.1,size*.75),8,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.position.copy(pos);hit.userData=s.userData;scene.add(hit);selectable.push(hit);
  }
  const byName=new Map(stars.map(s=>[s[0],s])),patterns=[['Orion',['Betelgeuse','Bellatrix','Mintaka','Alnilam','Alnitak','Saiph','Rigel']],['Summer Triangle',['Vega','Deneb','Altair']],['Southern Cross',['Gacrux','Acrux','Mimosa']],['Big Dipper',['Dubhe','Merak','Phecda','Megrez','Alioth','Mizar','Alkaid']]];
  patterns.forEach(([name,chain])=>{const pts=chain.map(n=>byName.get(n)).filter(Boolean).map(s=>positionFromRaDec(s[1],s[2],s[4]));if(pts.length>1){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x93b8d9,transparent:true,opacity:.3}));line.userData.constellation=name;scene.add(line);}});
  for(const l of landmarks){
    let group,pos;
    if(l.kind==='simulation'){pos=new THREE.Vector3(-145,54,270);group=createBlackHole(pos);blackHole=group;}
    else if(l.kind==='earth'){pos=new THREE.Vector3(0,0,0);group=new THREE.Group();group.position.copy(pos);}
    else{pos=positionFromRaDec(l.ra,l.dec,l.distanceLy||0);
      if(l.kind==='nebula')group=createNebula(pos,l.id==='carina'?23:51,l.id==='carina'?['#9a5b3f','#e0ae77','#6d91c4']:['#87548e','#df9a72','#75a6bf'],l.id==='carina'?135:150,nebulaMaterials,nebulaPlanes);
      else if(l.kind==='galaxy')group=createGalaxy(pos,l.id==='andromeda'?19:31,2,l.id==='andromeda'?38:27);
      else{group=new THREE.Group();group.position.copy(pos);for(let i=0;i<17;i++){const a=i*2.39996,r=4+Math.sqrt(i)*8;const g=createGalaxy(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,(i%5-2)*5),71+i,2,2.6+(i%4)*.7);g.scale.setScalar(.72);g.rotation.set(i*.42,i*.7,i*.25);group.add(g);}}
    }
    group.userData={id:l.id,kind:'landmark',data:l};scene.add(group);landmarkObjects[l.id]=group;
    const tag=labelSprite(l.name,1);tag.position.copy(pos);tag.position.y+=18;scene.add(tag);labels.push(tag);
    const hit=new THREE.Mesh(new THREE.SphereGeometry(l.kind==='simulation'?12:l.kind==='earth'?0.01:8,12,10),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.userData={id:l.id,kind:'landmark',data:l};hit.position.copy(pos);scene.add(hit);selectable.push(hit);
    
  }
  const saturn=landmarkObjects.saturn;
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.setViewOffset(w,h,w>650?-w*.20:0,w>650?0:h*.24,w,h);camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,isTouch?1.2:1.6));renderer.setSize(w,h,false);};
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const pick=(clientX,clientY)=>{const r=canvas.getBoundingClientRect();pointer.x=(clientX-r.left)/r.width*2-1;pointer.y=-((clientY-r.top)/r.height*2-1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(selectable,true);return hits[0]?.object.userData?.data?hits[0].object.userData:null;};
  const update=(dt,time)=>{
    sunData.material.uniforms.uTime.value=time;
    nebulaMaterials.forEach(m=>m.uniforms.uTime.value=time);
    nebulaPlanes.forEach(p=>p.lookAt(camera.position));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)background.rotation.y+=dt*.0008;
    if(planetObjects.Earth){planetObjects.Earth.rotation.y+=dt*.006;if(planetObjects.Earth.userData.cloudLayer)planetObjects.Earth.userData.cloudLayer.rotation.y+=dt*.0008;}
    if(planetObjects.Sun)planetObjects.Sun.rotation.y+=dt*.002;
    imageCards.forEach(c=>c.lookAt(camera.position));
    labels.forEach(l=>{const d=l.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position);l.material.opacity=d<12?0:clamp(1-d/400,0,.55);});
    renderer.render(scene,camera);
  };
  return {scene,camera,renderer,planets,stars,landmarks,planetObjects,landmarkObjects,selectable,positionFor,updateSolarSystem,update,resize,pick,get solarDate(){return solarDate;},setYear(y){year=y;solarDate=updateSolarSystem(y);return solarDate;},get blackHole(){return blackHole;}};
}
