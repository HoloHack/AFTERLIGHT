const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const q=createRequire(path.join(process.env.AF_QA_ROOT||process.cwd(),'package.json'));
const {chromium}=q('playwright'),axe=q.resolve('axe-core/axe.min.js');
const root=process.env.AF_URL||'http://127.0.0.1:8770/';
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox']});const states=[],errors=[];
try{
 for(const width of [1440,768,390,320]){
  const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await p.addInitScript({path:axe});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(root);await p.locator('#cinemaOpen').click();
  assert.equal(await p.locator('#cinemaPlay').isVisible(),false);
  for(let i=0;i<7;i++){
   assert.equal(await p.locator('#cinemaCounter').innerText(),String(i+1).padStart(2,'0')+' / 07');
   const r=await p.evaluate(async()=>{const a=await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});const h=document.getElementById('cinemaTitle').getBoundingClientRect(),f=document.querySelector('.cinema-bottom').getBoundingClientRect();return {violations:a.violations.map(v=>v.id),overlap:h.bottom>f.top,overflow:document.getElementById('cinema').scrollWidth>innerWidth}});
   states.push({width,i,...r});assert.equal(r.violations.length,0);assert.equal(r.overlap,false);assert.equal(r.overflow,false);
   if(process.env.AF_SCREENSHOTS){fs.mkdirSync(process.env.AF_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.AF_SCREENSHOTS,'cinema-'+width+'-'+i+'.jpg'),quality:75})}
   if(i<6)await p.locator('#cinemaNext').click();
  }
  await p.keyboard.press('Escape');assert.equal(await p.locator('#cinema').evaluate(d=>d.open),false);
  await p.waitForFunction(()=>document.activeElement.id==='cinemaOpen');await p.close();
 }
 const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
 p.on('pageerror',e=>errors.push(e.message));await p.goto(root);await p.locator('#cinemaOpen').click();
 await p.waitForFunction(()=>document.getElementById('cinemaProgress').value>200);
 await p.locator('#cinemaPlay').click();let v=await p.locator('#cinemaProgress').evaluate(e=>e.value);await p.waitForTimeout(300);
 assert.equal(await p.locator('#cinemaProgress').evaluate(e=>e.value),v);assert.equal(await p.locator('#cinemaVideo').evaluate(e=>e.paused),true);
 await p.locator('#cinemaPlay').click();await p.waitForFunction(v=>document.getElementById('cinemaProgress').value>v,v);
 await p.locator('#cinemaNext').click();await p.waitForFunction(()=>document.getElementById('cinemaProgress').value>100);
 await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.getElementById('cinemaVideo').hasAttribute('src'));await p.close();
 assert.equal(errors.length,0);
}finally{await b.close()}
const result={states:states.length,errors,playbackControls:'passed',details:states};fs.writeFileSync(process.env.AF_CINEMA_REPORT||'cinema-report.json',JSON.stringify(result,null,2));console.log(JSON.stringify({states:states.length,errors,playbackControls:result.playbackControls}));
})().catch(e=>{console.error(e);process.exitCode=1});
