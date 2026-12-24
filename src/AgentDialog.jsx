import React, {useLayoutEffect,useRef} from 'react';
import {Terminal,X} from 'lucide-react';

export function AgentDialog({agent,role,state,color,mode,getSource,onClose}){
 const dialog=useRef(null),panel=useRef(null),motion=useRef(null),closing=useRef(false),outside=useRef(false);

 function transformToCard(){
  const from=getSource()?.getBoundingClientRect(),to=dialog.current.getBoundingClientRect();
  if(!from?.width||!from.height||!to.width||!to.height)return 'scale(.85)';
  return 'translate('+((from.left+from.width/2)-(to.left+to.width/2))+'px,'+((from.top+from.height/2)-(to.top+to.height/2))+'px) scale('+Math.min(.95,from.width/to.width)+','+Math.min(.95,from.height/to.height)+')';
 }
 function reduceMotion(){return window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
 useLayoutEffect(()=>{
  const node=dialog.current;
  const previous=document.activeElement;
  node.showModal();
  if(!reduceMotion())motion.current=panel.current.animate([
   {transform:transformToCard(),opacity:.45},{transform:'none',opacity:1}
  ],{duration:320,easing:'cubic-bezier(.18,.8,.25,1)'});
  return ()=>{motion.current?.cancel();node.close();if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);

 function dismiss(){
  if(closing.current)return;
  closing.current=true;
  if(reduceMotion()){onClose();return;}
  const current=getComputedStyle(panel.current);
  const start={transform:current.transform,opacity:current.opacity};
  motion.current?.cancel();
  dialog.current.dataset.closing='';
  motion.current=panel.current.animate([start,{transform:transformToCard(),opacity:0}],{
   duration:230,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'
  });
  motion.current.onfinish=onClose;
 }
 return <dialog ref={dialog} className="agent-dialog" id="agent-dialog" aria-labelledby="agent-dialog-title"
  onCancel={e=>{e.preventDefault();dismiss();}}
  onPointerDown={e=>{outside.current=e.target===e.currentTarget;}}
  onClick={e=>{if(outside.current&&e.target===e.currentTarget)dismiss();outside.current=false;}}>
  <article ref={panel} className="panel agent-dialog-panel" style={{'--agent-glow':color}}>
   <div className="agent-dialog-header"><div><div className="eyebrow"><Terminal size={15}/>{role}</div><h2 id="agent-dialog-title">{agent.id}</h2></div><div className="agent-dialog-actions"><span className="state">{state}</span><button className="icon agent-dialog-close" aria-label="关闭 Agent 面板" onClick={dismiss}><X size={18}/></button></div></div>
   <p className="muted agent-brief">{agent.brief}</p>
   <div className="section-title"><Terminal size={15}/> 运行记录<span>{agent.events.length} 条</span></div>
   <div className="trace" role="log" tabIndex={0}>{agent.events.length?agent.events.map(e=><article key={e.id} className={e.type}><b>{e.title}</b><pre>{e.body}</pre></article>):<p className="muted">{agent.role==='coordinator'&&mode==='live'?'这里只读取子 Agent 会话，协调者记录请在对应的 Pi 会话查看。':'尚无已写入会话的记录。'}</p>}</div>
  </article>
 </dialog>;
}
