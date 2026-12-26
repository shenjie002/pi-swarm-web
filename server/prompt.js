import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { homedir } from 'node:os';

export function promptPlugin(project, enabled, model) {
 const cwd=resolve((project||'.').replace(/^~(?=\/)/,homedir()));
 let active=false;
 function fail(res,status,error){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error}));}
 const install=server=>{
 server.middlewares.use('/api/pi-prompt',async(req,res)=>{
  const host=req.headers.host||'';
  if(req.method!=='POST'||!/^127\.0\.0\.1(?::\d+)?$/.test(host)||req.headers.origin!=='http://'+host||req.headers['sec-fetch-site']!=='same-origin'||req.headers['content-type']!=='application/json')return fail(res,403,'仅允许从本机工作台发送。');
  if(!project||!enabled)return fail(res,403,'当前未启用 Pi 输入。');
  let message;
  try{
   let size=0;const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>65536){fail(res,413,'提示词过长。');return;}chunks.push(chunk);}
   message=JSON.parse(Buffer.concat(chunks).toString()).prompt;
  }catch{return fail(res,400,'无效的请求。');}
  if(typeof message!=='string'||!message.trim()||message.length>8000)return fail(res,400,'请输入不超过 8000 字符的提示词。');
  if(message.trimStart().startsWith('/'))return fail(res,400,'本地输入台只接受自然语言；/swarm 等扩展命令仍在 Pi 终端运行。');
  if(active)return fail(res,409,'已有 Pi 请求正在运行。');
  active=true;
  let root;
  try{root=await realpath(cwd);}catch{active=false;return fail(res,500,'无法访问 SWARM_PROJECT。');}
  if(res.destroyed){active=false;return;}
  const args=['--mode','rpc','--no-session','--no-extensions','--no-tools','--no-skills','--no-prompt-templates','--no-context-files'];
  if(model)args.push('--model',model);
  const child=spawn('pi',args,{cwd:root,stdio:['pipe','pipe','ignore']});
  const lines=createInterface({input:child.stdout});
  res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.flushHeaders();
  let ended=false,lastError='';
  const send=data=>{if(!res.destroyed)res.write(JSON.stringify(data)+'\n');};
  const terminate=()=>{if(child.exitCode!==null||child.signalCode!==null||!child.pid)return;child.kill();const force=setTimeout(()=>child.kill('SIGKILL'),2500);force.unref();child.once('exit',()=>clearTimeout(force));};
  const finish=error=>{if(ended)return;ended=true;clearTimeout(timer);if(!res.destroyed){send(error?{error}:{done:true});res.end();}terminate();};
  const timer=setTimeout(()=>finish('Pi 请求超时。'),180000);
  res.on('close',()=>finish());
  child.once('error',()=>finish('无法启动 Pi，请确认 pi 在 PATH 中。'));
  child.once('close',()=>{active=false;finish(lastError||'Pi 提前退出，请检查本机账号与模型配置。');});
  child.stdin.on('error',()=>finish('无法向 Pi 写入提示词。'));
  lines.on('line',line=>{
   if(ended)return;
   let event;try{event=JSON.parse(line);}catch{return;}
   if(event.type==='response'&&event.id==='web-prompt'){
    if(!event.success)finish(event.error||'Pi 拒绝了该提示词。');
    else if(event.data?.disposition==='handled')finish();
   }
   if(event.type==='message_update'&&event.assistantMessageEvent?.type==='text_delta')send({text:event.assistantMessageEvent.delta});
   if(event.type==='message_end'&&event.message?.role==='assistant')lastError=event.message.stopReason==='error'?(event.message.errorMessage||'Pi 模型返回错误。'):'';
   if(event.type==='agent_settled')finish(lastError);
  });
  child.stdin.write(JSON.stringify({id:'web-prompt',type:'prompt',message})+'\n');
 })
 };;
 return {name:'swarm-local-pi',configureServer:install,configurePreviewServer:install};
}
