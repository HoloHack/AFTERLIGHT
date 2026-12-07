'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn,spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),stage=path.resolve(process.env.AF_STAGE||root),out=path.resolve(process.env.AF_EVIDENCE_DIR||path.join(root,'harness-evidence'));
if(!process.env.AF_QA_ROOT)throw Error('AF_QA_ROOT must point to installed pinned QA dependencies');
const port=Number(process.env.AF_PORT||8778),url='http://127.0.0.1:'+port+'/';
fs.mkdirSync(out,{recursive:true});
const env={...process.env,AF_URL:url,AF_EVIDENCE_DIR:out,AF_SCREENSHOTS:path.join(out,'screens'),AF_REPORT:path.join(out,'main.json'),AF_ATLAS_REPORT:path.join(out,'atlas.json'),AF_CINEMA_REPORT:path.join(out,'cinema.json'),AF_EARTH_REPORT:path.join(out,'earth.json'),AF_NEBULA_REPORT:path.join(out,'nebula.json')};
const tasks=[],sha=crypto.createHash('sha256');function fingerprint(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const f=path.join(dir,ent.name);if(ent.isDirectory())fingerprint(f);else if(ent.isFile()){sha.update(path.relative(stage,f));sha.update(fs.readFileSync(f))}}}fingerprint(stage);
const report={version:1,stageFingerprint:sha.digest('hex'),startedAt:new Date().toISOString(),tasks,creativeGate:'UNREVIEWED',releaseGate:'BLOCKED_UNTIL_REVIEW'};
function run(name,cmd,args){const t=Date.now(),r=spawnSync(cmd,args,{cwd:root,env,encoding:'utf8',timeout:180000,maxBuffer:8*1024*1024});const log=(r.stdout||'')+'\n'+(r.stderr||'')+(r.error?'\n'+r.error:'');fs.writeFileSync(path.join(out,name+'.log'),log);tasks.push({name,exit:r.status,durationMs:Date.now()-t,passed:r.status===0});console.log(name,r.status===0?'PASS':'FAIL',log.slice(-1200));return r.status===0}
(async()=>{const server=spawn(process.execPath,[path.join(__dirname,'serve.cjs'),stage,String(port)],{stdio:'ignore'});try{for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}for(const f of ['quality','atlas','cinema','earth','nebula'])run(f,process.execPath,[path.join(root,'scripts',f+'-audit.cjs')]);run('visual',process.execPath,[path.join(__dirname,'visual.cjs')]);run('passage',process.execPath,[path.join(__dirname,'passage-audit.cjs')]);run('finale',process.execPath,[path.join(__dirname,'finale-audit.cjs')]);
run('universe',process.execPath,[path.join(__dirname,'universe-audit.cjs')]);
run('universe-motion',process.execPath,[path.join(__dirname,'universe-motion.cjs')]);
run('original-film',process.execPath,[path.join(__dirname,'original-film-audit.cjs')]);
run('galaxy-study',process.execPath,[path.join(__dirname,'galaxy-study-audit.cjs')]);
run('cinematic-navigation',process.execPath,[path.join(__dirname,'cinematic-navigation-audit.cjs')]);
run('spatial-compatibility',process.execPath,[path.join(__dirname,'spatial-compatibility-audit.cjs')]);
const bin=path.join(process.env.AF_QA_ROOT,'node_modules','.bin','impeccable');run('design-source',bin,['detect','--json','index.html','navigation.css','passage.css']);run('design-rendered',bin,['detect','--json',url]);run('universe-design-source',bin,['detect','--json','universe/index.html','universe/universe.css']);run('film-design-source',bin,['detect','--json','film/index.html','film/film.css']);if(process.env.AF_EXTRA_AUDITS==='1'){
const lighthouse=path.join(process.env.AF_QA_ROOT,'node_modules','.bin','lighthouse');
run('lighthouse',lighthouse,[url,'--quiet','--chrome-flags=--headless --no-sandbox','--only-categories=performance,accessibility,best-practices,seo','--output=json','--output-path='+path.join(out,'lighthouse.json')]);
}
report.technicalGate=tasks.every(x=>x.passed)?'PASS':'FAIL';
}finally{server.kill();report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));if(report.technicalGate!=='PASS')process.exitCode=1}})().catch(e=>{console.error(e);process.exitCode=1});
