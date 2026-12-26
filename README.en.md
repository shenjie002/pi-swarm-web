# Pi Swarm Web

[简体中文](README.md) · English · [MIT License](LICENSE)

**Pi Swarm Web is a browser dashboard for pi-swarm.** When several AI agents work together in Pi, the dashboard shows who is doing what, lets you read recent activity, and sends follow-up messages to the coordinator or a specific agent. Pi still runs on your computer, and plan approval stays in the terminal. This is not a remote desktop.

[![Workspace with agent cards and collaboration messages](docs/media/workspace-preview.jpg)](docs/media/workspace.png)

[Hive home screen](docs/media/home.png) · [Agent activity](docs/media/agent-detail.png) · [Animated demo (GIF)](docs/media/interaction.gif)

| What you want to do | What you need |
| --- | --- |
| Try it with sample data | Node.js 24 and npm; no Pi or Tailscale |
| Use it with real agents | Pi and a compatible, enabled local pi-swarm plugin |
| Open the same workspace on your phone | A working local setup plus Tailscale on both devices or an existing private HTTPS proxy |

## 1. Try the demo without Pi

Clone this repository and run these commands from it with Node.js 24 and npm.

~~~sh
nvm use
npm ci
npm run dev
~~~

Open the URL printed by Vite (usually http://127.0.0.1:5173). The workspace starts in demo mode. You can replay the run, send simulated messages to a selected recipient, and inspect agent activity. Particles are disabled when reduced motion is enabled.

## 2. Connect to your local Pi session

### Ask your agent to install it

Send this to an agent that can run terminal commands on your computer:

> Read https://github.com/shenjie002/pi-swarm-web/blob/main/SKILL.md and follow it to install Pi Swarm Web on this computer. Check for Node.js 24 and an enabled local pi-swarm plugin first. Ask before modifying the plugin, then tell me how to open the workspace.

See [SKILL.md](SKILL.md) for the installation workflow. It connects to your existing Pi and pi-swarm installation; it does not install Pi or start a swarm. Local use does not require Tailscale.

### Install it yourself

Run `npm run connect:pi` from the repository after `nvm use` to build the web UI and connect a compatible local plugin with a source backup. See [AGENTS.md](AGENTS.md) for agent instructions.

After installing, restart Pi and use the commands below.

The dashboard shows the pending plan, member assignments, and launch status. Approve, edit, or cancel in the Pi terminal. If you previously installed the web integration, rerun the installer and restart Pi.

| Pi command | Behavior |
| --- | --- |
| `/swarm <goal>` | Uses the original terminal workflow by default |
| `/swarm web <goal>` | Opens the browser and starts planning; approval stays in the Pi terminal |
| `/swarm web` | Opens the workspace for the current Pi session |
| `/swarm web off` | Closes the web service without stopping the swarm |

Launch Pi with `PI_SWARM_UI=web pi` if you want regular `/swarm` commands to open the browser automatically. Select an `@member` to post to that member through the current swarm board, or select the coordinator to delegate. The web service listens on loopback only and closes with the Pi session.

## 3. Access from your phone (optional)

The phone is a dashboard. Pi and pi-swarm run on the computer, where starting a swarm and approving its plan remain terminal actions. The phone can follow the run, view agent activity, and message the coordinator or a selected agent.

Connect your local Pi session first, then choose a private HTTPS option below. With Tailscale, you do not need to run your own cloud server or relay.

### Remote access with Tailscale Serve (optional)

1. Install [Tailscale](https://tailscale.com/download) on the computer and phone, join the same tailnet, and make sure the phone is allowed to reach the computer. Enable MagicDNS and HTTPS certificates in the Tailscale admin console. The phone does not need Pi Swarm Web or TailRemote installed.
2. Start Pi with the following command, then run `/swarm web`. The workspace automatically starts a private HTTPS endpoint with [Tailscale Serve](https://tailscale.com/kb/1312/serve); no manual Serve or Caddy setup is required.

   ~~~sh
   PI_SWARM_WEB_TAILSCALE=1 pi
   ~~~

3. On the computer, expand the phone connection panel and copy the link into your phone’s browser. Keep Tailscale connected over cellular data. No viewer app is needed; this feature uses a copied link rather than QR pairing.
4. Run `/swarm web off` or quit Pi to close this endpoint and revoke the link. Other Serve routes are not changed. Automatic mode uses HTTPS port `8443`; if it is occupied, the local workspace still works and explains why remote access could not start. Do not enable Funnel for this endpoint or combine automatic mode with `PI_SWARM_WEB_ORIGIN` / `PI_SWARM_WEB_PORT`.

### Use an existing private HTTPS reverse proxy

If you already have a private network and reverse proxy, Tailscale is not required. Forward the private HTTPS origin to `127.0.0.1:5188`, preserving the incoming `Host` and `Origin` headers, and use a certificate trusted by the phone. Launch Pi with `PI_SWARM_WEB_ORIGIN` set to the actual HTTPS origin and `PI_SWARM_WEB_PORT` set to the bridge port. Then run `/swarm web` and copy the phone connection link from the computer. Only one Pi web session can use a given local port at a time.

**Keep the connection link private.** It is a credential for the current session. In Android Chrome use Add to Home screen or Install; in iPhone Safari use Share → Add to Home Screen. If the home screen app opens without a session, paste the same link into its computer connection form. The app requires an online computer and is not a native or offline app.

## Standalone read-only monitoring

Copy `.env.example` to `.env.local` and set `SWARM_PROJECT` to the project directory where you run `/swarm`. Restart Vite, select Local Runs, and choose a current or historical run. This mode reads saved files from `.pi/swarms/<run>/` and cannot post to an existing swarm. The composer can copy forwarding instructions for the Pi terminal.

Agent details show recent child-session activity rather than a token-by-token stream or the full main Pi session. Logs may contain local code or command output; do not expose the workspace port publicly.

~~~sh
npm test
npm run build
~~~
