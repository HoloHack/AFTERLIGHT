'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||'.'),port=Number(process.argv[3]||8778);
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.json':'application/json','.xml':'application/xml','.txt':'text/plain'};
http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 let f=p;if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');let s=fs.statSync(f);if(!s.isFile())throw Error('not file');
 const headers={'Content-Type':types[path.extname(f)]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
 let a=0,b=s.size-1,status=200;const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
 if(m){a=Number(m[1]);b=m[2]?Math.min(Number(m[2]),b):b;if(a>b){res.writeHead(416,{'Content-Range':'bytes */'+s.size});return res.end()}status=206;headers['Content-Range']='bytes '+a+'-'+b+'/'+s.size}
 headers['Content-Length']=b-a+1;res.writeHead(status,headers);if(req.method==='HEAD')return res.end();const stream=fs.createReadStream(f,{start:a,end:b});stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 }catch{if(!res.headersSent)res.writeHead(404);res.end('Not found')}}).listen(port,'127.0.0.1');
