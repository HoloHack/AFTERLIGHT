'use strict';
const video=document.getElementById('feature'), start=document.getElementById('start'), status=document.getElementById('filmStatus'), buttons=[...document.querySelectorAll('[data-time]')];
let pending=null;
function mark(){let index=0;buttons.forEach((b,i)=>{if(video.currentTime>=Number(b.dataset.time))index=i});buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'))}
function play(){start.hidden=true;video.play().catch(()=>{start.hidden=false;status.textContent='Playback could not begin. Use the video controls to retry.'})}
document.getElementById('play').addEventListener('click',play);
video.addEventListener('play',()=>{start.hidden=true;status.textContent=''});
video.addEventListener('error',()=>{status.textContent='The short film could not load. Return to the voyage for the original source films.';start.hidden=false});
video.addEventListener('loadedmetadata',()=>{if(pending!==null){video.currentTime=pending;pending=null}status.textContent=video.videoWidth+' × '+video.videoHeight+' · '+Math.round(video.duration)+' seconds'});
buttons.forEach(b=>b.addEventListener('click',()=>{const t=Number(b.dataset.time);if(video.readyState>0)video.currentTime=t;else{pending=t;video.load()}start.hidden=true;play()}));
video.addEventListener('timeupdate',mark);video.addEventListener('seeked',mark);document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});mark();
