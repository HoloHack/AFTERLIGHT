'use strict';
const video=document.getElementById('feature'), start=document.getElementById('start'), status=document.getElementById('filmStatus'), buttons=[...document.querySelectorAll('[data-time]')];
let pending=null,activeChapter=-1;
const scenes=[['earth','Our world','Earth'],['carina','Carina Nebula','Carina Nebula'],['tarantula','Tarantula Nebula','Tarantula Nebula'],['phantom','Phantom Galaxy','Phantom Galaxy'],['deep-field','The deep field','Webb’s deep field'],['return','Home again','Earth']];
const bridge=document.getElementById('sceneBridgeLink'),bridgeTitle=document.getElementById('sceneBridgeTitle'),bridgeCopy=document.getElementById('sceneBridgeCopy');
function mark(){let index=0;buttons.forEach((b,i)=>{if(video.currentTime>=Number(b.dataset.time))index=i});buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));if(index!==activeChapter){activeChapter=index;const [slug,title,name]=scenes[index];bridgeTitle.textContent=title;bridgeCopy.textContent='Continue from this scene into its illustrative 3D reconstruction.';bridge.href='../universe/?stop='+slug;bridge.firstChild.nodeValue='Explore '+name+' ';}}
function play(){start.hidden=true;video.play().catch(()=>{start.hidden=false;status.textContent='Playback could not begin. Use the video controls to retry.'})}
document.getElementById('play').addEventListener('click',play);
video.addEventListener('play',()=>{start.hidden=true;status.textContent=''});
video.addEventListener('error',()=>{status.textContent='The short film could not load. Return to the voyage for the original source films.';start.hidden=false});
video.addEventListener('loadedmetadata',()=>{if(pending!==null){video.currentTime=pending;pending=null}status.textContent=video.videoWidth+' × '+video.videoHeight+' · '+Math.round(video.duration)+' seconds'});
buttons.forEach(b=>b.addEventListener('click',()=>{const t=Number(b.dataset.time);if(video.readyState>0)video.currentTime=t;else{pending=t;video.load()}start.hidden=true;play()}));
video.addEventListener('timeupdate',mark);video.addEventListener('seeked',mark);document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});mark();

const study=document.getElementById('galaxyStudy'),studyPlay=document.getElementById('studyPlay'),studyStatus=document.getElementById('studyStatus');
studyPlay.addEventListener('click',()=>{if(!study.paused){study.pause();return;}if(study.ended)study.currentTime=0;study.play().catch(()=>{studyStatus.textContent='The study could not play. Use the native video controls to retry.';});});
study.addEventListener('play',()=>{video.pause();studyPlay.firstChild.nodeValue='Pause the study ';studyStatus.textContent='';});study.addEventListener('pause',()=>{studyPlay.firstChild.nodeValue='Play the study ';});study.addEventListener('ended',()=>{studyPlay.firstChild.nodeValue='Replay the study ';});study.addEventListener('error',()=>{studyStatus.textContent='The original study could not load.';});video.addEventListener('play',()=>study.pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)study.pause();});
