/* A deliberate, optional cinematic cut. Actual publisher films are silent;
   still-image motion is a digital camera crop, not a simulated flight. */
window.AF_CINEMA=(()=>{
'use strict';
const $=id=>document.getElementById(id), d=$('cinema'), photo=$('cinemaPhoto'), film=$('cinemaVideo'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
let scenes=[],getImage,getSource,getFilm,index=0,elapsed=0,playing=false,raf=0,last=0,token=0,animation=null,duration=12000;
const timings=[30000,12000,30000,30000,30000,10000,12000];
function pause(){playing=false;cancelAnimationFrame(raf);raf=0;film.pause();animation?.pause();$('cinemaPlay').textContent=reduce.matches?'Next scene':'Resume';$('cinemaPlay').setAttribute('aria-pressed','false')}
function resume(){if(!d.open)return;if(reduce.matches){if(index<scenes.length-1)show(index+1);return}if(elapsed>=duration&&index===scenes.length-1){show(0)}playing=true;last=performance.now();$('cinemaPlay').textContent='Pause';$('cinemaPlay').setAttribute('aria-pressed','true');animation?.play();if(film.getAttribute('src'))film.play().catch(()=>{});if(!raf)raf=requestAnimationFrame(tick)}
function tick(t){raf=0;if(!playing||!d.open)return;elapsed+=Math.max(0,t-last);last=t;update();if(elapsed>=duration){if(index<scenes.length-1){show(index+1);resume()}else{elapsed=duration;update();pause();$('cinemaPlay').textContent='Replay'}}else raf=requestAnimationFrame(tick)}
function update(){$('cinemaProgress').value=Math.min(elapsed,duration);$('cinemaCounter').textContent=String(index+1).padStart(2,'0')+' / '+String(scenes.length).padStart(2,'0');$('cinemaPrev').disabled=index===0;$('cinemaNext').disabled=index===scenes.length-1}
function show(i){pause();index=i;elapsed=0;duration=timings[i]||12000;const s=scenes[i],seq=++token;animation?.cancel();animation=null;film.onplaying=null;film.onerror=null;film.classList.remove('is-playing');film.removeAttribute('src');film.load();photo.src=getImage(s);photo.dataset.contain=String(s.id==='saturn1'||s.id==='apollo17'||s.sim);$('cinemaTitle').textContent=s.headline.join(' ');$('cinemaSummary').textContent=s.summary;$('cinemaKind').textContent=s.sim?'Illustrative black-hole still':s.film?'Observation film / Full HD source':'Astronomical observation / digital camera crop';$('cinemaCredit').textContent=s.sim?'Original AFTERLIGHT illustration. Not a telescope photograph.':(s.film?s.filmCredit:s.credit);$('cinemaSource').href=(s.film?'https://esawebb.org/videos/'+s.film+'/':getSource(s));$('cinemaProgress').max=duration;update();
if(!reduce.matches){const movement=s.id==='saturn1'||s.id==='apollo17'||s.sim?[{transform:'scale(1)'},{transform:'scale(1.04)'}]:[{transform:'scale(1.025)'},{transform:'scale(1.16) translate(-1%, 1%)'}];animation=photo.animate(movement,{duration,easing:'linear',fill:'both'});animation.pause();if(s.film){film.onplaying=()=>{if(seq===token&&d.open&&playing)film.classList.add('is-playing')};film.onerror=()=>{if(seq===token)film.classList.remove('is-playing')};film.src=getFilm(s);film.load()}}
$('cinemaPlay').textContent=reduce.matches?'Next scene':'Play';$('cinemaPlay').hidden=reduce.matches;
}
function start(list,image,source,video,i=0){scenes=list;getImage=image;getSource=source;getFilm=video;show(i);if(!reduce.matches)resume()}
$('cinemaPlay').onclick=()=>playing?pause():resume();
$('cinemaPrev').onclick=()=>{let was=playing;show(Math.max(0,index-1));if(was)resume()};
$('cinemaNext').onclick=()=>{let was=playing;show(Math.min(scenes.length-1,index+1));if(was)resume()};
d.addEventListener('close',()=>{pause();token++;animation?.cancel();film.removeAttribute('src');film.load()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&d.open)pause()});
reduce.addEventListener?.('change',()=>{if(d.open)show(index)});
return {start};
})();
