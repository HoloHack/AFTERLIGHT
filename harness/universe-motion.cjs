const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(path.join(process.env.AF_QA_ROOT,'node_modules','playwright'));
const base=new URL('universe/',process.env.AF_URL||'http://127.0.0.1:8778/').href;
(async()=>{const b=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});try{const p=await b.newPage({viewport:{width:1280,height:720},reducedMotion:'no-preference'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.waitForFunction(()=>Number(document.querySelector('#world').dataset.frame)>2,{},{timeout:35000});
const get=()=>p.locator('#world').getAttribute('data-camera');
const start=await get();await p.locator('[data-stop="2"]').click();await p.waitForFunction(v=>document.querySelector('#world').dataset.camera!==v,start);const a=await get();await p.waitForTimeout(320);const c=await get();assert.notEqual(a,c);await p.waitForTimeout(3000);const end=await get();assert.notEqual(end,start);
await p.locator('[data-stop="4"]').click();await p.waitForTimeout(450);await p.keyboard.press('Escape');await p.waitForTimeout(400);const stopped=await get();await p.waitForTimeout(500);assert.equal(await get(),stopped);
await p.locator('#tourRange').fill('0');await p.locator('#tourPlay').click();await p.waitForTimeout(900);assert.notEqual(await p.locator('#tourRange').inputValue(),'0');await p.locator('#tourPlay').click();const paused=await p.locator('#tourRange').inputValue();await p.waitForTimeout(500);assert.equal(await p.locator('#tourRange').inputValue(),paused);
assert.deepEqual(errors,[]);const report={animatedTravel:true,interruption:true,tourPlayback:true,tourPause:true,errors,softwareRenderer:true};fs.writeFileSync(path.join(process.env.AF_EVIDENCE_DIR||'.','universe-motion.json'),JSON.stringify(report,null,2));console.log(report);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
