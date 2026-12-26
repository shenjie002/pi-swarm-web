import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity, ArrowLeft, ArrowRight, Expand, CirclePlay, GitBranch, Hexagon, LayoutGrid, MessageSquare, Radio, Terminal, Users} from 'lucide-react';
import {demo,sequence} from './demo.js';
import {routeDemo} from './routing.js';
import {sessionWeb,sessionFetch} from './session.js';
import {Home} from './Home.jsx';
import {AgentDialog} from './AgentDialog.jsx';
import {Composer} from './Composer.jsx';
import {PlanReview} from './PlanReview.jsx';
import {MobileConnection} from './MobileConnection.jsx';
import {Signals,Starfield,LEG_SECONDS,FLIGHT_LIFETIME} from './Signals.jsx';
import './style.css';

const roles={coordinator:'协调者',worker:'执行者',verifier:'验证者'};
const states={running:'运行中',waiting:'等待中',idle:'空闲',done:'已完成',stopped:'已停止',failed:'失败',unknown:'暂无状态',spawning:'启动中',working:'运行中'};
const colors={coordinator:'#c39bff',worker:'#65dbff',verifier:'#72f8b9'};
const label=a=>roles[a.role]??a.role;
const time=ts=>new Date(ts).toLocaleTimeString('zh-CN',{hour12:false});

const demoReview={id:demo.id,goal:demo.goal,members:demo.agents.map(member=>({...member,workspace:member.role==='coordinator'?'session':member.role==='verifier'?'readonly':'worktree'}))};

