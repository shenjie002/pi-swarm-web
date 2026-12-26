import {execFile,spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {setTimeout as delay} from 'node:timers/promises';

const exec=promisify(execFile);
const port=8443;
const app='/Applications/Tailscale.app/Contents/MacOS/Tailscale';
const guard=fileURLToPath(new URL('./tailscale-guard.js',import.meta.url));

const hasPort=key=>key.endsWith(':'+port);
function occupied(config){
 return !!(config?.TCP?.[port] || Object.keys(config?.Web??{}).some(hasPort) ||
  Object.entries(config?.AllowFunnel??{}).some(([key,value])=>value&&hasPort(key)));
}

export async function startTailscaleServe(localPort,{signal,onExit=()=>{},binary=process.platform==='darwin'&&existsSync(app)?app:'tailscale'}={}){
 const read=async(...args)=>JSON.parse((await exec(binary,args,{signal,timeout:4000,maxBuffer:1024*1024,windowsHide:true})).stdout);
 let node,config;
 try{
  node=await read('status','--json','--peers=false');
 }catch(e){
  if(e.code==='ENOENT')throw new Error('未找到 Tailscale CLI。请在电脑上安装 Tailscale，并确保 tailscale 命令可用。');
  throw new Error('无法读取 Tailscale 状态。请确认电脑上的 Tailscale 正在运行。');
 }
 const host=node?.Self?.DNSName?.replace(/\.$/,'');
 if(node?.BackendState!=='Running'||!/^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.){2,}ts\.net$/i.test(host??'')){
  throw new Error('Tailscale 尚未连接，或没有可用的设备域名。请登录并启用 MagicDNS。');
 }
 const serveStatus=()=>read('serve','status','--json');
 try{ config=await serveStatus(); }catch{ throw new Error('无法读取 Tailscale Serve 配置。请检查 Tailscale 版本和当前用户权限。'); }
 if(occupied(config)||Object.values(config?.Foreground??{}).some(occupied)){
  throw new Error('Tailscale HTTPS 端口 8443 已被占用；现有入口未修改。');
 }
 signal?.throwIfAborted();
 const target='http://127.0.0.1:'+localPort;
 const authority=host.toLowerCase()+':'+port;
 // The guard also stops the foreground CLI on EOF if Pi exits unexpectedly.
 const child=spawn(process.execPath,[guard,binary,`--https=${port}`,target],{stdio:['pipe','ignore','ignore'],windowsHide:true});
 let exited=false,ready=false,stopping=false;
 const stop=()=>{stopping=true;child.stdin.destroy();};
 const exitedHandler=()=>{if(exited)return;exited=true;if(ready&&!stopping)onExit();};
 child.stdin.on('error',()=>{});
 child.once('error',exitedHandler);
 child.once('exit',exitedHandler);
 signal?.addEventListener('abort',stop,{once:true});
 try{
  const deadline=Date.now()+10000;
  while(!exited&&Date.now()<deadline){
   signal?.throwIfAborted();
   const current=await serveStatus();
   const active=Object.values(current?.Foreground??{}).filter(occupied);
   if(occupied(current)||active.length>1)throw new Error('Tailscale HTTPS 端口 8443 冲突；已取消本次接入。');
   const route=active[0];
   if(!exited&&route?.TCP?.[port]?.HTTPS===true&&route?.Web?.[authority]?.Handlers?.['/']?.Proxy===target&&
    !Object.entries(route?.AllowFunnel??{}).some(([key,value])=>value&&hasPort(key))){
    ready=true;
    return new URL('https://'+authority);
   }
   await delay(250,undefined,{signal});
  }
  throw new Error('Tailscale Serve 未启动。请检查 tailnet 是否启用了 HTTPS 证书，以及当前用户是否有 Serve 权限。');
 }finally{
  if(!ready){signal?.removeEventListener('abort',stop);stop();}
 }
}
