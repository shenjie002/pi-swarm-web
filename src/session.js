const key='pi-swarm-session';
const fragment=new URLSearchParams(location.hash.split('?')[1]).get('session');
let token=fragment;
const valid=token=>/^[a-f0-9]{64}$/.test(token??'');
try{if(valid(fragment))sessionStorage.setItem(key,fragment);else token=sessionStorage.getItem(key);}catch{}
if(fragment){
 try{if(sessionStorage.getItem(key)===fragment)history.replaceState(null,'',location.pathname+location.search+location.hash.split('?')[0]);}catch{}
}
export const sessionWeb=!!document.querySelector('meta[name="pi-swarm-bridge"]');
export function mobileLink(origin){return valid(token)&&origin?origin+'/#workspace?session='+token:'';}
export function openSessionLink(input){
 const url=new URL(input.trim());
 const [view,query]=url.hash.split('?');
 if(url.origin!==location.origin||view!=='#workspace'||!valid(new URLSearchParams(query).get('session'))){
  throw new Error('请粘贴电脑工作台生成的同站点连接链接。');
 }
 history.replaceState(null,'','/'+url.hash);
 location.reload();
}
export function sessionFetch(path,options={}){
 return fetch(path,{...options,headers:{...options.headers,...(sessionWeb&&valid(token)?{Authorization:'Bearer '+token}:{})}});
}
