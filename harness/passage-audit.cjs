'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const root=process.env.AF_URL||'http://127.0.0.1:8778/',out=process.env.AF_EVIDENCE_DIR;
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const rows=[],errors=[];
try{
for(const [width,height] of [[1440,900],[390,844]]){
 const p=await b.newPage({viewport:{width,height},reducedMotion:'no-preference'});p.on('pageerror',e=>errors.push(e.message));await p.goto(root);
 for(const target of [1,2,3,4,5,6,0]){
 await p.locator('.chapter').nth(target).click();await p.waitForFunction(()=>!document.querySelector('#passage').hidden);
 await p.waitForFunction(()=>+document.querySelector('#passage').style.opacity>.4);
 if(target===3){await p.locator('#passageSkip').click({timeout:1800});await p.waitForFunction(()=>document.querySelector('#passage').hidden);rows.push({width,target,skip:true,arrived:true});continue}
 if(target===4){await p.keyboard.press('Escape');await p.waitForFunction(()=>document.querySelector('#passage').hidden);rows.push({width,target,escape:true,arrived:true});continue}
 await p.waitForFunction(()=>Number(document.querySelector('#passage').dataset.frames)>=2,{},{timeout:3500});
 if([1,5,6].includes(target)&&out)await p.screenshot({path:path.join(out,'passage-'+width+'-'+target+'.png')});
 await p.waitForFunction(()=>document.querySelector('#passage').hidden,{},{timeout:6000});
 assert.equal(await p.locator('#passage').isVisible(),false);assert.equal(await p.locator('#main').getAttribute('data-scene'),String(target));const frames=Number(await p.locator('#passage').getAttribute('data-frames'));assert.ok(frames>=3,'Insufficient rendered frames for chapter '+target);rows.push({width,target,animated:true,arrived:true,frames});
 }
 await p.locator('.chapter').nth(1).click();await p.locator('.chapter').nth(2).click();await p.waitForFunction(()=>document.querySelector('#passage').hidden);assert.equal(await p.locator('#main').getAttribute('data-scene'),'2');await p.close();
}
const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});await p.goto(root);await p.locator('.chapter').nth(2).click();assert.equal(await p.locator('#passage').isVisible(),false);assert.equal(await p.locator('#main').getAttribute('data-scene'),'2');await p.close();
assert.equal(errors.length,0);const report={states:rows.length,reducedMotion:'passed',interruption:'passed',rows,errors};if(out)fs.writeFileSync(path.join(out,'passage-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
