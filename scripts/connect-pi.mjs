import {spawnSync} from 'node:child_process';
import {copyFileSync,existsSync,readFileSync,realpathSync,readdirSync,renameSync,statSync,writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {integrate} from './swarm-integration.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const agent=resolve(process.env.PI_CODING_AGENT_DIR||join(homedir(),'.pi','agent'));
const [action='install',...args]=process.argv.slice(2);
try{
 if(!['install','check','remove'].includes(action)||args.length>1)throw Error('Usage: npm run connect:pi -- [install|check|remove] [/path/to/pi-swarm]');
 let plugin=args[0];
 if(!plugin){
  const settings=JSON.parse(readFileSync(join(agent,'settings.json'),'utf8'));
  const local=join(agent,'local');
  const entries=(settings.packages??[]).map(p=>typeof p==='string'?p:p?.source);
  const candidates=new Set(entries.filter(p=>typeof p==='string'&&(p.startsWith('local/')||p.startsWith('/'))&&p.includes('pi-swarm')).map(p=>resolve(agent,p)).filter(p=>existsSync(join(p,'src','index.ts'))));
  if(candidates.size!==1){
   const hints=existsSync(local)?readdirSync(local).filter(n=>n.startsWith('pi-swarm')).map(n=>join(local,n)):[];
   throw Error('Could not identify one configured local pi-swarm checkout. Pass its directory explicitly.'+(hints.length?' Candidates: '+hints.join(', '):''));
  }
  [plugin]=candidates;
 }
 const entry=realpathSync(join(plugin,'src','index.ts'));
 const backup=entry+'.pi-swarm-web.bak';
 const config=join(dirname(entry),'pi-swarm-web.path');
 const source=readFileSync(entry,'utf8');
 const atomic=(path,value,mode=0o600)=>{const tmp=path+'.'+process.pid+'.tmp';writeFileSync(tmp,value,{flag:'wx',mode});renameSync(tmp,path);};
 if(action==='remove'){
  if(!existsSync(backup))throw Error('No installer backup found; no changes made.');
  const saved=readFileSync(backup,'utf8');
  if(integrate(saved)!==source&&integrate(saved,{approval:false})!==source)throw Error('Plugin changed since installation. Restore manually from '+backup);
  atomic(entry,saved,statSync(entry).mode);
  console.log('Restored original plugin source. Restart Pi.');
 }else{
  const next=integrate(source);
  if(action==='check')console.log('Compatible: '+entry);
  else{
   if(Number(process.versions.node.split('.')[0])<24)throw Error('Node.js 24+ is required. Run nvm use first.');
   const npm=process.env.npm_execpath;
   for(const cmd of [['ci'],['run','build']]){
    const result=spawnSync(npm?process.execPath:'npm',npm?[npm,...cmd]:cmd,{cwd:root,stdio:'inherit'});
    if(result.status!==0)throw Error('npm '+cmd.join(' ')+' failed; plugin was not modified.');
   }
   if(readFileSync(entry,'utf8')!==source)throw Error('Plugin changed during build; no changes applied.');
   if(next!==source&&!existsSync(backup))copyFileSync(entry,backup,1);
   if(existsSync(backup)){
   const saved=readFileSync(backup,'utf8');
   if(integrate(saved)!==next||(saved!==source&&next!==source&&integrate(saved,{approval:false})!==source))throw Error('Backup does not match this plugin revision; inspect '+backup);
   }
   atomic(config,root+'\n');
   if(next!==source)atomic(entry,next,statSync(entry).mode);
   console.log('Connected: '+entry+'\nRestart Pi, then run /swarm web. Plain /swarm is unchanged.');
  }
 }
}catch(error){console.error(error.message);process.exitCode=1;}
