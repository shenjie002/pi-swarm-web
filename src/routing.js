export function getRecipients(run){
 const coordinator=run?.agents.find(a=>a.role==='coordinator');
 return [{id:coordinator?.id??null,label:'总面板 · 协调派发',role:'coordinator'},
  ...(run?.agents.filter(a=>a.role!=='coordinator').map(a=>({id:a.id,label:'@'+a.id,role:a.role}))??[])];
}

export function routeDemo(run,recipient,prompt){
 const coordinator=run.agents.find(a=>a.role==='coordinator');
 const target=run.agents.find(a=>a.id===recipient&&a.role!=='coordinator');
 const members=run.agents.filter(a=>a.role!=='coordinator');
 const assigned=target?[target]:members.filter(a=>prompt.includes('@'+a.id));
 const destinations=target?assigned:assigned.length?assigned:members.filter(a=>a.role==='worker').slice(0,1);
 return [
  ['网页输入台',target?[target.id]:coordinator?[coordinator.id]:[],prompt,'用户消息'],
  ...(!target&&coordinator&&destinations.length?[[coordinator.id,destinations.map(a=>a.id),'模拟派发：'+prompt,'模拟派发']]:[]),
 ];
}

export function terminalMessage(recipient,prompt){
 return recipient.role==='coordinator'?'请协调蜂群成员处理这项任务：\n'+prompt:'请用 post_message 将以下消息原样转发给 @'+recipient.id+'：\n'+prompt;
}
