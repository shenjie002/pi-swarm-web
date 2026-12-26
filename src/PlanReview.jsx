import React,{useState} from 'react';
import {Check, ClipboardList, Terminal, X} from 'lucide-react';
import './plan-review.css';

const choices=[['yes','是，仅允许这次'],['always','是，本次会话总是允许'],['no','否'],['reason','否，并说明原因']];
const roles={coordinator:'协调者',worker:'执行者',verifier:'验证者',monitor:'监控者'};
const workspaces={session:'当前会话',worktree:'独立工作树',shared:'共享工作区',folder:'独立目录',readonly:'只读检出',none:'无工作区'};

export function PlanReview({review,onDecision}){
 const [explaining,setExplaining]=useState(false),[reason,setReason]=useState('');
 const simulated=!!onDecision;
 return <section className="panel plan-review" aria-labelledby="plan-review-title">
  <div className="plan-review-head"><div><div className="eyebrow"><ClipboardList size={15}/> {simulated?'模拟审核 · PI SWARM':'PI 终端审核'}</div><h2 id="plan-review-title">允许启动此蜂群？</h2></div><div className="plan-review-badge"><Terminal size={16}/> 等待审核</div></div>
  <p className="plan-review-goal">{review.goal}</p>
  <details className="plan-review-details" open>
   <summary>查看计划分工 · {review.members.length} 位成员{review.model&&<> · {review.model}</>}</summary>
   <ul>{review.members.map(member=><li key={member.id}><strong>@{member.id}</strong><small>{roles[member.role]??member.role}{member.workspace&&<> · {workspaces[member.workspace]??member.workspace}</>}</small><p>{member.brief}</p></li>)}</ul>
  </details>
  {!simulated?<p className="plan-review-note">请在 Pi 终端处理审核。处理后此卡片会自动收起。</p>:explaining?
   <form className="review-reason" onSubmit={event=>{event.preventDefault();if(reason.trim())onDecision('reason',reason.trim());}}>
    <label htmlFor="review-reason">为什么拒绝？</label>
    <textarea id="review-reason" autoFocus required maxLength={1000} rows={3} value={reason} onChange={event=>setReason(event.target.value)}/>
    <div><button className="action" type="submit" disabled={!reason.trim()}>提交拒绝</button> <button className="action" type="button" onClick={()=>setExplaining(false)}>返回选项</button></div>
   </form>:
   <ol className="review-choices" aria-label="审核选项">{choices.map(([id,label],i)=><li key={id}><button type="button" onClick={()=>id==='reason'?setExplaining(true):onDecision(id)}><span aria-hidden="true">{i+1}.</span>{label}{i<2?<Check size={15}/>:<X size={15}/>}</button></li>)}</ol>}
 </section>;
}
