# Pi Swarm Web

简体中文 · [English](README.en.md) · [MIT 许可证](LICENSE)

Pi Swarm Web 是一个本地蜂群工作台。进入互动蜂巢首页后，可以观察 Agent 的分工、消息交接和验证过程，或连接当前 Pi 会话里的 pi-swarm 蜂群。

## 界面预览

### 蜂巢首页

鼠标滑过巢格时，附近巢格会亮起。点击蜂巢或「进入工作台」即可打开控制台。

![深琥珀色蜂巢首页，光标附近的巢格发亮](docs/media/home.png)

### 工作台与 Agent 详情

工作台汇总协作消息、Pi 输入台和 Agent 卡片。点击卡片会放大到页面中央；点蒙层或按 Esc 可关闭。

![蜂群工作台、收件人选择与 Agent 卡片](docs/media/workspace.png)

![居中的 worker-1 运行记录弹窗](docs/media/agent-detail.png)

### 交互演示

下图录自内置模拟演示：不同颜色的粒子沿协作路径飞行，随后打开和关闭 Agent 详情。粒子表示消息流向，不代表已读。

![多色粒子与 Agent 弹窗的循环演示](docs/media/interaction.gif)

## 快速开始

需要 Node.js 24 和 npm。

~~~sh
nvm use
npm ci
npm run dev
~~~

打开 Vite 打印的地址（默认 http://127.0.0.1:5173）。进入工作台后默认使用模拟数据，可以重播演示、选择收件人发送模拟消息、查看 Agent 记录。系统启用「减少动态效果」时不显示粒子。

## 连接当前 Pi 会话（可选）

在仓库目录执行 `npm run connect:pi` 即可接入（先 `nvm use`）。它会备份兼容的本地插件源码并构建网页。给 Agent 的执行说明见 [AGENTS.md](AGENTS.md)。

在本仓库运行 `npm run build`。以下命令需要支持网页桥接的 pi-swarm 版本；只克隆本仓库不会为原版插件注册这些命令。仓库不在 `~/cursorIDE/pi-swarm-web` 时，启动 Pi 前将 `PI_SWARM_WEB_DIR` 指向仓库目录。

| Pi 命令 | 行为 |
| --- | --- |
| `/swarm <目标>` | 默认保留终端工作流 |
| `/swarm web <目标>` | 打开网页并开始规划，计划仍在 Pi 终端确认 |
| `/swarm web` | 打开当前会话的网页工作台 |
| `/swarm web off` | 关闭网页服务，不停止蜂群 |

也可用 `PI_SWARM_UI=web pi` 启动 Pi，让普通 `/swarm` 自动打开网页。蜂群启动后，选 `@成员` 可将消息发到当前蜂群协作板，选「总面板」则交给协调者分派。网页服务只监听本机，随 Pi 会话关闭。

## 独立只读观察

将 `.env.example` 复制为 `.env.local`，把 `SWARM_PROJECT` 指向执行 `/swarm` 的项目目录。重启 Vite 后，在工作台切到「本地运行」，选择当前或历史运行。此模式读取 `.pi/swarms/<run>/` 的已落盘数据，不会向现有蜂群投递；输入台可以复制转发指令到 Pi 终端。

Agent 详情显示子会话的近期记录，不是逐 token 直播，也不包含主 Pi 会话的完整记录。日志可能包含本地代码或命令输出，请勿把工作台端口暴露到公网。

~~~sh
npm test
npm run build
~~~
