# Pi Swarm Web

[简体中文](README.md) · English · [MIT License](LICENSE)

Pi Swarm Web is a local dashboard for following a swarm as agents divide work, hand off tasks, and verify results. Try the built-in demo from the interactive hive landing page, or connect to a swarm in your current Pi session.

**Optional remote access from your phone:** Use [Tailscale](https://tailscale.com/download) on both devices and [Tailscale Serve](#remote-access-with-tailscale-serve-optional) to follow the swarm and message agents from a mobile browser. No cloud server, self-hosted VPN, or relay to run. Local use does not require Tailscale.

## Preview

### Hive landing page

Hover over the hive to light up nearby cells. Click the hive or the entry button to open the workspace.

![Amber hive landing page with illuminated cells near the pointer](docs/media/home.png)

### Workspace and agent details

The workspace brings together the collaboration feed, Pi composer, and agent cards. Click a card to enlarge it in the center; click the backdrop or press Esc to dismiss it.

![Swarm workspace with the collaboration feed, recipient picker, and agent cards](docs/media/workspace.png)

![Centered worker-1 activity dialog](docs/media/agent-detail.png)

### Interaction demo

Captured from the built-in simulation: multicolor particles show messages in flight, then an agent dialog opens and closes. Particles indicate message routes, not read receipts.

![Looping recording of particle trails and the agent dialog](docs/media/interaction.gif)

## Quick start

Requires Node.js 24 and npm.

~~~sh
nvm use
npm ci
npm run dev
~~~

Open the URL printed by Vite (usually http://127.0.0.1:5173). The workspace starts in demo mode. You can replay the run, send simulated messages to a selected recipient, and inspect agent activity. Particles are disabled when reduced motion is enabled.

## Connect to your current Pi session (optional)

Run `npm run connect:pi` from the repository after `nvm use` to build the web UI and connect a compatible local plugin with a source backup. See [AGENTS.md](AGENTS.md) for agent instructions.

Run `npm run build` in this repository first. The commands below require a pi-swarm build with web bridge support; cloning this repository alone does not add them to stock pi-swarm. If you cloned to a different location than `~/cursorIDE/pi-swarm-web`, set `PI_SWARM_WEB_DIR` to the repository path before starting Pi.

| Pi command | Behavior |
| --- | --- |
| `/swarm <goal>` | Uses the original terminal workflow by default |
| `/swarm web <goal>` | Opens the browser and starts planning; approval stays in the Pi terminal |
| `/swarm web` | Opens the workspace for the current Pi session |
| `/swarm web off` | Closes the web service without stopping the swarm |

Launch Pi with `PI_SWARM_UI=web pi` if you want regular `/swarm` commands to open the browser automatically. Select an `@member` to post to that member through the current swarm board, or select the coordinator to delegate. The web service listens on loopback only and closes with the Pi session.

## Android, iPhone, and mobile browsers

The phone is a dashboard. Pi and pi-swarm run on the computer, where starting a swarm and approving its plan remain terminal actions. The phone can follow the run, view agent activity, and message the coordinator or a selected agent.

Build with `npm run build` on the computer and make sure your Pi plugin has the web bridge enabled (see above). Then choose one of these private HTTPS options.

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
