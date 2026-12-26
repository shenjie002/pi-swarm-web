const openWeb = "\t\tconst openWeb = async (ctx: ExtensionContext) => {\n\t\t\tif (!ctx.hasUI) return;\n\t\t\tconst generation = ++webGeneration;\n\t\t\ttry {\n\t\t\t\tconst root = resolve(process.env.PI_SWARM_WEB_DIR || resolve(process.env.HOME || \"\", \"cursorIDE/pi-swarm-web\"));\n\t\t\t\tconst { startSessionWeb } = await import(resolve(root, \"server/session-web.js\"));\n\t\t\t\tconst { openBrowser } = await import(resolve(root, \"server/open-web.js\"));\n\t\t\t\tconst getRun = () => live ? { id: live.runId, canSend: !!running() } : null;\n\t\t\t\tif (!web) {\n\t\t\t\t\tconst next = await startSessionWeb({ cwd: ctx.cwd, getRun, post: (recipient: string | null, prompt: string) => {\n\t\t\t\t\t\tconst swarm = running();\n\t\t\t\t\t\tif (!swarm) throw new Error(\"蜂群已结束。\");\n\t\t\t\t\t\tconst members = swarm.snapshot().members;\n\t\t\t\t\t\tconst member = recipient === null ? members.find(m => m.role === \"coordinator\") : members.find(m => m.id === recipient && m.role !== \"coordinator\");\n\t\t\t\t\t\tif (!member || [\"done\", \"stopped\", \"failed\"].includes(member.state)) throw new Error(\"收件人当前不可用。\");\n\t\t\t\t\t\tconst text = recipient === null ? \"请协调蜂群成员处理这项任务：\\n\" + prompt : prompt;\n\t\t\t\t\t\treturn swarm.postAsUser(text, [member.id]).seq;\n\t\t\t\t\t} });\n\t\t\t\t\tif (generation !== webGeneration) { next.close(); return; }\n\t\t\t\t\tweb = next;\n\t\t\t\t}\n\t\t\t\tif (generation !== webGeneration) return;\n\t\t\t\tconst url = web!.url;\n\t\t\t\topenBrowser(url, () => ctx.ui.notify(\"请在浏览器打开：\" + url, \"info\"));\n\t\t\t} catch {\n\t\t\t\tctx.ui.notify(\"网页未启动。请构建 pi-swarm-web，并确认 PI_SWARM_WEB_DIR 指向其目录。\", \"warning\");\n\t\t\t}\n\t\t};\n\n";
const webCommand = "\t\t\t\t\tcase \"web\": {\n\t\t\t\t\t\tif (rest === \"off\") { closeWeb(); ctx.ui.notify(\"蜂群网页已关闭。\", \"info\"); return; }\n\t\t\t\t\t\tawait openWeb(ctx);\n\t\t\t\t\t\tif (!rest) return;\n\t\t\t\t\t\tif (running()) { ctx.ui.notify(\"已有蜂群运行，请在网页输入台发送任务。\", \"info\"); return; }\n\t\t\t\t\t\tif (rest.startsWith(\"plan \")) return planFromFile(rest.slice(5).trim(), ctx);\n\t\t\t\t\t\treturn plan(rest, ctx);\n\t\t\t\t\t}\n";
const indent = '\t'.repeat(5);
const auto = 'if (process.env.PI_SWARM_UI === "web") ';

export function integrate(source,{approval=true}={}){
 const replace=(from,to)=>{
  if(source.split(from).length!==2)throw new Error('Unsupported pi-swarm source (missing or ambiguous anchor): '+from.trim().split('\n')[0]);
  source=source.replace(from,()=>to);
 };
 if(!source.includes('const openWeb = async (ctx: ExtensionContext) => {')){
  replace('postAsUser(text: string): BoardEntry;', 'postAsUser(text: string, to?: string[]): BoardEntry;');
  replace('postAsUser: (text: string) => c.board.postSync("user", { text }),','postAsUser: (text: string, to?: string[]) => c.board.postSync("user", { text, to }),');
  const roster='\t{ name: "board", description:';
  replace(roster,'\t{ name: "web", description: "Open the browser workspace: web [goal] · web off" },\n'+roster);
  const state='\t\tlet live: LiveSwarm | undefined;';
  replace(state,state+'\n\t\tlet web: {url: string; close(): void} | undefined;\n\t\tlet webGeneration = 0;\n\t\tconst closeWeb = () => { webGeneration++; web?.close(); web = undefined; };');
  const shutdown='\t\tpi.on("session_shutdown", async () => {';
  replace(shutdown,shutdown+'\n\t\t\tcloseWeb();');
  const command='\t\tpi.registerCommand("swarm", {';
  replace(command,openWeb+command);
  replace(indent+'case "board":',webCommand+indent+'case "board":');
  replace(indent+'case "":\n'+indent+'\tif (active())',indent+'case "":\n'+indent+'\t'+auto+'return openWeb(ctx);\n'+indent+'\tif (active())');
  for(const call of ['return planFromFile(rest, ctx);','return plan(args.trim(), ctx);'])replace(indent+'\t'+call,indent+'\t'+auto+'await openWeb(ctx);\n'+indent+'\t'+call);
 } else if(!source.includes('let webGeneration = 0;')||!source.includes('return swarm.postAsUser(text, [member.id]).seq;')){
  throw new Error('Unrecognized existing web integration. No changes applied.');
 }
 const legacy='const root = resolve(process.env.PI_SWARM_WEB_DIR || resolve(process.env.HOME || "", "cursorIDE/pi-swarm-web"));';
 const configured='const root = resolve(process.env.PI_SWARM_WEB_DIR || readFileSync(new URL("./pi-swarm-web.path", import.meta.url), "utf8").trim());';
 if(!source.includes(configured))replace(legacy,configured);
 if(approval&&!source.includes('let webReview:')){
  replace('let webGeneration = 0;',`let webGeneration = 0;
		let webReview: { plan: SwarmPlan; status: string; revision: string; runId?: string } | undefined;`);
  replace('startSessionWeb({ cwd: ctx.cwd, getRun, post:',`startSessionWeb({ cwd: ctx.cwd, getRun, getReview: () => {
						if (!webReview) return null;
						const { plan, status, revision, runId } = webReview;
						return { id: plan.id, goal: plan.goal, status, revision, runId, model: plan.model.pin ? plan.model.model + ":" + plan.model.pin : plan.model.model, members: plan.members.map(({ id, role, brief, workspace }) => ({ id, role, brief, workspace: workspace.kind })) };
					}, post:`);
  replace('show(plan, cardId);','webReview = { plan, status: "pending", revision: cardId };\n\t\t\t\tshow(plan, cardId);');
  replace('if (choice === choices[0]) return { plan, cardId };','if (choice === choices[0]) { webReview = { plan, status: "approved", revision: cardId }; return { plan, cardId }; }');
  replace('ctx.ui.notify(`Swarm ${plan.id} cancelled`, "info");','webReview = { plan, status: "cancelled", revision: cardId };\n\t\t\t\tctx.ui.notify(`Swarm ${plan.id} cancelled`, "info");');
  replace('await swarm.start();',`try {
				await swarm.start();
			} catch (error) {
				if (webReview?.revision === cardId) webReview = { plan, status: "failed", revision: cardId };
				throw error;
			}
			if (webReview?.revision === cardId) webReview = { plan, status: "started", revision: cardId, runId: swarm.runId };`);
 }
 return source;
}
