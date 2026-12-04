/* Repeatable, evidence-based audit of Genesis. No cloud services or credentials. */
const fs=require('node:fs');
const path=require('node:path');
const {createRequire}=require('node:module');
const assert=require('node:assert/strict');
const requireQA=createRequire(path.join(process.env.AF_QA_ROOT||process.cwd(),'package.json'));
const {chromium}=requireQA('playwright');
const axePath=requireQA.resolve('axe-core/axe.min.js');
const root=process.env.AF_URL||'http://127.0.0.1:8770/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const states=[],errors=[],screens=process.env.AF_SCREENSHOTS;
 try{
  for(const width of [1440,390,320]){
   const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   await p.addInitScript({path:axePath});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Content Security Policy'))errors.push(m.text())});
   await p.goto(root);
   async function audit(state){
    const a=await p.evaluate(()=>axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
    const overflow=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
    states.push({width,state,violations:a.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),overflow});
    if(screens){fs.mkdirSync(screens,{recursive:true});await p.screenshot({path:path.join(screens,width+'-'+state+'.jpg'),quality:75});}
   }
   for(let i=0;i<7;i++){
    await p.locator('.chapter').nth(i).click();
    if(i!==5)await p.waitForFunction(()=>Boolean(document.querySelector('.photo.active:not([hidden])')?.naturalWidth),{},{timeout:20000});
    else assert.match(await p.locator('#horizonStatus').innerText(),/illustration/i);
    await audit('chapter-'+i);
   }
   for(const id of ['mapOpen','journalOpen','detailsOpen']){
    await p.locator('#'+id).click();await audit(id);await p.keyboard.press('Escape');
   }
   await p.locator('.chapter').nth(0).click();await p.locator('#filmOpen').click();await audit('film');await p.keyboard.press('Escape');
   await p.locator('#inspect').click();await p.locator('#zoomIn').click();assert.equal(await p.locator('#zoomValue').innerText(),'125%');await p.keyboard.press('Escape');
   await p.locator('#detailsOpen').click();await p.locator('#save').click();await p.keyboard.press('Escape');
   await p.reload();await p.locator('#journalOpen').click();assert.equal(await p.locator('.journal-item').count(),1);await p.keyboard.press('Escape');
   await p.close();
  }
 }finally{await browser.close()}
 const result={states:states.length,violations:states.filter(s=>s.violations.length),overflow:states.filter(s=>s.overflow),errors};
 fs.writeFileSync(process.env.AF_REPORT||'quality-report.json',JSON.stringify({result,states},null,2));
 console.log(JSON.stringify(result));if(result.violations.length||result.overflow.length||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
