import React,{useState} from 'react';
import {Smartphone} from 'lucide-react';
import {mobileLink,openSessionLink} from './session.js';

export function MobileConnection({connected,origin,error,mobileStatus,mobileError}){
 const [value,setValue]=useState(''),[status,setStatus]=useState('');
 const link=mobileLink(origin);
 if(connected&&!link&&!mobileStatus)return null;
 const pending=connected&&!link;
 return <details className="mobile-connection" open={!connected||pending||undefined}>
  <summary><Smartphone size={16}/> {connected?'连接手机':'连接电脑上的 Pi'}</summary>
  {pending?<p role="status">{mobileError||'正在建立 Tailscale 私网入口…'}</p>:connected?<>
   <p>在手机上打开下方链接。它可以查看并向当前蜂群发消息，请勿公开分享。关闭电脑上的网页服务后链接失效。</p>
   <div className="connection-row"><input aria-label="手机连接链接" readOnly value={link} onFocus={e=>e.target.select()}/><button className="action" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link);setStatus('已复制。');}catch{setStatus('无法自动复制，请选择并手动复制链接。');}}}>复制</button></div>
  </>:<form onSubmit={e=>{e.preventDefault();try{openSessionLink(value);}catch(err){setStatus(err.message||'连接链接无效。');}}}>
   <p>{error?'此会话可能已结束，请从电脑工作台获取新的连接链接。':'首次连接时，请从电脑工作台获取链接。'}</p>
   <div className="connection-row"><input aria-label="电脑工作台连接链接" type="password" autoComplete="off" value={value} onChange={e=>{setValue(e.target.value);setStatus('');}} placeholder="粘贴连接链接" required/><button className="action" type="submit">连接</button></div>
  </form>}
  {status&&<p role="status">{status}</p>}
 </details>;
}
