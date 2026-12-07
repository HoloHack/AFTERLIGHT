'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const qa=process.env.AF_QA_ROOT,stage=process.env.AF_STAGE,out=process.env.AF_EVIDENCE_DIR;
const {chromium}=require(path.join(qa,'node_modules','playwright'));
const base=new URL('film/',process.env.AF_URL).href,file=path.join(stage,'film','galaxy-study.mp4');
(async()=>{
const probe=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],{encoding:'utf8'});assert.equal(probe.status,0,probe.stderr);
const m=JSON.parse(probe.stdout),v=m.streams.find(s=>s.codec_type==='video');assert.equal(v.width,1920);assert.equal(v.height,1080);assert.equal(v.r_frame_rate,'24/1');assert.equal(v.nb_frames,'96');assert.equal(v.codec_name,'h264');assert.equal(m.streams.filter(s=>s.codec_type==='audio').length,0);assert.ok(Math.abs(Number(m.format.duration)-4)<.1);
const decode=spawnSync('ffmpeg',['-v','error','-xerror','-i',file,'-f','null','-'],{encoding:'utf8',timeout:60000});assert.equal(decode.status,0,decode.stderr);
const b=await chromium.launch({headless:true,args:['--no-sandbox']});const rows=[];
try{for(const [width,height] of [[1440,900],[390,844],[320,568]]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[],http=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)http.push(r.url()+':'+r.status())});
 await p.addInitScript({path:path.join(qa,'node_modules','axe-core','axe.min.js')});await p.goto(base+'#galaxy-study');
 assert.equal(await p.locator('#galaxyStudy').evaluate(v=>v.paused),true);assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await p.locator('#galaxy-study').screenshot({path:path.join(out,'galaxy-study-'+width+'.png')});
 const violations=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));assert.deepEqual(violations,[]);
 await p.locator('#studyPlay').click();await p.waitForFunction(()=>{const v=document.querySelector('#galaxyStudy');return v.videoWidth===1920&&v.currentTime>.1&&!v.paused},{},{timeout:20000});
 await p.locator('#studyPlay').click();assert.equal(await p.locator('#galaxyStudy').evaluate(v=>v.paused),true);
 await p.locator('#galaxyStudy').evaluate(v=>{v.currentTime=2});await p.waitForFunction(()=>{const v=document.querySelector('#galaxyStudy');return !v.seeking&&Math.abs(v.currentTime-2)<.05},{},{timeout:10000});
 await p.locator('#galaxyStudy').screenshot({path:path.join(out,'galaxy-frame-'+width+'.png')});assert.deepEqual(errors,[]);assert.deepEqual(http,[]);rows.push({width,height,violations,errors,http});await p.close();
}}finally{await b.close()}
const report={width:v.width,height:v.height,frames:Number(v.nb_frames),duration:Number(m.format.duration),bytes:Number(m.format.size),completeDecode:true,rows};fs.writeFileSync(path.join(out,'galaxy-study-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exit(1)});
