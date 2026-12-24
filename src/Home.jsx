import React,{useRef,useState} from 'react';
import {ArrowDownRight,ArrowRight,Hexagon,Radio} from 'lucide-react';
import './home.css';

const radius=30;
const spacing=33;
const cells=Array.from({length:13},(_,i)=>i-6).flatMap(q=>Array.from({length:13},(_,i)=>i-6).flatMap(r=>{
 const x=Math.sqrt(3)*spacing*(q+r/2),y=1.5*spacing*r;
 const edge=(x/301)**2+(y/235)**2;
 const seed=((q*41+r*67+950)%29)/29;
 if(edge>1.04+seed*.36)return [];
 return [{x,y,edge,seed,key:q+':'+r}];
}));
const hex=(x,y,r)=>Array.from({length:6},(_,i)=>{
 const angle=(i*60-90)*Math.PI/180;
 return (x+Math.cos(angle)*r).toFixed(2)+','+(y+Math.sin(angle)*r).toFixed(2);
}).join(' ');
const viewBox='-380 -320 760 640';

export function Home(){
 const svg=useRef(null);
 const [point,setPoint]=useState(null);
 function move(event){
  if(event.pointerType==='touch')return;
  const matrix=svg.current.getScreenCTM();
  if(matrix){const {x,y}=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());setPoint({x,y});}
 }
 return <div className="hive-home">
  <header className="hive-header"><div className="hive-brand"><Hexagon size={25}/><strong>Pi Swarm</strong></div><span className="hive-header-label">蜂群工作台</span></header>
  <main className="hive-hero">
   <div className="hive-copy">
    <div className="hive-kicker"><Radio size={14}/> SWARM WORKSPACE</div>
    <h1>蜂群<span>控制台</span></h1>
    <p>给蜂群一个目标，观察 Agent 如何分工、交接和验证。</p>
    <a className="hive-enter" href="#workspace">进入工作台 <ArrowRight size={19}/></a>
   </div>
   <figure className="hive-figure">
    <a href="#workspace" className="hive-graphic" aria-label="点击蜂巢进入工作台" onPointerMove={move} onPointerLeave={()=>setPoint(null)}>
     <svg ref={svg} className="hive-svg" viewBox={viewBox} aria-hidden="true">
      <defs>
       <radialGradient id="hive-halo"><stop stopColor="#93491b" stopOpacity=".46"/><stop offset="1" stopColor="#5e300e" stopOpacity="0"/></radialGradient>
       <linearGradient id="hive-wall" x2=".26" y2="1"><stop stopColor="#ac7944"/><stop offset=".48" stopColor="#513722"/><stop offset="1" stopColor="#26180f"/></linearGradient>
       <radialGradient id="hive-well" cx=".48" cy=".75" r=".65"><stop stopColor="#6a3419"/><stop offset="1" stopColor="#1a120f"/></radialGradient>
       <radialGradient id="hive-lit" cx=".5" cy=".65" r=".73"><stop stopColor="#ffd386"/><stop offset=".5" stopColor="#e68a35"/><stop offset="1" stopColor="#513019"/></radialGradient>
      </defs>
      <ellipse cx="0" cy="0" rx="350" ry="285" fill="url(#hive-halo)"/>
      {[0,1,2,3,4,5,6].map(i=><ellipse key={i} className="hive-contour" cx="0" cy="10" rx={338-i*8} ry={263-i*7} transform={`rotate(${-14+i*4})`}/>)}
      {cells.map(({x,y,key,edge,seed})=>{
       const distance=point?Math.hypot(x-point.x,y-point.y):Infinity;
       const glow=Math.pow(Math.max(0,1-distance/121),1.65);
       return <g key={key} opacity={Math.max(.4,1-edge*.38+seed*.11)}>
        <polygon points={hex(x,y,radius+1)} fill="url(#hive-wall)" stroke="#936137" strokeWidth=".7"/>
        <polygon points={hex(x,y+1,radius-4)} fill="url(#hive-well)" stroke="#26160e" strokeWidth="1"/>
        <polyline points={hex(x,y,radius+1).split(' ').slice(0,3).join(' ')} fill="none" stroke="#d1a06b" strokeOpacity={.15+seed*.3}/>
        <polygon className="hive-lit" points={hex(x,y,radius-1)} fill="url(#hive-lit)" stroke="#ffd38c" strokeWidth="1.5" style={{opacity:glow+(1-glow)*Math.max(0,.33-edge*.4)*seed}}/>
       </g>;
      })}
     </svg>
    </a>
    <figcaption><ArrowDownRight size={13}/><span className="pointer-note">滑过蜂巢，点亮附近巢格</span><span className="touch-hint">轻点蜂巢，进入工作台</span></figcaption>
   </figure>
  </main>
  <footer className="hive-footer"><span>PI SWARM WEB</span><span>LOCAL WORKSPACE</span></footer>
 </div>;
}
