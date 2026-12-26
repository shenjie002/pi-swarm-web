import {spawn} from 'node:child_process';

// Tailscale removes a foreground route when its CLI session disconnects.
const [binary,https,target]=process.argv.slice(2);
const cli=spawn(binary,['serve',https,target],{stdio:'ignore',windowsHide:true});
let stopped=false;
function stop(){
 if(stopped)return;
 stopped=true;
 cli.kill('SIGTERM');
 setTimeout(()=>cli.kill('SIGKILL'),1500).unref();
}
process.stdin.on('end',stop);
process.stdin.on('error',stop);
process.stdin.resume();
process.on('SIGTERM',stop);
process.on('SIGINT',stop);
cli.once('error',()=>process.exit(1));
cli.once('exit',code=>process.exit(code??1));
