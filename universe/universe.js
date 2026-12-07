import * as THREE from '../vendor/three.module.js';
import {createUniverseEngine} from './engine.js';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const isTouch=matchMedia('(pointer: coarse)').matches||innerWidth<=650;
const BODY=window.Astronomy.Body;
const AU_KM=149597870.7;
let engine=null,raf=0,lastFrame=0,solarYear=2026,solarPlaying=false;
let tourProgress=0,tourPlaying=false,currentStop=0,freeMode=false,introVisible=true;
let cameraTween=null,cameraStops=[],targetStops=[],cameraPath=null,targetPath=null;
let yaw=0,pitch=0,drag=null,keys=new Set(),mobileKeys=new Set();
let selectedObject=null,selectedType='planet',audio=null,audioGain=null;
const tmpForward=new THREE.Vector3(),tmpRight=new THREE.Vector3(),tmpMove=new THREE.Vector3();
let toastTimer=0,lastRender=0,lastRenderKey='';

function toast(message){
  $('toast').textContent=message;$('toast').classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2400);
}
function format(n,d=1){return Number(n).toLocaleString('en-US',{maximumFractionDigits:d});}
function formatAU(au){
  const km=au*AU_KM;
  if(km<1e6)return format(km,0)+' km';
  return format(au,2)+' AU';
}
function formatLight(seconds){
  if(seconds<1)return format(seconds,2)+' seconds';
  if(seconds<60)return format(seconds,1)+' seconds';
  if(seconds<3600)return format(seconds/60,1)+' minutes';
  if(seconds<86400)return format(seconds/3600,1)+' hours';
  return format(seconds/86400,1)+' days';
}
function formatLy(ly){
  if(ly>=1e9)return format(ly/1e9,2)+' billion light-years';
  if(ly>=1e6)return format(ly/1e6,2)+' million light-years';
  if(ly>=1e3)return format(ly/1e3,1)+' thousand light-years';
  return format(ly,1)+' light-years';
}
function resolveObject(id){
  const p=engine.planets.find(x=>x.name.toLowerCase()===id);
  if(p)return{data:p,type:'planet'};
  const l=engine.landmarks.find(x=>x.id===id);
  if(l)return{data:l,type:'landmark'};
  const s=engine.stars.find(x=>x[0].toLowerCase()===id);
  if(s)return{data:s,type:'star'};
  return null;
}
function objectPosition(data,type){
  return engine.positionFor(data,type);
}
function updateObjectPanel(data,type){
  selectedObject=data;selectedType=type;$('objectIndex').textContent='CATALOGUE';
  $('objectPanel').hidden=false;
  const name=type==='star'?data[0]:data.name;
  const category=type==='planet'?'SOLAR SYSTEM / CALCULATED EPHEMERIS':type==='star'?'HYG STAR CATALOGUE / J2000':('DEEP SPACE / ILLUSTRATIVE MODEL');
  $('objectCategory').textContent=category;
  $('objectTitle').textContent=name;$('coordinateReadout').textContent=name.toUpperCase()+' · '+(type==='planet'?'SOLAR SYSTEM':type==='star'?'STELLAR ATLAS':'DEEP SPACE');
  $('objectSubtitle').textContent=type==='star'?((data[5]||'')+' · '+(data[6]||'')):data.subtitle||data.type||'Celestial object';
  $('objectDescription').textContent=data.description||data.desc||'A named object in the AFTERLIGHT spatial atlas.';
  let distance='—',light='—',credit=data.credit||'',source=data.source||'';
  $('distanceLabel').textContent=data.id==='deepfield'?'Lookback time':'Distance from Earth';
  if(type==='planet'){
    if(name==='Earth'){distance='Our home';light='Here';}
    else{
      const v=window.Astronomy.GeoVector(BODY[name],engine.solarDate,false);
      const au=Math.hypot(v.x,v.y,v.z);distance=formatAU(au);light=formatLight(au*499.0047838);
    }
    credit='Orbital positions: Astronomy Engine 2.1.19. '+(name==='Earth'?('NASA Blue Marble / Black Marble; '+(engine.maps.Clouds?'cloud map: Solar System Scope, CC BY 4.0.':'procedural cloud fallback.')):engine.maps[name]?(name==='Moon'?'Surface: NASA SVS / LRO, CGI Moon Kit.':'Map: Solar System Scope, CC BY 4.0; colour-adjusted with some reconstructed terrain.'):'Surface: procedural fallback.');
    source='https://science.nasa.gov/solar-system/';
  }else if(type==='star'){
    distance=formatLy(data[4]);light=format(data[4],1)+' years';
    credit='HYG v4.0 · David Nash / Astronexus · CC BY-SA 4.0 · J2000';
    source='https://github.com/astronexus/HYG-Database';
  }else if(data.kind==='earth'){
    distance='Our home';light='Here';
  }else if(Number.isFinite(data.distanceLy)){
    distance=data.id==='deepfield'?'4.6 billion years':formatLy(data.distanceLy);light=formatLy(data.distanceLy).replace('light-years','years')+' (approx.)';
  }else if(data.kind==='simulation'){
    distance='Illustrative model';light='Not applicable';
  }else if(data.kind==='earth'){
    distance='Our home';light='Here';
  }
  $('objectDistance').textContent=distance;
  $('objectLightTime').textContent=light;
  $('objectCredit').textContent=(data.label?data.label+' · ':'')+credit;
  const sourceLink=$('objectSource');sourceLink.href=source||'https://science.nasa.gov/';sourceLink.hidden=!source;
  const instrument=$('objectInstrument');
  let instrumentUrl='../laboratory/index.html';
  if(type==='planet')instrumentUrl+='#solar';
  else if(type==='star')instrumentUrl+='#sky';
  else if(data.kind==='simulation')instrumentUrl+='#horizon';
  else if(data.kind==='earth')instrumentUrl='../earth/';
  else if(data.id==='carina'||data.id==='tarantula')instrumentUrl+='#lightmuseum';
  else instrumentUrl+='#deepfield';
  instrument.href=instrumentUrl;instrument.hidden=false;
  const filmSlug=type==='planet'&&name==='Earth'?'earth':type==='landmark'?new Map([['carina','carina'],['tarantula','tarantula'],['m74','phantom'],['deepfield','deep-field']]).get(data.id):undefined;
  const filmLink=$('objectFilm');filmLink.hidden=!filmSlug;filmLink.href=filmSlug?'../film/?chapter='+filmSlug:'../film/';
  $('objectStudy').hidden=!(type==='landmark'&&data.id==='m74');
  const image=$('objectImage'),media=$('objectMedia'),mediaLabel=$('objectMediaLabel');
  let imagePath='',label='OBSERVATION IMAGE';
  if(type==='landmark'&&data.image){imagePath='../assets/'+data.image;label=data.observation||data.label||'TELESCOPE OBSERVATION';}
  else if(type==='planet'&&name==='Saturn'){imagePath='../assets/saturn1.jpg';label='JWST / SATURN OBSERVATION';}
  else if(type==='planet'&&name==='Earth'){imagePath='../assets/apollo17.webp';label='NASA / APOLLO 17';}
  if(imagePath){image.src=imagePath;image.alt=name+' observation';mediaLabel.textContent=label;media.hidden=false;}
  else{image.alt='';media.hidden=true;}
  $('liveAnnouncement').textContent=name+' selected. '+distance+'. '+light+'.';
}
function hideIntro(){if(introVisible){introVisible=false;$('introPanel').classList.add('is-hidden');$('introPanel').inert=true;}}
function showObject(data,type){hideIntro();updateObjectPanel(data,type);$('worldStatus').textContent=type==='planet'?'SOLAR SYSTEM / SELECTED DATE':type==='star'?'STELLAR ATLAS / J2000 CATALOGUE':'DEEP SPACE / '+(data.kind||'OBSERVATION').toUpperCase();}
function closePanels(){
  const focus=document.activeElement;if($('mapPanel').contains(focus))$('mapToggle').focus();else if($('helpPanel').contains(focus))$('helpToggle').focus();
  $('mapPanel').hidden=true;$('helpPanel').hidden=true;
  $('mapToggle').setAttribute('aria-expanded','false');$('helpToggle').setAttribute('aria-expanded','false');
}
function buildCameraStops(){
  const configs=[
    {id:'earth',offset:new THREE.Vector3(0,1.3,5.6)},
    {id:'moon',offset:new THREE.Vector3(0,.28,1.9)},
    {id:'saturn',offset:new THREE.Vector3(0,3.3,12.7)},
    {id:'carina',offset:new THREE.Vector3(0,18,90)},
    {id:'tarantula',offset:new THREE.Vector3(0,20,98)},
    {id:'andromeda',offset:new THREE.Vector3(0,25,78)},
    {id:'m74',offset:new THREE.Vector3(0,24,65)},
    {id:'deepfield',offset:new THREE.Vector3(0,30,82)},
    {id:'gravity',offset:new THREE.Vector3(0,6,26)},
    {id:'earth',offset:new THREE.Vector3(0,1.3,5.6)}
  ];
  cameraStops=[];targetStops=[];
  configs.forEach(c=>{
    const resolved=resolveObject(c.id),target=resolved?objectPosition(resolved.data,resolved.type):new THREE.Vector3();
    targetStops.push(target.clone());cameraStops.push(target.clone().add(c.offset));
  });
  cameraPath=new THREE.CatmullRomCurve3(cameraStops,false,'centripetal',.5);
  targetPath=new THREE.CatmullRomCurve3(targetStops,false,'centripetal',.5);
}
const tourStops=[
  {id:'earth',caption:'From the only home we know.'},
  {id:'moon',caption:'Our nearest world.'},
  {id:'saturn',caption:'A system of small worlds.'},
  {id:'carina',caption:'Where stars are born.'},
  {id:'tarantula',caption:'A stellar nursery beyond the Milky Way.'},
  {id:'andromeda',caption:'An island of stars.'},
  {id:'m74',caption:'Dust tracing a spiral.'},
  {id:'deepfield',caption:'Across cosmic time.'},
  {id:'gravity',caption:'An illustration of the edge of light.'},
  {id:'earth',caption:'Everything returns here.'}
];
const LAST_STOP=tourStops.length-1;
function updateStopUI(index,details=true){
  $('tourCount').innerHTML=String(index+1).padStart(2,'0')+' <i>/</i> '+String(tourStops.length).padStart(2,'0');
  [...$('routeList').children].forEach((b,i)=>b.classList.toggle('active',i===index));
  $('routeList').children[index]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:reduceMotion.matches?'auto':'smooth'});
  $('tourName').textContent=tourStops[index].caption;
  if(details){const r=resolveObject(tourStops[index].id);if(r){showObject(r.data,r.type);$('objectIndex').textContent=String(index+1).padStart(2,'0')+' / '+String(tourStops.length).padStart(2,'0');if(index===LAST_STOP&&!$('objectFilm').hidden)$('objectFilm').href='../film/?chapter=return';}}
}
function setStop(index,animate=true){
  freeMode=false;tourPlaying=false;cameraTween=null;$('mobileFlight').hidden=true;$('tourPlay').textContent='Play tour';
  currentStop=clamp(index,0,LAST_STOP);tourProgress=currentStop/LAST_STOP;
  $('tourRange').value=Math.round(tourProgress*1000);
  updateStopUI(currentStop,true);
  if(animate){
    tourPlaying=false;cameraTween=null;
    const target=cameraStops[currentStop],look=targetStops[currentStop];
    if(reduceMotion.matches){engine.camera.position.copy(target);engine.camera.lookAt(look)}else cameraTween={from:engine.camera.position.clone(),to:target.clone(),target:look.clone(),started:performance.now(),duration:2.5};
  }else{
    engine.camera.position.copy(cameraStops[currentStop]);engine.camera.lookAt(targetStops[currentStop]);
  }
}
function setTourProgress(progress){
  tourProgress=clamp(progress,0,1);
  const scaled=tourProgress*LAST_STOP,idx=Math.min(LAST_STOP-1,Math.floor(scaled)),u=scaled-idx,e=u*u*(3-2*u);const pos=cameraStops[idx].clone().lerp(cameraStops[idx+1],e),target=targetStops[idx].clone().lerp(targetStops[idx+1],e);
  engine.camera.position.copy(pos);engine.camera.lookAt(target);
  const stopIndex=Math.min(LAST_STOP,Math.floor(tourProgress*LAST_STOP+.00001));
  if(stopIndex!==currentStop){currentStop=stopIndex;updateStopUI(stopIndex,true);}
  $('tourRange').value=Math.round(tourProgress*1000);
}
function startGuided(){
  hideIntro();freeMode=false;if(tourProgress>=1){tourProgress=0;setStop(0,false)}tourPlaying=!reduceMotion.matches;if(reduceMotion.matches){setStop(currentStop,false);toast('Choose the next destination when ready.');}cameraTween=null;
  $('worldStatus').textContent='GUIDED FLIGHT / THE GRAND TOUR';
  $('tourPlay').textContent=tourPlaying?'Pause tour':'Play tour';
  $('objectPanel').hidden=false;$('mobileFlight').hidden=true;
}
function startFree(){
  hideIntro();freeMode=true;tourPlaying=false;cameraTween=null;yaw=engine.camera.rotation.y;pitch=engine.camera.rotation.x;
  $('worldStatus').textContent='FREE FLIGHT / SPATIAL EXPLORATION';
  $('tourPlay').innerHTML='Resume tour <span>▶</span>';
  $('objectPanel').hidden=true;
  $('mobileFlight').hidden=!isTouch;
  toast('Free flight enabled. Drag to look, WASD to move.');
}
function flyTo(data,type,duration=2.4){
  const target=objectPosition(data,type);
  let offset=new THREE.Vector3(0,4,12);
  if(type==='planet'){
    const radius=({Sun:4.4,Earth:1.5,Moon:.42,Jupiter:2.1,Saturn:1.9})[data.name]||.8;
    offset.set(0,radius*.9,Math.max(1.8,radius*4.2));
  }else if(type==='landmark')offset.set(0,data.kind==='simulation'?6:data.kind==='galaxy'?26:20,data.kind==='simulation'?26:data.kind==='nebula'?95:data.kind==='galaxy'?70:58);
  const from=engine.camera.position.clone(),to=target.clone().add(offset);
  if(reduceMotion.matches){engine.camera.position.copy(to);engine.camera.lookAt(target);cameraTween=null}else cameraTween={from,to,target:target.clone(),started:performance.now(),duration};
  tourPlaying=false;freeMode=false;$('mobileFlight').hidden=true;
  showObject(data,type);
}
function updateCameraTween(now){
  if(!cameraTween)return;
  const p=clamp((now-cameraTween.started)/(cameraTween.duration*1000),0,1),e=p*p*(3-2*p);
  engine.camera.position.lerpVectors(cameraTween.from,cameraTween.to,e);
  engine.camera.lookAt(cameraTween.target);
  if(p>=1){cameraTween=null;yaw=engine.camera.rotation.y;pitch=engine.camera.rotation.x;}
}
function updateTour(dt){
  if(!tourPlaying)return;
  tourProgress+=dt/90;
  if(tourProgress>=1){tourProgress=1;tourPlaying=false;$('tourPlay').innerHTML='Replay tour <span>↻</span>';}
  setTourProgress(tourProgress);
}
function updateFreeFlight(dt){
  if(!freeMode)return;
  const active=new Set([...keys,...mobileKeys]),speed=(active.has('ShiftLeft')||active.has('ShiftRight')?42:13)*dt;
  engine.camera.getWorldDirection(tmpForward);tmpRight.crossVectors(tmpForward,engine.camera.up).normalize();tmpMove.set(0,0,0);
  if(active.has('KeyW'))tmpMove.add(tmpForward);if(active.has('KeyS'))tmpMove.sub(tmpForward);
  if(active.has('KeyD'))tmpMove.add(tmpRight);if(active.has('KeyA'))tmpMove.sub(tmpRight);
  if(active.has('KeyE'))tmpMove.y+=1;if(active.has('KeyQ'))tmpMove.y-=1;
  if(tmpMove.lengthSq())engine.camera.position.addScaledVector(tmpMove.normalize(),speed);
}
function resolveMapEntries(){
  const entries=[];
  engine.planets.forEach(p=>entries.push({name:p.name,sub:p.type,kind:'planet',id:p.name.toLowerCase(),data:p,type:'planet',distance:p.name==='Earth'?'Home':'Solar System'}));
  engine.stars.forEach(s=>entries.push({name:s[0],sub:(s[5]||'')+' · '+(s[6]||''),kind:'star',id:'star:'+s[0],data:s,type:'star',distance:formatLy(s[4])}));
  engine.landmarks.forEach(l=>entries.push({name:l.name,sub:l.subtitle,kind:'deep',id:l.id,data:l,type:'landmark',distance:Number.isFinite(l.distanceLy)?formatLy(l.distanceLy):'Simulation'}));
  return entries;
}
function buildMap(){
  const search=$('universeSearch'),buttons=[...$('filterRow').querySelectorAll('button')];let filter='all';
  const entries=resolveMapEntries();$('mapResults').removeAttribute('role');
  function render(){
    const q=search.value.trim().toLowerCase();
    const list=entries.filter(o=>(filter==='all'||o.kind===filter)&&(!q||o.name.toLowerCase().includes(q)||o.sub.toLowerCase().includes(q)));
    $('mapResults').replaceChildren();
    list.slice(0,120).forEach(o=>{
      const b=document.createElement('button');b.className='map-result';
      const left=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small'),right=document.createElement('span');
      strong.textContent=o.name;small.textContent=o.sub;left.append(strong,small);right.className='result-distance';right.textContent=o.distance;b.append(left,right);
      b.onclick=()=>{selectResolved(o.data,o.type);closePanels();};$('mapResults').append(b);
    });
    if(!list.length){const p=document.createElement('p');p.className='drawer-footnote';p.textContent='No matching objects in this catalogue.';$('mapResults').append(p);}
  }
  search.addEventListener('input',render);
  buttons.forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;buttons.forEach(x=>x.classList.toggle('active',x===b));render();}));
  render();
}
function selectResolved(data,type){
  hideIntro();flyTo(data,type,2.5);
  $('worldStatus').textContent='DESTINATION / '+(type==='star'?data[0]:data.name).toUpperCase();
}
function updateSolarYear(year){
  solarYear=year;engine.setYear(year);$('yearLabel').textContent=String(Math.floor(year));
  buildCameraStops();
  if(selectedObject&&selectedType==='planet')updateObjectPanel(selectedObject,'planet');
  if(!cameraTween&&!freeMode&&!tourPlaying&&currentStop===0&&selectedObject?.name==='Earth'){engine.camera.position.copy(cameraStops[0]);engine.camera.lookAt(targetStops[0]);}
}
function toggleSound(){
  if(audio){audio.close();audio=null;$('soundToggle').textContent='Sound off';$('soundToggle').setAttribute('aria-pressed','false');return;}
  try{
    audio=new(window.AudioContext||window.webkitAudioContext)();audioGain=audio.createGain();audioGain.gain.value=.014;audioGain.connect(audio.destination);
    [55,82.4,110,164.8].forEach((freq,i)=>{const o=audio.createOscillator(),g=audio.createGain(),pan=audio.createStereoPanner();o.type='sine';o.frequency.value=freq;g.gain.value=[.42,.2,.11,.05][i];pan.pan.value=[-.5,.45,-.2,.3][i];o.connect(g);g.connect(pan);pan.connect(audioGain);o.start();});
    $('soundToggle').textContent='Sound on';$('soundToggle').setAttribute('aria-pressed','true');
  }catch{toast('Audio is unavailable in this browser.');}
}
function bindControls(){
  $('guidedStart').onclick=startGuided;$('freeStart').onclick=startFree;
  $('tourPlay').onclick=()=>{hideIntro();freeMode=false;if(!tourPlaying&&tourProgress>=1){setStop(0,false)}tourPlaying=!tourPlaying;if(reduceMotion.matches){tourPlaying=false;setStop(currentStop===LAST_STOP?0:currentStop+1,false)}cameraTween=null;$('mobileFlight').hidden=true;$('tourPlay').innerHTML=tourPlaying?'Pause tour <span>Ⅱ</span>':'Resume tour <span>▶</span>';};
  $('previousStop').onclick=()=>setStop(currentStop-1);
  $('nextStop').onclick=()=>setStop(currentStop===LAST_STOP?0:currentStop+1);
  $('routeList').addEventListener('click',e=>{const b=e.target.closest('[data-stop]');if(b){hideIntro();freeMode=false;$('mobileFlight').hidden=true;setStop(Number(b.dataset.stop));}});
  $('tourRange').addEventListener('input',e=>{hideIntro();freeMode=false;tourPlaying=false;cameraTween=null;$('mobileFlight').hidden=true;$('tourPlay').innerHTML='Play tour <span>▶</span>';setTourProgress(Number(e.target.value)/1000);});
  $('yearRange').addEventListener('input',e=>updateSolarYear(Number(e.target.value)));
  $('timePlay').onclick=()=>{solarPlaying=!solarPlaying;$('timePlay').textContent=solarPlaying?'Ⅱ':'↻';};
  $('mapToggle').onclick=()=>{const open=$('mapPanel').hidden;$('mapPanel').hidden=!open;$('mapToggle').setAttribute('aria-expanded',String(open));$('helpPanel').hidden=true;if(open)$('universeSearch').focus();};
  $('mapClose').onclick=()=>{$('mapPanel').hidden=true;$('mapToggle').setAttribute('aria-expanded','false');};
  $('helpToggle').onclick=()=>{const open=$('helpPanel').hidden;$('helpPanel').hidden=!open;$('helpToggle').setAttribute('aria-expanded',String(open));$('mapPanel').hidden=true;};
  $('helpClose').onclick=()=>{$('helpPanel').hidden=true;$('helpToggle').setAttribute('aria-expanded','false');};
  $('objectClose').onclick=()=>{$('objectPanel').hidden=true;};
  $('soundToggle').onclick=toggleSound;
  document.addEventListener('keydown',e=>{
    if(!engine)return;
    if(e.key==='Escape'){closePanels();if(tourPlaying){tourPlaying=false;$('tourPlay').textContent='Resume tour'}if(cameraTween){cameraTween=null;toast('Flight paused. Choose a destination to continue.')}if(freeMode){freeMode=false;cameraTween=null;$('mobileFlight').hidden=true;toast('Returned to guided navigation.');}return;}
    if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('mapPanel').hidden=false;$('mapToggle').setAttribute('aria-expanded','true');$('universeSearch').focus();return;}
    if(e.target.matches('input,textarea,select,button,a'))return;
    if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){keys.add(e.code);if(!freeMode)startFree();}
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  const canvas=$('world');
  canvas.addEventListener('pointerdown',e=>{if(!engine||e.button!==0)return;drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false,id:e.pointerId};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!engine||!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.lastX,dy=e.clientY-drag.lastY;
    if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>4)drag.moved=true;
    if(drag.moved){if(!freeMode)startFree();yaw-=dx*.0022;pitch=clamp(pitch-dy*.0022,-1.48,1.48);engine.camera.rotation.set(pitch,yaw,0,'YXZ');}
    drag.lastX=e.clientX;drag.lastY=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{if(engine&&drag&&!drag.moved){const picked=engine.pick(e.clientX,e.clientY);if(picked?.data)selectResolved(picked.data,picked.kind==='star'?'star':picked.kind==='planet'?'planet':'landmark');}drag=null;});
  canvas.addEventListener('pointercancel',()=>drag=null);
  canvas.addEventListener('wheel',e=>{if(!engine)return;e.preventDefault();if(!freeMode)startFree();engine.camera.getWorldDirection(tmpForward);engine.camera.position.addScaledVector(tmpForward,e.deltaY*.018);},{passive:false});
  $('mobileFlight').querySelectorAll('[data-move]').forEach(b=>{
    const code={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',up:'KeyE',down:'KeyQ'}[b.dataset.move];
    b.addEventListener('pointerdown',e=>{if(!engine)return;e.preventDefault();if(!freeMode)startFree();mobileKeys.add(code);b.setPointerCapture(e.pointerId);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>mobileKeys.delete(code)));
  });
  document.addEventListener('visibilitychange',()=>{if(audio){if(document.hidden)audio.suspend().catch(()=>{});else audio.resume().catch(()=>{});}});
  window.addEventListener('resize',()=>engine?.resize());window.addEventListener('blur',()=>{keys.clear();mobileKeys.clear()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)startLoop();else{keys.clear();mobileKeys.clear()}});
}
function animate(){
  raf=0;if(document.hidden||!engine)return;
  const now=performance.now(),frameMs=now-lastFrame,dt=Math.min(.05,frameMs/1000||0);lastFrame=now;
  if(!reduceMotion.matches)engine.sampleFrame(frameMs,now);
  if(tourPlaying){tourProgress+=dt/90;if(tourProgress>=1){tourProgress=1;tourPlaying=false;$('tourPlay').innerHTML='Replay tour <span>↻</span>';}setTourProgress(tourProgress);}
  if(cameraTween){
    const p=clamp((now-cameraTween.started)/(cameraTween.duration*1000),0,1),e=p*p*(3-2*p);
    engine.camera.position.lerpVectors(cameraTween.from,cameraTween.to,e);engine.camera.lookAt(cameraTween.target);if(p>=1)cameraTween=null;
  }
  updateFreeFlight(dt);
  if(solarPlaying){solarYear+=dt*2;if(solarYear>2050)solarYear=1950;if(Math.floor(solarYear)!==Math.floor(lastSolarYear)){lastSolarYear=solarYear;const y=solarYear;updateSolarYear(y);$('yearRange').value=String(Math.floor(y))}}
  const cam=engine.camera.position.toArray().map(x=>x.toFixed(4)).join(','),rotation=engine.camera.quaternion.toArray().map(x=>x.toFixed(4)).join(','),key=cam+rotation+solarYear+innerWidth+innerHeight;
  if(!reduceMotion.matches||key!==lastRenderKey||now-lastRender>900){
    engine.update(reduceMotion.matches?0:dt,reduceMotion.matches?0:now/1000);$('world').dataset.camera=cam;$('world').dataset.frame=String((Number($('world').dataset.frame)||0)+1);lastRender=now;lastRenderKey=key;
  }
  raf=requestAnimationFrame(animate);
}
let lastSolarYear=2026;
function startLoop(){if(!raf&&engine){lastFrame=performance.now();raf=requestAnimationFrame(animate);}}
function enterFallback(message){
  if(raf)cancelAnimationFrame(raf);raf=0;engine=null;tourPlaying=solarPlaying=freeMode=false;cameraTween=null;keys.clear();mobileKeys.clear();
  if(audio){audio.close().catch(()=>{});audio=null;}
  $('objectPanel').hidden=true;$('mobileFlight').hidden=true;$('mapPanel').hidden=true;$('helpPanel').hidden=true;
  $('introPanel').classList.remove('is-hidden');$('introPanel').inert=false;introVisible=true;
  $('worldStatus').textContent='ATLAS GRAPHICS UNAVAILABLE';$('loadingLabel').textContent='OPEN THE OBSERVATORY FOR THE SCIENTIFIC INSTRUMENTS';$('loadingScreen').classList.add('is-ready');
  $('fallback').hidden=false;$('world').dataset.fallback='true';document.body.classList.add('graphics-fallback');for(const el of document.querySelectorAll('.intro-actions button,.flight-dock button,.flight-dock input,.top-tools button'))el.disabled=true;toast(message);
}
async function boot(){
  try{
    $('loadingBar').style.width='10%';$('loadingLabel').textContent='LOADING LOCAL ASTRONOMICAL DATA';
    engine=await createUniverseEngine($('world'),()=>{});engine.resize();
    $('world').addEventListener('webglcontextlost',e=>{e.preventDefault();enterFallback('Graphics interrupted. The observatory remains available. Reload this page to retry 3D.');},{once:true});
    $('loadingBar').style.width='78%';$('loadingLabel').textContent='CALCULATING PLANETARY POSITIONS';
    updateSolarYear(2026);buildCameraStops();bindControls();buildMap();
    $('loadingBar').style.width='100%';$('loadingLabel').textContent='SPATIAL ATLAS READY';
    $('worldStatus').textContent='SPATIAL ATLAS READY';
    $('yearRange').value='2026';$('yearLabel').textContent='2026';
    $('loadingScreen').classList.add('is-ready');
    engine.camera.position.copy(cameraStops[0]);engine.camera.lookAt(targetStops[0]);
    const linkedStops=new Map([['earth',0],['carina',3],['tarantula',4],['phantom',6],['deep-field',7],['return',9]]);
    const requested=linkedStops.get(new URLSearchParams(location.search).get('stop'));
    if(requested!==undefined){setStop(requested,false);hideIntro();$('objectPanel').hidden=false;}else{setStop(0,false);$('objectPanel').hidden=true;introVisible=true;$('introPanel').classList.remove('is-hidden');$('introPanel').inert=false;}
    if(isTouch)$('mobileFlight').hidden=true;
    startLoop();
  }catch(error){
    console.error(error);enterFallback('The atlas could not load. The observatory remains available.');
  }
}
boot();
