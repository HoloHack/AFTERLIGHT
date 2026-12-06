'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const url=process.env.AF_URL,out=process.env.AF_EVIDENCE_DIR;
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});const results=[],errors=[];try{
for(const [width,height] of [[1440,900],[390,844],[320,568]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'#scene-6');await p.waitForFunction(()=>document.querySelector('.photo.active')?.naturalWidth>0&&document.querySelector('.photo.active')?.alt.includes('Apollo 17'));assert.match(await p.locator('#credit').innerText(),/NASA \/ Apollo 17 crew/);assert.equal(await p.locator('#earthLink').isVisible(),true);assert.equal(await p.locator('#atlasLink').isVisible(),false);await p.locator('#detailsOpen').click();assert.match(await p.locator('#detailCredit').innerText(),/AS17-148-22727/);await p.keyboard.press('Escape');if(out)await p.screenshot({path:path.join(out,'finale-'+width+'.png')});
await p.locator('#sound').click();await p.waitForFunction(()=>document.getElementById('sound').getAttribute('aria-pressed')==='true');await p.locator('#sound').click();await p.waitForFunction(()=>document.getElementById('sound').getAttribute('aria-pressed')==='false');
await p.locator('#earthLink').click();await p.waitForURL('**/earth/index.html');await p.waitForFunction(()=>document.querySelector('#renderer').textContent.includes('renderer'));await p.locator('.return').click();await p.waitForURL('**/index.html#scene-6');await p.waitForFunction(()=>document.querySelector('#main').dataset.scene==='6');
await p.locator('.chapter').nth(4).click();await p.locator('#atlasLink').click();await p.waitForURL('**/atlas/index.html');await p.locator('.back').click();await p.waitForURL('**/index.html#scene-4');await p.waitForFunction(()=>document.querySelector('#main').dataset.scene==='4');
results.push({width,height,earthProvenance:true,soundToggle:true,contextReturn:true});await p.close()
}
assert.deepEqual(errors,[]);const report={states:results.length,results,errors};if(out)fs.writeFileSync(path.join(out,'finale-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
