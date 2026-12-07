'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const qa=process.env.AF_QA_ROOT,stage=process.env.AF_STAGE,out=process.env.AF_EVIDENCE_DIR;
const {chromium}=require(path.join(qa,'node_modules','playwright'));
const base=new URL('film/',process.env.AF_URL).href;
(async()=>{
const probe=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path.join(stage,'film','afterlight.mp4')],{encoding:'utf8'});assert.equal(probe.status,0,probe.stderr);
const m=JSON.parse(probe.stdout),v=m.streams.find(s=>s.codec_type==='video'),a=m.streams.find(s=>s.codec_type==='audio');assert.equal(v.width,1920);assert.equal(v.height,1080);assert.equal(v.r_frame_rate,'25/1');assert.equal(v.codec_name,'h264');assert.equal(a.channels,2);assert.ok(Math.abs(Number(m.format.duration)-46)<.25);
const decoded=spawnSync('ffmpeg',['-v','error','-xerror','-threads','2','-i',path.join(stage,'film','afterlight.mp4'),'-f','null','-'],{encoding:'utf8',timeout:60000});assert.equal(decoded.status,0,decoded.stderr);
const b=await chromium.launch({headless:true,args:['--no-sandbox']});const rows=[];
try{for(const [width,height] of [[1440,900],[390,844],[320,568]]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});const errors=[],http=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)http.push(r.status()+':'+r.url())});
 await p.addInitScript({path:path.join(qa,'node_modules','axe-core','axe.min.js')});
 await p.goto(base);assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.screenshot({path:path.join(out,'original-film-'+width+'.png'),fullPage:true});
 const violations=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
 assert.deepEqual(violations,[]);
 await p.locator('#play').click();await p.waitForFunction(()=>{const v=document.querySelector('video');return v.videoWidth===1920&&v.currentTime>.2&&!v.paused},{},{timeout:20000});
 assert.equal(await p.locator('#sceneBridgeLink').getAttribute('href'),'../universe/?stop=earth');
 const seeks=[];const destinations={7:'carina',15:'tarantula',23:'phantom',31:'deep-field',39:'return'};for(const t of [7,15,23,31,39]){await p.locator('[data-time="'+t+'"]').click();await p.waitForFunction(t=>{const v=document.querySelector('video');return !v.seeking&&Math.abs(v.currentTime-t)<1.3},t,{timeout:10000});await p.waitForFunction(slug=>document.querySelector('#sceneBridgeLink').getAttribute('href')==='../universe/?stop='+slug,destinations[t]);seeks.push(t)}
 await p.locator('#feature').evaluate(v=>v.pause());assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);
 await p.goto(base+'?chapter=phantom');assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);assert.equal(await p.locator('#sceneBridgeLink').getAttribute('href'),'../universe/?stop=phantom');await p.locator('#play').click();await p.waitForFunction(()=>{const v=document.querySelector('video');return !v.paused&&!v.seeking&&v.currentTime>=23&&v.currentTime<25},{},{timeout:20000});await p.goto(base+'?chapter=invalid');assert.equal(await p.locator('#sceneBridgeLink').getAttribute('href'),'../universe/?stop=earth');assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);
 assert.deepEqual(errors,[]);assert.deepEqual(http,[]);rows.push({width,height,seeks,contextualEntry:true,violations,errors,http});await p.close();
}}finally{await b.close()}
const report={width:v.width,height:v.height,fps:v.r_frame_rate,duration:Number(m.format.duration),bytes:Number(m.format.size),audioChannels:a.channels,completeDecode:true,rows};
fs.writeFileSync(path.join(out,'original-film-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)})
