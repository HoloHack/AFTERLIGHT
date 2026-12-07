'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const base=process.env.AF_URL,out=process.env.AF_EVIDENCE_DIR;
(async()=>{
const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const rows=[];
try{
 for(const reducedMotion of ['no-preference','reduce']){
  const ctx=await b.newContext({viewport:{width:960,height:650},reducedMotion,recordVideo:{dir:path.join(out,'navigation-recordings'),size:{width:960,height:650}}});
  await ctx.addInitScript(()=>{
   window.__afReveal={supported:'onpagereveal' in window,seen:false,transition:false,finished:false};
   // The browser may legitimately reject a transition's ready promise. Capture
   // the result instead of manufacturing an unhandled page error in this probe.
   const track=(e,incoming)=>{const t=e.viewTransition;if(!t)return;
    t.ready.then(()=>{if(incoming)window.__afReveal.ready=true;},err=>{if(incoming)window.__afReveal.skipped=String(err.message);});
    t.finished.then(()=>{if(incoming)window.__afReveal.finished=true;},()=>{});
    t.updateCallbackDone.catch(()=>{});
   };
   addEventListener('pageswap',e=>track(e,false));
   addEventListener('pagereveal',e=>{window.__afReveal.seen=true;window.__afReveal.transition=!!e.viewTransition;track(e,true);});
  });
  const page=await ctx.newPage(),errors=[],http=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)http.push(r.url()+':'+r.status())});
  try{
   await page.goto(new URL('film/?chapter=phantom',base).href);
   assert.equal(await page.locator('#feature').evaluate(v=>v.paused),true);
   assert.equal(await page.locator('#sceneBridgeLink').getAttribute('href'),'../universe/?stop=phantom');
   await page.locator('#sceneBridgeLink').click();await page.waitForURL('**/universe/?stop=phantom');
   await page.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:35000});
   assert.equal(await page.locator('#objectTitle').innerText(),'Phantom Galaxy');
   const atlas=await page.evaluate(()=>window.__afReveal);
   await page.screenshot({path:path.join(out,'navigation-atlas-'+reducedMotion+'.png')});
   assert.equal(await page.locator('#objectStudy').isVisible(),true);
   await page.locator('#objectStudy').click();await page.waitForURL('**/film/#galaxy-study');
   assert.equal(await page.locator('#galaxyStudy').evaluate(v=>v.paused),true);
   const study=await page.evaluate(()=>window.__afReveal);
   await page.locator('#studyPlay').click();await page.waitForFunction(()=>{const v=document.querySelector('#galaxyStudy');return !v.paused&&v.currentTime>.15},{},{timeout:20000});
   await page.locator('#studyPlay').click();await page.locator('.study-observation').click();await page.waitForURL('**/universe/?stop=phantom');
   await page.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:35000});
   assert.equal(await page.locator('#objectTitle').innerText(),'Phantom Galaxy');await page.locator('#objectFilm').click();await page.waitForURL('**/film/?chapter=phantom');
   assert.equal(await page.locator('#feature').evaluate(v=>v.paused),true);assert.equal(await page.locator('#sceneBridgeLink').getAttribute('href'),'../universe/?stop=phantom');
   const film=await page.evaluate(()=>window.__afReveal);
   if(reducedMotion==='reduce')assert.equal([atlas,study,film].some(x=>x.transition),false,'Reduced motion must not request optical transitions');
   assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
   rows.push({reducedMotion,atlas,study,film,roundTrip:true,errors,http});
  }finally{await ctx.close()}
 }
}finally{await b.close()}
fs.writeFileSync(path.join(out,'cinematic-navigation-report.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));
})().catch(e=>{console.error(e);process.exit(1)});
