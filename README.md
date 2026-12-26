# Pi Swarm Web

简体中文 · [English](README.en.md) · [MIT 许可证](LICENSE)

Pi Swarm Web 是一个本地蜂群工作台。进入互动蜂巢首页后，可以观察 Agent 的分工、消息交接和验证过程，或连接当前 Pi 会话里的 pi-swarm 蜂群。

**可选的手机远程访问：** 电脑和手机接入 [Tailscale](https://tailscale.com/download) 后，可以通过 [Tailscale Serve](#用-tailscale-serve-远程访问可选) 在手机浏览器里查看蜂群、向 Agent 发消息。不用自建云服务器、VPN 服务端或中继服务；本机使用不需要 Tailscale。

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

## 安卓、iPhone 和移动浏览器

手机是工作台，**Pi 和 pi-swarm 仍在电脑上运行**。手机可以查看当前蜂群、打开 Agent 记录、向协调者或指定成员发消息。启动蜂群及确认计划仍在电脑上的 Pi 终端进行；电脑休眠、断网或退出 Pi 后，手机无法继续操作。

先在电脑上运行 `npm run build`，并确认 Pi 插件已启用网页桥接（见上面的「连接当前 Pi 会话」）。然后任选一种私有 HTTPS 入口。

### 用 Tailscale Serve 远程访问（可选）

1. 在电脑和手机上安装 [Tailscale](https://tailscale.com/download)，让两台设备加入同一个 tailnet，并确保手机有权访问电脑。在 Tailscale 管理后台启用 MagicDNS 和 HTTPS 证书。手机不需要安装 Pi Swarm Web 或 TailRemote。
2. 在电脑上用下面的命令启动 Pi，再运行 `/swarm web`。工作台会自动用 [Tailscale Serve](https://tailscale.com/kb/1312/serve) 开一个私网 HTTPS 入口，不用手配 Caddy 或 Serve。

   ~~~sh
   PI_SWARM_WEB_TAILSCALE=1 pi
   ~~~

3. 在电脑工作台展开「连接手机」，复制链接，用手机浏览器打开。在外面用蜂窝网络时，手机的 Tailscale 需保持连接。当前用复制链接连接，不需要安装观看端，也没有扫码配对。
4. `/swarm web off` 或退出 Pi 会关闭本次入口并使旧链接失效，不会停止蜂群或修改其他 Serve 配置。自动模式使用 HTTPS 端口 `8443`，端口已被占用时不会覆盖；本机工作台仍可用，并显示原因。不要给这个入口启用 Funnel，也不要把自动模式与 `PI_SWARM_WEB_ORIGIN` / `PI_SWARM_WEB_PORT` 混用。

### 使用已有私有 HTTPS 反向代理

如果已有私网和反向代理，不必装 Tailscale。把私网 HTTPS 入口转发到 `127.0.0.1:5188`，保留客户端请求的 `Host` 和 `Origin`，并使用手机信任的证书。下面是绑定私网地址的 Caddy 示例；替换示例地址、域名和证书路径，确保入口只对可信设备开放：

~~~caddyfile
swarm.example.net {
    bind 100.64.0.10
    tls /path/to/fullchain.pem /path/to/privkey.pem
    reverse_proxy 127.0.0.1:5188
}
~~~

用实际 HTTPS 地址设置 `PI_SWARM_WEB_ORIGIN`，用桥接端口设置 `PI_SWARM_WEB_PORT` 后启动 Pi，再运行 `/swarm web` 并从电脑工作台复制手机连接链接。一个固定本地端口同一时间只能供一个 Pi 网页会话使用。

**保护连接链接。** 它是当前会话的访问凭证，不要公开分享。安卓 Chrome 可用「添加到主屏幕」或「安装」，iPhone Safari 可用「添加到主屏幕」。如果从主屏幕打开时未连接，在「连接电脑上的 Pi」贴入同一个链接。主屏幕版仍需联网，不是 APK / IPA，也不支持离线执行。

## 独立只读观察

将 `.env.example` 复制为 `.env.local`，把 `SWARM_PROJECT` 指向执行 `/swarm` 的项目目录。重启 Vite 后，在工作台切到「本地运行」，选择当前或历史运行。此模式读取 `.pi/swarms/<run>/` 的已落盘数据，不会向现有蜂群投递；输入台可以复制转发指令到 Pi 终端。

Agent 详情显示子会话的近期记录，不是逐 token 直播，也不包含主 Pi 会话的完整记录。日志可能包含本地代码或命令输出，请勿把工作台端口暴露到公网。

~~~sh
npm test
npm run build
~~~
