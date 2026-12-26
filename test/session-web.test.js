import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {createServer} from 'node:net';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startSessionWeb} from '../server/session-web.js';

const mobileOrigin='https://swarm.example.test';
const availablePort=async()=>{
 const server=createServer();
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
 return String(port);
};

async function fixture(t,config){
 const root=await mkdtemp(join(tmpdir(),'swarm-web-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const run=join(root,'.pi','swarms','run1');
 await mkdir(run,{recursive:true});
 await writeFile(join(run,'plan.json'),JSON.stringify({goal:'Test run',members:[]}));
 await writeFile(join(root,'index.html'),'<html><head></head><body></body></html>');
 await writeFile(join(root,'manifest.webmanifest'),'{}');
 const posted=[];
 const web=await startSessionWeb({cwd:root,dist:root,getRun:()=>({id:'run1',canSend:true}),post:(...args)=>posted.push(args),...config});
 t.after(()=>web.close());
 const url=new URL(web.url), token=new URLSearchParams(url.hash.split('?')[1]).get('session');
 const send=(path,{headers={},body}={})=>new Promise((resolve,reject)=>{
  const req=request(new URL(path,url),{headers,method:body?'POST':'GET'},res=>{
   let data='';res.setEncoding('utf8');res.on('data',chunk=>data+=chunk);res.on('end',()=>resolve({status:res.statusCode,data,headers:res.headers}));
  });
  req.on('error',reject);req.end(body&&JSON.stringify(body));
 });
 return {send,url,token,posted,web};
}

test('default bridge keeps the loopback host and authenticates the API',async t=>{
 const {send,token,url}=await fixture(t,{mobileOrigin:'',listenPort:''});
 assert.equal(url.hostname,'127.0.0.1');
 assert.equal((await send('/',{headers:{Host:'swarm.example.test'}})).status,403);
 assert.match((await send('/')).data,/name="pi-swarm-bridge"/);
 assert.equal((await send('/manifest.webmanifest')).headers['content-type'],'application/manifest+json');
 assert.equal((await send('/api/swarm')).status,403);
 const result=await send('/api/swarm',{headers:{Authorization:'Bearer '+token}});
 assert.equal(result.status,200);
 assert.equal(JSON.parse(result.data).run.goal,'Test run');
 assert.equal(JSON.parse(result.data).mobileOrigin,undefined);
});

test('private HTTPS entry reads and posts to the same Pi session',async t=>{
 const {send,url,token,posted}=await fixture(t,{mobileOrigin,listenPort:await availablePort()});
 const Host=new URL(mobileOrigin).host;
 assert.equal((await send('/api/swarm',{headers:{Host}})).status,403);
 const auth={Host,Authorization:'Bearer '+token};
 const status=await send('/api/swarm',{headers:auth});
 assert.equal(status.status,200);
 assert.equal(JSON.parse(status.data).mobileOrigin,mobileOrigin);
 const body={run:'run1',recipient:'worker-1',prompt:' hi '};
 const post=(Origin,message=body)=>send('/api/swarm-message',{headers:{...auth,Origin,'Content-Type':'application/json'},body:message});
 assert.equal((await post(url.origin)).status,403);
 assert.equal((await post(mobileOrigin,{...body,run:'old'})).status,409);
 assert.equal((await post(mobileOrigin)).status,200);
 assert.deepEqual(posted,[['worker-1','hi']]);
});

test('mobile entry requires a canonical HTTPS origin and a fixed unprivileged port',async()=>{
 for(const [origin,port] of [['http://example.test','5188'],['https://example.test/path','5188'],[mobileOrigin,''],['','5188'],[mobileOrigin,'0']]){
  await assert.rejects(startSessionWeb({mobileOrigin:origin,listenPort:port}),/PI_SWARM_WEB_ORIGIN/);
 }
});

test('automatic Serve publishes an origin and revokes it on unexpected exit',async t=>{
 let serveOptions;
 const {send,token,url}=await fixture(t,{mobileOrigin:'',listenPort:'',tailscale:true,serve:async(port,options)=>{
  assert.ok(port>0);serveOptions=options;return new URL(mobileOrigin);
 }});
 const auth={Authorization:'Bearer '+token};
 const status=JSON.parse((await send('/api/swarm',{headers:auth})).data);
 assert.equal(status.mobileOrigin,mobileOrigin);
 assert.equal(status.mobileStatus,'ready');
 const Host=new URL(mobileOrigin).host;
 const body={run:'run1',recipient:null,prompt:'hi'};
 assert.equal((await send('/api/swarm-message',{headers:{...auth,Host,Origin:mobileOrigin,'Content-Type':'application/json'},body})).status,200);
 assert.notEqual(url.host,Host);
 serveOptions.onExit();
 assert.equal((await send('/api/swarm',{headers:{...auth,Host}})).status,403);
 assert.equal(JSON.parse((await send('/api/swarm',{headers:auth})).data).mobileStatus,'error');
});

test('Serve failure leaves the local workspace available and closing aborts Serve',async t=>{
 let signal;
 const {send,token,web}=await fixture(t,{mobileOrigin:'',listenPort:'',tailscale:true,serve:async(_port,options)=>{
  signal=options.signal;throw new Error('Serve unavailable');
 }});
 const result=await send('/api/swarm',{headers:{Authorization:'Bearer '+token}});
 assert.equal(result.status,200);
 assert.equal(JSON.parse(result.data).mobileError,'Serve unavailable');
 web.close();
 assert.equal(signal.aborted,true);
});


test('plan review is visible before any run and has no web approval endpoint',async t=>{
 const review={id:'plan1',revision:'plan1-r1',goal:'Test approval',status:'pending',members:[]};
 const {send,token}=await fixture(t,{getRun:()=>null,getReview:()=>review,mobileOrigin:'',listenPort:'',tailscale:false});
 assert.equal((await send('/api/swarm')).status,403);
 const headers={Authorization:'Bearer '+token};
 const read=async()=>JSON.parse((await send('/api/swarm',{headers})).data);
 const result=await read();
 assert.deepEqual(result.review,review);
 assert.equal(result.run,null);
 assert.equal(result.canSend,false);
 assert.equal((await send('/api/swarm-approve',{headers,body:{id:review.id}})).status,404);
 review.status='cancelled';
 assert.equal((await read()).review.status,'cancelled');
});
