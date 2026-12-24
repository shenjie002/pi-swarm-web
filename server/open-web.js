import {spawn} from 'node:child_process';
export function openBrowser(url,onError){
 const [command,args]=process.platform==='darwin'?['open',[url]]:process.platform==='win32'?['rundll32.exe',['url.dll,FileProtocolHandler',url]]:['xdg-open',[url]];
 const child=spawn(command,args,{stdio:'ignore'});
 child.once('error',onError);child.once('exit',code=>{if(code)onError();});child.unref();
}
