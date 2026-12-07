'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const base=process.env.AF_URL,out=process.env.AF_EVIDENCE_DIR;
(async()=>{
const rows=[];
for(const name of ['firefox','webkit']){
 const browser=await pw[name].launch({headless:true});
 try{for(const [width,height] of [[1280,800],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[],http=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)http.push(r.url()+':'+r.status())});
  await p.goto(new URL('universe/?stop=phantom',base).href);
  await p.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:40000});
  const fallback=await p.locator('#fallback').isVisible();
  if(fallback){
   assert.equal(await p.locator('#guidedStart').isDisabled(),true);
   assert.equal(await p.locator('#fallback a').first().isVisible(),true);
   assert.equal(await p.locator('#flightDock').isVisible(),false);
   await p.screenshot({path:path.join(out,'spatial-'+name+'-'+width+'-fallback.png')});
   await p.locator('#fallback a').first().click();await p.waitForURL('**/laboratory/');
  }else{
   assert.equal(await p.locator('#objectTitle').innerText(),'Phantom Galaxy');
   assert.equal(await p.locator('#objectFilm').getAttribute('href'),'../film/?chapter=phantom');
   await p.waitForFunction(()=>Number(document.querySelector('#world').dataset.frame)>0,{},{timeout:30000});
   await p.screenshot({path:path.join(out,'spatial-'+name+'-'+width+'.png')});
   await p.locator('#objectFilm').click();await p.waitForURL('**/film/?chapter=phantom');
   assert.equal(await p.locator('#feature').evaluate(v=>v.paused),true);
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
  rows.push({name,width,height,mode:fallback?'fallback':'webgl',errors,http});await p.close();
 }}finally{await browser.close()}
}
fs.writeFileSync(path.join(out,'spatial-compatibility.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));
})().catch(e=>{console.error(e);process.exit(1)});
