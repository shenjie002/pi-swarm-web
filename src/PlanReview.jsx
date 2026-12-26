import React from 'react';
import {Check, CircleAlert, ClipboardList, Play, Terminal, X} from 'lucide-react';
import './plan-review.css';

const states={
 pending:['等待审批','请在 Pi 终端选择启动、修改分工或取消。',Terminal,0],
 approved:['已批准，正在启动','Pi 已收到批准，正在准备蜂群。',Check,1],
 started:['已启动','Pi 已启动蜂群，下方工作台会同步执行情况。',Play,2],
 cancelled:['计划已取消','蜂群未启动。可以在 Pi 终端重新发起。',X,0],
 failed:['启动失败','未能启动蜂群，请检查 Pi 终端中的提示。',CircleAlert,1],
};
const roles={coordinator:'协调者',worker:'执行者',verifier:'验证者',monitor:'监控者'};
const workspaces={session:'当前会话',worktree:'独立工作树',shared:'共享工作区',folder:'独立目录',readonly:'只读检出',none:'无工作区'};

export function PlanReview({review}){
 const state=states[review.status];
 if(!state)return null;
 const [label,help,Icon,step]=state;
 const stopped=review.status==='cancelled'||review.status==='failed';
 return <section className="panel plan-review" data-status={review.status} aria-labelledby="plan-review-title">
  <div className="plan-review-head"><div><div className="eyebrow"><ClipboardList size={15}/> 蜂群计划</div><h2 id="plan-review-title">{review.goal}</h2></div><div className="plan-review-badge" key={review.status}><Icon size={16}/>{label}</div></div>
  <ol className="plan-review-steps" aria-label="计划启动进度" style={{'--plan-step':step}}>
   {['终端审批','准备蜂群','开始执行'].map((text,index)=><li key={text} data-step={index<step?'done':index===step&&!stopped?'current':'next'} aria-current={index===step&&!stopped?'step':undefined}><span>{index<step?<Check size={14}/>:index+1}</span>{text}</li>)}
  </ol>
  <p className="plan-review-note" role="status">{help}</p>
  <details className="plan-review-details" key={review.id} open={review.status==='pending'||undefined}>
   <summary>查看计划分工 · {review.members.length} 位成员{review.model&&<> · {review.model}</>}</summary>
   <ul>{review.members.map(member=><li key={member.id}><strong>@{member.id}</strong><small>{roles[member.role]??member.role}{member.workspace&&<> · {workspaces[member.workspace]??member.workspace}</>}</small><p>{member.brief}</p></li>)}</ul>
  </details>
 </section>;
}
