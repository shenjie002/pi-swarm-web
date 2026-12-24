import React from 'react';

export const LEG_SECONDS=1.15;
export const FLIGHT_LIFETIME=3300;

// Each layer ends at the comet head; shorter layers build up a brighter core.
const trailLayers=[
 {length:36,width:6,blur:5,alpha:.25},
 {length:26,width:9.5,blur:3,alpha:.36},
 {length:18,width:11,blur:2,alpha:.54},
 {length:10,width:8.5,blur:1,alpha:.72},
 {length:5,width:4.5,blur:.45,alpha:.92},
];

export function Starfield(){
 return <div className="starfield" aria-hidden="true">{Array.from({length:34},(_,i)=><i key={i} style={{left:(i*37%101)+'%',top:(i*29%97)+'%','--size':Math.pow(i%3+1,1.25)+'px','--duration':(3+i%5)+'s','--delay':-(i%11)*.48+'s'}}/>)}</div>;
}

export function Signals({paths}){
 if(!paths.length)return null;
 return <svg className="particles" aria-hidden="true">
  {paths.map(({a,b,delay,color},i)=>{
   const dx=b.x-a.x,dy=b.y-a.y, bend=Math.min(120,Math.max(40,Math.abs(dy)*.3));
   const d=`M ${a.x},${a.y} C ${a.x+bend},${a.y+dy*.1} ${a.x+dx-bend},${b.y-dy*.12} ${b.x},${b.y}`;
   const stagger=delay+i*.018;
   return <g key={i} style={{color}}>
    <circle cx={a.x} cy={a.y} r="8" className="signal-ring" opacity="0">
     <animate attributeName="r" values="8;29" begin={stagger+'s'} dur=".32s" fill="freeze"/>
     <animate attributeName="opacity" values=".95;0" begin={stagger+'s'} dur=".32s" fill="freeze"/>
    </circle>
    <g opacity="0">
     <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.09;.78;1" begin={stagger+'s'} dur={(LEG_SECONDS+.28)+'s'} fill="freeze"/>
     {trailLayers.map(({length,width,blur,alpha})=><path key={length} className="signal-trail" d={d} pathLength="100" strokeWidth={width} strokeDasharray={length+' 145'} strokeDashoffset={length} opacity={alpha} style={{filter:'blur('+blur+'px)'}}>
      <animate attributeName="stroke-dashoffset" from={length} to={length-100} begin={stagger+'s'} dur={LEG_SECONDS+'s'} fill="freeze"/>
     </path>)}
    </g>
    {Array.from({length:6},(_,j)=>{const start=stagger+j*.025;return <g key={j} opacity="0">
     <animate attributeName="opacity" values={j?'0;.85;.55;0':'0;1;1;0'} begin={start+'s'} dur={(LEG_SECONDS+.07)+'s'} fill="freeze"/>
     <animateMotion path={d} begin={start+'s'} dur={LEG_SECONDS+'s'} fill="freeze"/>
     <circle cy={j?Math.sin(j*4)*8:0} r={j?2.4-j*.24:9} className={j?'spark':'comet'}>
      {!j&&<animate attributeName="r" values="9;5.2" begin={start+'s'} dur=".23s" fill="freeze"/>}
     </circle>
    </g>;})}
    <g transform={`translate(${b.x} ${b.y})`}>
      {[0,.09].map(offset=><circle key={offset} className="signal-ring" r="4" opacity="0"><animate attributeName="r" from="4" to="34" begin={stagger+LEG_SECONDS+offset+'s'} dur=".43s" fill="freeze"/><animate attributeName="opacity" values=".9;0" begin={stagger+LEG_SECONDS+offset+'s'} dur=".43s" fill="freeze"/></circle>)}
    </g>
   </g>;
  })}
 </svg>;
}
