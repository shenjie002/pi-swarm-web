const key='pi-swarm-session';
const fragment=new URLSearchParams(location.hash.split('?')[1]).get('session');
let token=fragment;
try{if(fragment)sessionStorage.setItem(key,fragment);else token=sessionStorage.getItem(key);}catch{}
export const sessionWeb=/^[a-f0-9]{64}$/.test(token??'');
export function sessionFetch(path,options={}){
 return fetch(path,{...options,headers:{...options.headers,...(sessionWeb?{Authorization:'Bearer '+token}:{})}});
}
