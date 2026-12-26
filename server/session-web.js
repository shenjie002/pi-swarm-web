import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {readFile,access} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {snapshot} from './watch.js';
import {startTailscaleServe} from './tailscale.js';

const defaultDist=fileURLToPath(new URL('../dist/',import.meta.url));
const staticFiles=new Set(['manifest.webmanifest','icon-192.png','icon-512.png']);
const mime={webmanifest:'application/manifest+json',png:'image/png',html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8'};

export async function startSessionWeb({cwd,getRun,getReview=()=>null,post,dist=defaultDist,mobileOrigin=process.env.PI_SWARM_WEB_ORIGIN,listenPort=process.env.PI_SWARM_WEB_PORT,tailscale=process.env.PI_SWARM_WEB_TAILSCALE==='1',serve=startTailscaleServe}){
 // A private HTTPS reverse proxy is optional; the backend always binds to loopback.
 const remote=new AbortController();
 let mobile,mobileStatus,mobileError;
 if(tailscale&&(mobileOrigin||listenPort))throw new Error('Do not combine automatic Tailscale Serve with a custom web origin or port.');
 if(mobileOrigin || listenPort){
  try{mobile=new URL(mobileOrigin);}catch{}
  if(!mobile||mobile.protocol!=='https:'||mobileOrigin!==mobile.origin||!/^\d{1,5}$/.test(listenPort??'')||Number(listenPort)<1024||Number(listenPort)>65535){
   throw new Error('Set PI_SWARM_WEB_ORIGIN to a private HTTPS origin and PI_SWARM_WEB_PORT to a fixed port (1024–65535).');
  }
 }
 await access(join(dist,'index.html'));
 const token=randomBytes(32).toString('hex');
 let port;
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  const localHost='127.0.0.1:'+port;
  if(req.headers.host!==localHost&&(!mobile||req.headers.host!==mobile.host))return json(403,{error:'此地址未配置为工作台入口。'});
  try{
   const path=new URL(req.url,'http://127.0.0.1').pathname;
   if(path.startsWith('/api/')){
    const supplied=req.headers.authorization;
    if(typeof supplied!=='string'||!/^Bearer [a-f0-9]{64}$/.test(supplied)||!timingSafeEqual(Buffer.from(supplied.slice(7)),Buffer.from(token)))return json(403,{error:'请从当前 Pi 会话重新打开工作台。'});
    const state=getRun();
    if(path==='/api/swarm'&&req.method==='GET'){
     const data=state?await snapshot(cwd,state.id):{run:null};
     return json(200,{configured:true,sessionWeb:true,canSend:!!state?.canSend,run:data.run,review:getReview(),runs:[],mobileOrigin:mobile?.origin,mobileStatus,mobileError});
    }
    if(path==='/api/swarm-message'&&req.method==='POST'){
     const origin=req.headers.host===localHost?'http://'+localHost:mobile.origin;
     if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return json(403,{error:'仅允许从工作台发送。'});
     let size=0;const chunks=[];
     for await(const chunk of req){size+=chunk.length;if(size>65536)return json(413,{error:'消息过长。'});chunks.push(chunk);}
     let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return json(400,{error:'无效消息。'});}
     if(typeof body?.run!=='string'||typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>8000||!(body.recipient===null||typeof body.recipient==='string'))return json(400,{error:'请检查收件人和消息内容。'});
     const current=getRun();
     if(!current?.canSend||current.id!==body.run)return json(409,{error:'这次蜂群运行已结束或已切换。'});
     try{return json(200,{seq:post(body.recipient,body.prompt.trim())});}catch(e){return json(409,{error:e.message});}
    }
    return json(404,{error:'接口不存在。'});
   }
   if(req.method!=='GET')return json(405,{error:'不支持此方法。'});
   const name=path.slice(1);
   const file=path==='/'?'index.html':(staticFiles.has(name)||/^\/assets\/[\w.-]+\.(js|css)$/.test(path))?name:null;
   if(!file)return json(404,{error:'页面不存在。'});
   let contents=await readFile(join(dist,file));
   if(file==='index.html')contents=contents.toString('utf8').replace('</head>','<meta name="pi-swarm-bridge" content="1"/></head>');
   res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)]});res.end(contents);
  }catch{if(!res.headersSent)json(500,{error:'读取蜂群或页面失败。'});else res.end();}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(mobile?Number(listenPort):0,'127.0.0.1',resolve);});
 port=server.address().port;
 if(tailscale){
  mobileStatus='starting';
  const unavailable=message=>{mobile=undefined;mobileStatus='error';mobileError=message;};
  Promise.resolve().then(()=>serve(port,{signal:remote.signal,onExit:()=>{
   if(!remote.signal.aborted)unavailable('Tailscale Serve 已退出，请关闭网页服务后再重新打开。');
  }})).then(origin=>{
   if(!remote.signal.aborted&&mobileStatus==='starting'){mobile=origin;mobileStatus='ready';}
  }).catch(error=>{
   if(!remote.signal.aborted)unavailable(error?.message||'Tailscale Serve 未启动。');
  });
 }
 return {url:'http://127.0.0.1:'+port+'/#workspace?session='+token,close(){remote.abort();server.close();server.closeAllConnections();}};
}
