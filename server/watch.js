import { lstat, readdir, open, realpath } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve, join } from "node:path";
import { homedir } from "node:os";

const valid = (name) => typeof name === "string" && /^[a-z0-9][a-z0-9_.-]{0,119}$/i.test(name);
const maxBytes = 512 * 1024;
async function directory(path) { return (await lstat(path).catch(() => null))?.isDirectory(); }
async function list(path) { return readdir(path, { withFileTypes: true }).catch((error) => { if (error.code === "ENOENT") return []; throw error; }); }
async function read(path, tail = false) {
  const info = await lstat(path).catch(() => null);
  if (!info?.isFile()) return "";
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || (!tail && stat.size > maxBytes)) return "";
    const start = tail ? Math.max(0, stat.size - maxBytes) : 0;
    const buffer = Buffer.alloc(stat.size - start);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, start);
    const text = buffer.subarray(0, bytesRead).toString("utf8");
    return start ? (text.includes("\n") ? text.slice(text.indexOf("\n") + 1) : "") : text;
  } finally { await handle.close(); }
}
function parse(text, fallback) { try { return JSON.parse(text) ?? fallback; } catch { return fallback; } }
function lines(text) { return text.split("\n").flatMap(line => { const value = parse(line, null); return value && typeof value === "object" ? [value] : []; }); }
const text = (value, limit = 4000) => typeof value === "string" ? value.slice(0, limit) : "";
const stringify = (value) => text(JSON.stringify(value ?? {}, null, 2));
function activity(entries) {
  return entries.flatMap((entry, i) => {
    if (entry.type !== "message") return [];
    const m = entry.message;
    if (!["assistant", "toolResult"].includes(m?.role)) return [];
    const content = typeof m.content === "string" ? [{ type: "text", text: m.content }] : Array.isArray(m.content) ? m.content : [];
    return content.flatMap((block, j) => {
      const id = `${entry.id ?? i}:${j}`;
      if (block?.type === "toolCall") return [{ id, type: "tool", title: text(block.name, 100), body: stringify(block.arguments) }];
      if (block?.type === "text" && block.text) return [{ id, type: m.role === "toolResult" ? "output" : "message", title: m.role === "toolResult" ? text(m.toolName, 100) : "Agent", body: text(block.text) }];
      return [];
    });
  }).slice(-100);
}
async function transcript(dir) {
  if (!(await directory(dir))) return [];
  const files = (await list(dir)).filter(f => f.isFile() && f.name.endsWith(".jsonl")).sort((a,b) => b.name.localeCompare(a.name));
  return files.length ? activity(lines(await read(join(dir, files[0].name), true))) : [];
}
export async function snapshot(root, selected) {
  const pi = join(root, ".pi"), base = join(pi, "swarms");
  if (!(await directory(pi)) || !(await directory(base))) return { runs: [], run: null };
  const dirs = (await list(base)).filter(f => f.isDirectory() && valid(f.name));
  const found = (await Promise.all(dirs.map(async ({name}) => {
    const path = join(base,name,"plan.json");
    const stat = await lstat(path).catch(() => null);
    if (!stat?.isFile()) return null;
    const plan = parse(await read(path), null);
    return plan && Array.isArray(plan.members) ? { id:name, goal:text(plan.goal), updated:stat.mtimeMs, plan } : null;
  }))).filter(Boolean).sort((a,b) => b.updated-a.updated).slice(0,30);
  const runs = found.map(({id, goal}) => ({id,goal}));
  const chosen = selected ? found.find(r => r.id === selected) : found[0];
  if (!chosen) return { runs, run:null };
  const dir = join(base,chosen.id), sessions = join(dir,"sessions");
  const [members, board, result, hasSessions] = await Promise.all([read(join(dir,"members.json")),read(join(dir,"board.jsonl"),true),read(join(dir,"results.json")),directory(sessions)]);
  const saved = parse(members, []);
  const agents = await Promise.all(chosen.plan.members.filter(m => valid(m?.id)).slice(0,24).map(async (m) => {
    const runtime = Array.isArray(saved) ? saved.find(s => s?.id === m.id) : null;
    const events = hasSessions && m.role !== "coordinator" ? await transcript(join(sessions,m.id)) : [];
    return {id:m.id, role:text(m.role,40), state:text(runtime?.state,40) || "unknown", brief:text(m.brief), events};
  }));
  const posts = lines(board).filter(p => Number.isSafeInteger(p.seq)).slice(-100).map(p => ({seq:p.seq, ts:p.ts, from:text(p.from,120), to:Array.isArray(p.to) ? p.to.filter(valid) : [], kind:text(p.kind,40), text:text(p.text)}));
  const outcome = parse(result, null);
  return { runs, run:{id:chosen.id, goal:chosen.goal, agents, posts, outcome:text(outcome?.outcome,40), summary:text(outcome?.summary), branch:text(chosen.plan.branch,150)} };
}
export function watchPlugin(project, piEnabled = false) {
  const path = project ? resolve(project.replace(/^~(?=\/)/, homedir())) : "";
  const install = (server) => {
    server.middlewares.use("/api/swarm", async (req,res) => {
      res.setHeader("Content-Type","application/json; charset=utf-8");
      res.setHeader("Cache-Control","no-store");
      if (req.method !== "GET" || req.headers["sec-fetch-site"] === "cross-site" || req.headers.origin) {
        res.statusCode = 403; return res.end(JSON.stringify({error:"仅允许同源读取"}));
      }
      try {
        const id = new URL(req.url,"http://localhost").searchParams.get("run");
        if (id !== null && !valid(id)) { res.statusCode=400; return res.end(JSON.stringify({error:"运行 ID 无效"})); }
        if (!path) return res.end(JSON.stringify({configured:false,piEnabled:false,runs:[],run:null}));
        const root = await realpath(path);
        res.end(JSON.stringify({configured:true,piEnabled,...await snapshot(root,id)}));
      } catch { res.statusCode=500; res.end(JSON.stringify({error:"读取失败：请确认 SWARM_PROJECT 指向可访问的项目目录。"})); }
    });
  };
  return { name:"swarm-local-readonly", configureServer:install, configurePreviewServer:install };
}
