'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const out=process.env.AF_EVIDENCE_DIR,base=process.env.AF_URL;
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const rows=[],errors=[];try{
for(const [width,height] of [[1440,900],[1280,720],[390,844],[320,568]]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));
 const videos=[];p.on('request',r=>{if(r.resourceType()==='media')videos.push(r.url())});
 await p.goto(base);await p.waitForFunction(()=>document.querySelector('.photo.active')?.naturalWidth>0);
 await p.screenshot({path:path.join(out,'arrival-'+width+'x'+height+'.png')});
 await p.locator('#mapOpen').click();assert.equal(await p.locator('#mapList button').count(),7);
 assert.equal(await p.locator('#mapList button[aria-current=true]').count(),1);
 await p.screenshot({path:path.join(out,'flight-chart-'+width+'x'+height+'.png'),fullPage:false});
 let box=await p.locator('#map').evaluate(e=>({overflow:e.scrollWidth>e.clientWidth+1,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight}));assert.equal(box.overflow,false);
 for(const n of [2,5,0]){await p.locator('#mapList button').nth(n).click();await p.waitForFunction(n=>document.querySelector('#main').dataset.scene===String(n),n);await p.locator('#mapOpen').click();assert.equal(await p.locator('#mapList button').nth(n).getAttribute('aria-current'),'true')}
 await p.keyboard.press('Escape');assert.equal(await p.locator('#map').evaluate(d=>d.open),false);assert.equal(videos.length,0);rows.push({width,height,routeSelections:3,overflow:box.overflow,initialMediaRequests:videos.length});await p.close();
}
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});p.on('pageerror',e=>errors.push(e.message));await p.goto(base);
const films=[];for(const n of [0,2,3,4]){await p.locator('.chapter').nth(n).click();await p.locator('#filmOpen').click();await p.waitForFunction(()=>document.querySelector('#film').readyState>=1,{},{timeout:30000});const v=await p.locator('#film').evaluate(v=>({w:v.videoWidth,h:v.videoHeight,d:v.duration}));assert.equal(v.w,1920);assert.equal(v.h,1080);await p.locator('#filmToggle').click();await p.waitForFunction(()=>document.querySelector('#film').currentTime>.2);await p.locator('#filmToggle').click();await p.locator('#filmScrub').evaluate(e=>{e.value=500;e.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForFunction(()=>Math.abs(document.querySelector('#film').currentTime-15)<1);await p.screenshot({path:path.join(out,'film-'+n+'-15s.png')});films.push({chapter:n,...v,seek:true});await p.keyboard.press('Escape')}
await p.locator('.chapter').nth(0).click();await p.locator('#cinemaOpen').click();await p.waitForFunction(()=>document.querySelector('#cinemaVideo').readyState>=2,{},{timeout:30000});for(let i=0;i<3;i++){await p.waitForTimeout(350);await p.screenshot({path:path.join(out,'motion-'+i+'.png')})}await p.keyboard.press('Escape');await p.close();assert.deepEqual(errors,[]);
fs.writeFileSync(path.join(out,'visual-report.json'),JSON.stringify({rows,films,errors,creativeVerdict:'REQUIRES_VISUAL_REVIEW'},null,2));console.log(JSON.stringify({rows,films,errors}));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
