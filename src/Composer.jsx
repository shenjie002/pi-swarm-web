import React,{useEffect,useRef,useState} from 'react';
import {ArrowUp, AtSign, Command, Copy, Square, Terminal} from 'lucide-react';
import {sessionFetch} from './session.js';
import {getRecipients,terminalMessage} from './routing.js';

export function Composer({mode,enabled,sessionWeb,canSend,run,onInspect,onReplay,onRoute}){
 const [draft,setDraft]=useState(''),[entries,setEntries]=useState([]),[busy,setBusy]=useState(false),[recipientId,setRecipient]=useState(null),[copyStatus,setCopyStatus]=useState('');
 const recipients=getRecipients(run),recipient=recipients.slice(1).find(a=>a.id===recipientId)??recipients[0];
 const bridged=mode==='live'&&sessionWeb;
 const terminalOnly=mode==='live'&&!!run&&!bridged;
 const available=mode==='demo'||terminalOnly||enabled||(bridged&&!!run&&canSend);
 const input=useRef(null), log=useRef(null), pending=useRef(null), sent=useRef([]), cursor=useRef(0), savedDraft=useRef('');
 useEffect(()=>()=>pending.current?.abort(),[]);
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[entries]);
 const add=(kind,text)=>setEntries(prev=>[...prev,{kind,text}].slice(-60));
 async function submit(e){
  e.preventDefault();const prompt=draft.trim();if(!prompt||pending.current||!available)return;
  if(bridged){
   const ctrl=new AbortController();pending.current=ctrl;setBusy(true);setCopyStatus('');
   try{
    const response=await sessionFetch('/api/swarm-message',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({run:run.id,recipient:recipient.role==='coordinator'?null:recipient.id,prompt}),signal:ctrl.signal});
    const data=await response.json();if(!response.ok)throw new Error(data.error);
    setDraft(value=>value.trim()===prompt?'':value);sent.current.push(prompt);cursor.current=sent.current.length;savedDraft.current='';
    add('prompt',recipient.label+' · '+prompt);add('reply','已写入当前蜂群协作板 · #'+data.seq);
   }catch(err){if(err.name!=='AbortError')setCopyStatus(err.message||'发送失败。');}
   finally{pending.current=null;setBusy(false);}
   return;
  }
  if(terminalOnly){
   try{await navigator.clipboard.writeText(terminalMessage(recipient,prompt));setCopyStatus('已复制，粘贴到正在运行此蜂群的 Pi 会话发送。');}
   catch{setCopyStatus('无法复制，请手动复制下方指令。');}
   return;
  }
  setDraft('');sent.current.push(prompt);cursor.current=sent.current.length;savedDraft.current='';add('prompt',run?recipient.label+' · '+prompt:prompt);
  if(mode==='demo'){
   const [command,...args]=prompt.split(/\s+/);
   if(command==='/replay'){onReplay();add('reply','已重播蜂群演示。');}
   else if(command==='/agents')add('reply',run?.agents.map(a=>a.id+' · '+a.brief).join('\n')||'暂无 Agent');
   else if(command==='/agent'&&run?.agents.some(a=>a.id===args[0])){onInspect(args[0]);add('reply','已在页面中央放大显示 '+args[0]+'。');}
   else if(run){onRoute(recipient.id,prompt);add('reply',recipient.role==='coordinator'?'已交给总面板，模拟派发记录见协作消息。':'已模拟发送给 '+recipient.label+'，见协作消息。');}
   return;
  }
  const ctrl=new AbortController();pending.current=ctrl;setBusy(true);let reply='';add('reply','');
  const update=fragment=>{reply+=fragment;setEntries(prev=>[...prev.slice(0,-1),{kind:'reply',text:reply}]);};
  try{
   const response=await fetch('/api/pi-prompt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt}),signal:ctrl.signal});
   if(!response.ok)throw new Error((await response.json()).error);
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',done=false;
   const handle=line=>{if(!line)return;const event=JSON.parse(line);if(event.error)throw new Error(event.error);if(event.text)update(event.text);if(event.done)done=true;};
   while(true){const chunk=await reader.read();buffer+=decoder.decode(chunk.value,{stream:!chunk.done});const lines=buffer.split('\n');buffer=lines.pop();lines.forEach(handle);if(chunk.done){handle(buffer);break;}}
   if(!done)throw new Error('Pi 连接提前关闭。');
   if(!reply)update('Pi 已结束处理，没有返回文本。');
  }catch(err){ctrl.abort();update((reply?'\n\n':'')+(err.name==='AbortError'?'已停止。':err.message||'发送失败。'));}
  finally{pending.current=null;setBusy(false);}
 }
 function key(e){
  if(e.nativeEvent.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'&&!e.shiftKey&&!matchMedia('(pointer: coarse)').matches){e.preventDefault();e.currentTarget.form.requestSubmit();}
  if(e.key==='ArrowUp'&&!draft.includes('\n')&&e.currentTarget.selectionStart===0&&e.currentTarget.selectionEnd===0&&cursor.current>0){e.preventDefault();if(cursor.current===sent.current.length)savedDraft.current=draft;setDraft(sent.current[--cursor.current]);}
  if(e.key==='ArrowDown'&&cursor.current<sent.current.length&&!draft.includes('\n')){e.preventDefault();setDraft(sent.current[++cursor.current]??savedDraft.current);}
 }
 return <section className="console" aria-label="Pi 输入面板">
  <div className="section-title"><Terminal size={15}/> Pi 输入台<span>{mode==='demo'?'模拟交互':bridged?(canSend?'已连接当前 Pi 蜂群':'等待蜂群启动或已结束'):terminalOnly?'通过 Pi 终端转发':enabled?'独立 Pi 请求':'尚未启用'}</span></div>
  {entries.length>0&&<div className="console-log" ref={log} role="log" aria-label="Pi 输出">{entries.map(({kind,text},i)=><div key={i} className={kind}><span>{kind==='prompt'?'你':'Pi'}</span><p>{text||(busy?'正在等待 Pi 输出…':'')}</p></div>)}</div>}
  {run&&<div className="recipient-picker" role="group" aria-label="选择收件人"><AtSign size={15}/>{recipients.map((a,i)=><button key={a.id??'panel'} type="button" className={a.role} disabled={busy} aria-pressed={a===recipient} onClick={()=>{setRecipient(i?a.id:null);setCopyStatus('');input.current?.focus();}}>{a.label}</button>)}</div>}
  <form onSubmit={submit} className="composer">
   <Command size={17} className="prompt-icon"/>
   <textarea ref={input} aria-label="输入 Pi 提示词" rows={2} value={draft} maxLength={8000} onChange={e=>{setDraft(e.target.value);setCopyStatus('');cursor.current=sent.current.length;}} onKeyDown={key} disabled={!available} placeholder={run?'写给 '+recipient.label+'…':bridged?'蜂群运行后可发送':enabled?'输入要交给 Pi 的任务…':'在 .env.local 启用 SWARM_ENABLE_PI 后可发送'}/>
   {busy&&!bridged?<button type="button" className="send" aria-label="停止 Pi" onClick={()=>pending.current?.abort()}><Square size={15}/></button>:<button type="submit" className="send" aria-label={terminalOnly?'复制发往 Pi 终端的指令':'发送提示词'} disabled={busy||!available||!draft.trim()}>{terminalOnly?<Copy size={16}/>:<ArrowUp size={19}/>} </button>}
   <div className="composer-hint"><span className="touch-hint">回车换行，点右侧按钮{terminalOnly?'复制':'发送'}</span><span><kbd>Enter</kbd> {terminalOnly?'复制转发指令':'发送'} <kbd>Shift Enter</kbd> 换行</span><span><kbd>↑ / ↓</kbd> 历史输入</span></div>
  </form>
  {bridged&&copyStatus&&<p className="routing-note" role="alert">{copyStatus}</p>}
  {terminalOnly&&<p className="routing-note" role="status">{copyStatus||'网页无法直接接入正在运行的蜂群。复制指令后，在对应的 Pi 终端发送。'}</p>}
  {terminalOnly&&copyStatus.startsWith('无法复制')&&<pre className="routing-note">{terminalMessage(recipient,draft.trim())}</pre>}
 </section>;
}