function Workspace(){
 const [mode,setMode]=useState(sessionWeb?'live':'demo'),[sample,setSample]=useState(demo),[live,setLive]=useState(null),[runId,setRunId]=useState(''),[error,setError]=useState(''),[focus,setFocus]=useState(''),[replay,setReplay]=useState(0),[flights,setFlights]=useState([]),[paths,setPaths]=useState([]);
 const [demoStatus,setDemoStatus]=useState('pending');
 const [demoAlwaysAllow,setDemoAlwaysAllow]=useState(false);
 const [demoNotice,setDemoNotice]=useState('');
 const stage=useRef(null),board=useRef(null),cards=useRef(new Map()),latest=useRef(null),flightId=useRef(0);
 const run=mode==='demo'?(demoStatus==='started'?sample:null):live?.run;
 useEffect(()=>{if(mode!=='demo'||demoStatus!=='approved')return;const timer=setTimeout(()=>setDemoStatus('started'),850);return()=>clearTimeout(timer);},[mode,demoStatus,replay]);
 useEffect(()=>{if(mode!=='demo'||demoStatus!=='started')return;let i=0;const timer=setInterval(()=>{const next=sequence[i];if(!next){clearInterval(timer);return;}const [from,to,text,kind,type,body]=next;const step=++i;setSample(prev=>{const seq=(prev.posts.at(-1)?.seq??0)+1;return {...prev,posts:[...prev.posts,{seq,from,to,text,kind,ts:Date.now()}],agents:prev.agents.map(a=>a.id===from?{...a,events:[...a.events,{id:String(seq),title:type==='output'?'测试输出':type==='tool'?'工具调用':'Agent',type,body}]}:a),outcome:step===sequence.length?'success':''};});},1050);return()=>clearInterval(timer);},[mode,replay,demoStatus]);
 useEffect(()=>{if(mode!=='live')return;let active=true,timer;const ctrl=new AbortController();async function refresh(){try{const res=await sessionFetch('/api/swarm'+(runId?'?run='+encodeURIComponent(runId):''),{signal:ctrl.signal});const data=await res.json();if(!res.ok)throw new Error(data.error);if(active){setLive(data);setError('');}}catch(e){if(active)setError(e.message||'无法连接本地读取服务');}finally{if(active)timer=setTimeout(refresh,1000);}}refresh();return()=>{active=false;ctrl.abort();clearTimeout(timer);};},[mode,runId]);
 const active=run?.agents.find(a=>a.id===focus);
 useEffect(()=>{const key=mode+':'+(run?.id??'')+':'+replay;const seq=run?.posts.at(-1)?.seq??0;
  if(latest.current?.key!==key||seq<latest.current.seq){latest.current={key,seq};setFlights([]);return;}
  const fresh=run?.posts.filter(p=>p.seq>latest.current.seq).slice(-3)??[];latest.current.seq=seq;
  if(fresh.length){const now=performance.now();const next=fresh.map(post=>({post,id:++flightId.current,expires:now+FLIGHT_LIFETIME}));setFlights(prev=>[...prev,...next].slice(-12));}
 },[mode,run,replay]);
 useEffect(()=>{
  if(!flights.length)return;
  const timer=setTimeout(()=>setFlights(prev=>prev.filter(f=>f.expires>performance.now())),Math.max(1,Math.ceil(flights[0].expires-performance.now())));
  return()=>clearTimeout(timer);
 },[flights]);
 useLayoutEffect(()=>{
  if(!flights.length||!board.current){setPaths([]);return;}
  function measure(){const frame=stage.current.getBoundingClientRect();const point=node=>{const r=node?.getBoundingClientRect();return r?{x:r.left+r.width/2-frame.left,y:r.top+Math.min(25,r.height/2)-frame.top}:null;};const center=point(board.current);if(!center)return;
   setPaths(flights.map(({post,id})=>{const source=point(cards.current.get(post.from));const role=cards.current.get(post.from)?.dataset.role;
    return {id,legs:[...(source?[{a:source,b:center,delay:0,color:colors[role]??colors.coordinator}]:[]),...post.to.flatMap(member=>{const b=point(cards.current.get(member));return b?[{a:center,b,delay:source?LEG_SECONDS:0,color:colors[cards.current.get(member)?.dataset.role]??colors.worker}]:[];})]};
   }));
  }
  measure();const observer=new ResizeObserver(measure);observer.observe(stage.current);window.addEventListener('resize',measure);return()=>{observer.disconnect();window.removeEventListener('resize',measure);};
 },[flights]);
 const startReplay=()=>{setDemoStatus(demoAlwaysAllow?'approved':'pending');setSample(demo);setFocus('');setReplay(n=>n+1);};
 const decideDemo=(choice,reason)=>{
  if(choice==='always')setDemoAlwaysAllow(true);
  setDemoStatus(choice==='yes'||choice==='always'?'approved':'cancelled');
  setDemoNotice(choice==='reason'?`已拒绝：${reason}`:'已拒绝，模拟蜂群未启动。');
 };
 const changeMode=value=>{if(value===mode)return;startReplay();setMode(value);setRunId('');setLive(null);setError('');};
 const sendDemo=(recipient,prompt)=>setSample(prev=>{
  const now=Date.now(),last=prev.posts.at(-1)?.seq??0;
  const messages=routeDemo(prev,recipient,prompt).map(([from,to,text,kind],i)=>({from,to,text,kind,ts:now,seq:last+i+1}));
  return {...prev,posts:[...prev.posts,...messages],agents:prev.agents.map(a=>({...a,events:[...a.events,...messages.filter(p=>p.to.includes(a.id)).map(p=>({id:'inbox:'+p.seq,title:p.kind,body:p.text,type:'message'}))]}))};
 });
 return <div className="app">
  <header><div className="brand"><span className="logo"><Hexagon size={23}/></span><div><strong>Pi Swarm</strong><small>蜂群控制台</small></div></div><div className="workspace-nav"><a className="workspace-home" href="#home"><ArrowLeft size={14}/> 首页</a><nav aria-label="数据来源"><button aria-pressed={mode==='demo'} className={mode==='demo'?'selected':''} onClick={()=>changeMode('demo')}>演示</button><button aria-pressed={mode==='live'} className={mode==='live'?'selected':''} onClick={()=>changeMode('live')}>本地运行</button></nav></div></header>
  <main ref={stage}>
   <section className="intro"><div><div className="eyebrow"><Activity size={14}/> SWARM WORKSPACE</div><h1>蜂群总览</h1><p>在同一面板向 Pi 提问、追踪协作与查看 Agent 记录。</p></div>{mode==='demo'?<button className="action" onClick={startReplay}><CirclePlay size={17}/> 重播演示</button>:<select aria-label="选择蜂群运行" disabled={sessionWeb} value={runId} onChange={e=>{setRunId(e.target.value);setFocus('');}}><option value="">{sessionWeb?'当前 Pi 会话':'最近一次运行'}</option>{live?.runs?.map(r=><option key={r.id} value={r.id}>{r.id}</option>)}</select>}</section>
   {sessionWeb&&mode==='live'&&<MobileConnection connected={!!live&&!error} origin={live?.mobileOrigin} error={error} mobileStatus={live?.mobileStatus} mobileError={live?.mobileError}/>}
   {mode==='demo'&&demoStatus==='pending'&&<PlanReview key={replay} review={demoReview} onDecision={decideDemo}/>}
   {mode==='demo'&&demoStatus==='approved'&&<p className="review-feedback" role="status">{demoAlwaysAllow?'本次演示会话已允许 · ':''}正在启动模拟蜂群…</p>}
   {mode==='demo'&&demoStatus==='cancelled'&&<p className="review-feedback" role="status">{demoNotice}</p>}
   {sessionWeb&&mode==='live'&&!error&&live?.review?.status==='pending'&&<PlanReview review={live.review}/>}
   {(mode!=='demo'||run)&&<>
   <section className="panel overview" ref={board}>
    <Starfield/>
    <div className="overview-content">
     <div className="overview-head"><div><div className="eyebrow"><i className="status-dot"/>{mode==='demo'?'演示运行':'本地运行'}{run?' · '+run.id:''}</div><h2>{run?.goal??(error?'连接失败':!live?'正在连接':live.configured?'尚无蜂群运行':'尚未配置项目目录')}</h2></div>{run&&<div className="badge"><Radio size={14}/>{run.outcome?'已结束 · '+run.outcome:mode==='demo'?'演示中':'本地观察'}</div>}</div>
     {run?<div className="facts"><span><Users size={15}/>{run.agents.length} 个 Agent</span><span><MessageSquare size={15}/>{run.posts.length} 条近期消息</span>{run.branch&&<span><GitBranch size={15}/>{run.branch}</span>}</div>:<p className="muted overview-note">{error||(!live?'正在读取本地状态…':live.configured?'蜂群启动后，协作记录会显示在这里。':'在 .env.local 设置 SWARM_PROJECT，然后重启 Vite。')}</p>}
     {run&&<><div className="section-title feed-title"><MessageSquare size={15}/> 协作消息</div><div className="feed" role="log">{run.posts.length?[...run.posts].reverse().map(p=><article key={p.seq} className={flights.at(-1)?.post.seq===p.seq?'highlight':''}><b>{p.from}</b><ArrowRight size={13}/><strong>{p.to.join('、')||'全队'}</strong><p>{p.text}</p><time>{time(p.ts)}</time></article>):<p className="muted">等待第一条协作消息…</p>}</div></>}
     <Composer key={mode+':'+(run?.id??'')} mode={mode} enabled={live?.piEnabled} sessionWeb={sessionWeb} canSend={!error&&live?.canSend} run={run} onInspect={setFocus} onReplay={startReplay} onRoute={sendDemo}/>
    </div>
   </section>
   {run&&<><div className="section-title agents-title"><LayoutGrid size={17}/> Agent 面板<span>点击卡片放大查看</span></div><div className="agents">{run.agents.map(a=><article key={a.id} className={'panel agent '+a.role}>
    <button ref={node=>{if(node)cards.current.set(a.id,node);else cards.current.delete(a.id);}} data-role={a.role} type="button" className="agent-trigger" aria-haspopup="dialog" onClick={()=>setFocus(a.id)}>
     <div className="agent-top"><span className="agent-icon"><Terminal size={17}/></span><span className="state">{states[a.state]??a.state}</span><Expand size={15} className="agent-expand"/></div><h3>{a.id}</h3><small>{label(a)}</small><p>{a.brief}</p><div className="preview"><span>{a.events.at(-1)?.title??'最近活动'}</span><code>{a.events.at(-1)?.body??'暂无会话记录'}</code></div>
    </button>
   </article>)}</div></>}
   {active&&<AgentDialog key={active.id} agent={active} role={label(active)} state={states[active.state]??active.state} color="var(--accent)" mode={mode} getSource={()=>cards.current.get(active.id)} onClose={()=>setFocus('')}/>}
   {error&&run&&<p role="alert" className="error">{error} · 当前显示上次成功读取的数据。</p>}
   {paths.map(({id,legs})=><Signals key={id} paths={legs}/>)}
   </>}
  </main><footer>PI SWARM WEB <span>本地工作台 · {mode==='demo'?'模拟数据':sessionWeb?'当前 Pi 会话':live?.piEnabled?'观察 + 独立 Pi 请求':'只读观察'}</span></footer>
 </div>;
}
function App(){
 const [workspace,setWorkspace]=useState(()=>location.hash.split('?')[0]==='#workspace');
 useEffect(()=>{
  const sync=()=>{setWorkspace(location.hash.split('?')[0]==='#workspace');window.scrollTo(0,0);};
  window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);
 },[]);
 return workspace?<Workspace/>:<Home/>;
}
createRoot(document.getElementById('root')).render(<App/>);
