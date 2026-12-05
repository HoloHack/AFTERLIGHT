const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');const q=createRequire(path.join(process.env.AF_QA_ROOT||process.cwd(),'package.json'));
const {chromium}=q('playwright'),axe=q.resolve('axe-core/axe.min.js');
const root=process.env.AF_URL||'http://127.0.0.1:8770/';
(async()=>{let results=[],errors=[];for(const software of [false,true]){
 const b=await chromium.launch({headless:true,args:software?['--no-sandbox','--disable-webgl']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const width of software?[390]:[1440,768,390,320]){
  const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await p.addInitScript({path:axe});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(new URL('earth/',root).href);await p.waitForFunction(()=>document.querySelector('#renderer').textContent.includes('renderer'),{},{timeout:30000});
  const mode=await p.locator('#renderer').innerText();assert.match(mode,software?/software/:/renderer/);
  const active=()=>p.locator('canvas:not([hidden])').evaluate(c=>c.toDataURL());
  const initial=await active();
  await p.locator('#longitude').fill('90');assert.notEqual(await active(),initial);
  await p.locator('#sun').fill('90');assert.equal(await p.locator('#sunValue').innerText(),'90° E');
  await p.locator('#reset').click();assert.equal(await active(),initial);
  await p.locator('#air').click();assert.notEqual(await active(),initial);await p.locator('#reset').click();
  await p.locator('#night').click();assert.notEqual(await active(),initial);await p.locator('#reset').click();
  await p.locator('#spin').click();assert.notEqual(await p.locator('#longitude').inputValue(),'20');await p.locator('#reset').click();
  const a=await p.evaluate(async()=>({violations:(await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>v.id),overflow:document.documentElement.scrollWidth>innerWidth}));
  results.push({width,mode,...a});assert.equal(a.overflow,false);assert.equal(a.violations.length,0);
  if(process.env.AF_SCREENSHOTS){fs.mkdirSync(process.env.AF_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.AF_SCREENSHOTS,'earth-'+width+'-'+software+'.jpg'),quality:75,fullPage:true})}
  await p.close();
 }}finally{await b.close()}
}assert.equal(errors.length,0);const report={states:results.length,results,errors};fs.writeFileSync(process.env.AF_EARTH_REPORT||'earth-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report))})().catch(e=>{console.error(e);process.exitCode=1});
