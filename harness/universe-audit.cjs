'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const qa=process.env.AF_QA_ROOT||'/tmp/af-audit/tooling';
const {chromium}=require(path.join(qa,'node_modules','playwright'));
const axe=path.join(qa,'node_modules','axe-core','axe.min.js');
const base=new URL('universe/',process.env.AF_URL||'http://127.0.0.1:8778/').href;
const out=process.env.AF_EVIDENCE_DIR||'/tmp/af-universe-evidence';fs.mkdirSync(out,{recursive:true});
(async()=>{const rows=[];for(const fallback of [false,true]){
const b=await chromium.launch({headless:true,args:fallback?['--no-sandbox','--disable-webgl']:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height] of fallback?[[390,844]]:[[1440,900],[390,844],[320,568]]){
const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[],graphics=[],http=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|WebGLProgram/i.test(m.text()))graphics.push(m.text())});p.on('response',r=>{if(r.status()>=400)http.push(r.url()+':'+r.status())});
await p.addInitScript({path:axe});await p.goto(base);await p.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:35000});
if(fallback){assert.equal(await p.locator('#fallback').isVisible(),true);assert.equal(await p.locator('#guidedStart').isDisabled(),true);rows.push({width,height,fallback:true});await p.close();continue}
await p.waitForFunction(()=>Number(document.querySelector('#world').dataset.frame)>=2,{},{timeout:30000});
assert.equal(await p.locator('#guidedStart').isVisible(),true);const maps=Number(await p.locator('#world').getAttribute('data-planet-maps'));assert.equal(maps,10);
await p.screenshot({path:path.join(out,'arrival-'+width+'.png')});
assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
const a=await p.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
await p.locator('#guidedStart').click();assert.equal(await p.locator('#objectTitle').innerText(),'Earth');
const first=await p.locator('#world').getAttribute('data-camera');
const visits=[];assert.equal(await p.locator('.route-stop').count(),10);
for(const [idx,name] of [[1,'Moon'],[2,'Saturn'],[3,'Carina Nebula'],[4,'Tarantula Nebula'],[5,'Andromeda Galaxy'],[6,'Phantom Galaxy'],[7,"Webb's First Deep Field"],[8,'Gravity well'],[9,'Earth']]){
await p.locator('[data-stop="'+idx+'"]').click();assert.equal(await p.locator('#objectTitle').innerText(),name);
const f=await p.locator('#world').getAttribute('data-frame');await p.waitForFunction(f=>Number(document.querySelector('#world').dataset.frame)>Number(f),f,{timeout:20000});const volume=await p.locator('#world').getAttribute('data-nebula-renderer');if([3,4].includes(idx))assert.equal(volume,'volume');visits.push({idx,name,volume});if(width===1440&&[2,3,4,5,6,7,8].includes(idx))await p.screenshot({path:path.join(out,'stop-'+idx+'.png')});
}
await p.locator('#mapToggle').click();const count=await p.locator('.map-result').count();assert.equal(count,104);
await p.locator('#universeSearch').fill('Sirius');await p.locator('.map-result').first().click();assert.equal(await p.locator('#objectTitle').innerText(),'Sirius');assert.match(await p.locator('#objectDistance').innerText(),/8.6 light-years/);
await p.locator('#mapToggle').click();await p.locator('#universeSearch').fill('Mars');await p.locator('.map-result').first().click();const dist=await p.locator('#objectDistance').innerText();
await p.locator('#yearRange').fill('2040');assert.equal(await p.locator('#yearLabel').innerText(),'2040');assert.notEqual(await p.locator('#objectDistance').innerText(),dist);
await p.locator('#objectClose').click();await p.locator('#world').focus();const before=await p.locator('#world').getAttribute('data-camera');await p.keyboard.down('w');await p.waitForTimeout(600);await p.keyboard.up('w');await p.waitForFunction(v=>document.querySelector('#world').dataset.camera!==v,before,{timeout:5000});await p.keyboard.press('Escape');
await p.locator('#soundToggle').click();assert.equal(await p.locator('#soundToggle').getAttribute('aria-pressed'),'true');await p.locator('#soundToggle').click();assert.equal(await p.locator('#soundToggle').getAttribute('aria-pressed'),'false');
if(width===1440){for(const [slug,idx,name] of [['earth',0,'Earth'],['carina',3,'Carina Nebula'],['tarantula',4,'Tarantula Nebula'],['phantom',6,'Phantom Galaxy'],['deep-field',7,"Webb's First Deep Field"],['return',9,'Earth']]){await p.goto(base+'?stop='+slug);await p.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:35000});assert.equal(await p.locator('#objectPanel').isVisible(),true);assert.equal(await p.locator('#objectTitle').innerText(),name);assert.equal(await p.locator('.route-stop.active').getAttribute('data-stop'),String(idx));assert.equal(await p.locator('#introPanel').evaluate(e=>e.inert),true);assert.equal(await p.locator('#objectFilm').getAttribute('href'),'../film/?chapter='+slug);assert.equal(await p.locator('#objectFilm').isVisible(),true);}await p.goto(base+'?stop=invalid');await p.waitForFunction(()=>document.querySelector('#loadingScreen').classList.contains('is-ready'),{},{timeout:35000});assert.equal(await p.locator('#guidedStart').isVisible(),true);}
if(width===1440){await p.locator('#world').evaluate(e=>e.dispatchEvent(new Event('webglcontextlost',{cancelable:true})));assert.equal(await p.locator('#fallback').isVisible(),true);assert.equal(await p.locator('#guidedStart').isDisabled(),true);assert.equal(await p.locator('#world').getAttribute('data-fallback'),'true');await p.keyboard.press('w');await p.locator('#world').dispatchEvent('wheel',{deltaY:20});assert.equal(await p.locator('#objectPanel').isVisible(),false);}
rows.push({width,height,count,maps,first,visits,errors,graphics,http,axe:a});console.log(JSON.stringify(rows.at(-1)));assert.deepEqual(a,[]);assert.deepEqual(errors,[]);assert.deepEqual(graphics,[]);assert.deepEqual(http,[]);await p.close();
}}finally{await b.close()}}
fs.writeFileSync(path.join(out,'universe-report.json'),JSON.stringify(rows,null,2));console.log('PASS',rows.length);
})().catch(e=>{console.error(e);process.exit(1)});
