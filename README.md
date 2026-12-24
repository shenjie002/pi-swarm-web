# Pi Swarm Web

React + Vite 的本地只读蜂群工作台。不修改或替换已安装的 pi-swarm。

```sh
nvm use
npm ci
npm run dev
```

打开 Vite 打印的地址（默认 `http://127.0.0.1:5173`）。默认是可重播的**模拟演示**。上方是目标和全队协作消息，下方是 Agent 状态与最近活动；点击卡片查看该 Agent 的记录，按 `Esc` 返回。粒子表示发帖和明确指定的收件人，不代表已读；广播只飞向总览。系统减少动态效果时不显示粒子。

## 查看真实运行

1. 将 `.env.example` 复制成 `.env.local`，把 `SWARM_PROJECT` 改为你在 Pi 里执行 `/swarm` 的项目目录。重启 Vite。
2. 在该项目的 Pi 中用 `/swarm <目标>` 让 AI 分工，或者用 `/swarm plan <文件>` 加载手动写的计划（`id`、`goal`、`members`，成员包括 `id`、`role`、`brief` 等）。仍在 Pi 内批准、启动或停止。
3. 网页切换「本地运行」，可选最近的运行或历史运行。

桥接层读取 `.pi/swarms/<run>/` 的已落盘数据，每秒刷新。成员状态以 `members.json` 为准，它的更新频率由扩展决定；详情展示最近的子会话记录，不是逐 token 直播，不包含主 Pi 会话的协调者详情。不支持从网页分配人手、启动或停止。日志可能包含本地代码或命令输出；仅在本机使用，不要把 Vite 端口暴露到公网。

```sh
npm test
npm run build
```
