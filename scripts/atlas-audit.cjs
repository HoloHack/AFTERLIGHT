const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const q=createRequire(path.join(process.env.AF_QA_ROOT||process.cwd(),'package.json'));
const {chromium}=q('playwright'),axe=q.resolve('axe-core/axe.min.js');
const root=process.env.AF_URL||'http://127.0.0.1:8770/';
(async()=>{let browser=await chromium.launch({headless:true,args:['--no-sandbox']});const states=[],errors=[];
try{for(const width of [1440,768,390,320]){
const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
p.on('pageerror',e=>errors.push(e.message));await p.addInitScript({path:axe});await p.goto(new URL('atlas/',root).href);
for(let i=0;i<5;i++){await p.locator('#destinations button').nth(i).click();const state=await p.evaluate(async()=>({title:document.querySelector('h1').textContent,distance:document.getElementById('distance').textContent,overflow:document.documentElement.scrollWidth>innerWidth,violations:(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>v.id)}));states.push({width,i,...state});assert.equal(state.overflow,false);assert.equal(state.violations.length,0);if(process.env.AF_SCREENSHOTS){fs.mkdirSync(process.env.AF_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.AF_SCREENSHOTS,'atlas-'+width+'-'+i+'.jpg'),quality:75,fullPage:true})}}
assert.equal(await p.locator('#distance').innerText(),'2,500,000 light-years');await p.locator('#scale').fill('500');assert.match(await p.locator('#landmarkNote').innerText(),/Nearest/);assert.match(await p.locator('#distance').innerText(),/0\.31[0-9]+ light-years/);
const original=await p.locator('#space').evaluate(c=>c.toDataURL());await p.locator('#orbitLeft').click();assert.notEqual(await p.locator('#space').evaluate(c=>c.toDataURL()),original);await p.locator('#reset').click();assert.equal(await p.locator('#space').evaluate(c=>c.toDataURL()),original);await p.close()}
const p=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});p.on('pageerror',e=>errors.push(e.message));await p.goto(new URL('atlas/',root).href);await p.locator('#auto').click();await p.waitForFunction(()=>+document.querySelector('#scale').value>10);await p.locator('#auto').click();const v=await p.locator('#scale').inputValue();await p.waitForTimeout(250);assert.equal(await p.locator('#scale').inputValue(),v);await p.locator('#destinations button').last().click();await p.waitForFunction(()=>document.querySelector('#distance').textContent==='2,500,000 light-years');await p.close();assert.equal(errors.length,0);
}finally{await browser.close()}
const report={states:states.length,errors,details:states,autoplay:'passed',orbitReset:'passed'};fs.writeFileSync(process.env.AF_ATLAS_REPORT||'atlas-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify({states:states.length,errors,autoplay:report.autoplay,orbitReset:report.orbitReset}));
})().catch(e=>{console.error(e);process.exitCode=1});
