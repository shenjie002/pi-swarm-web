# Pi Swarm Web

[简体中文](README.md) · English · [MIT License](LICENSE)

Pi Swarm Web is a local dashboard for following a swarm as agents divide work, hand off tasks, and verify results. Try the built-in demo from the interactive hive landing page, or connect to a swarm in your current Pi session.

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

Build with `npm run build` and use a Pi plugin with the web bridge enabled. Set up a private HTTPS reverse proxy (for example, Caddy bound to a private VPN address) that preserves the public-facing Host and Origin headers and forwards to `127.0.0.1:5188`. Use a certificate trusted by your phone and do not expose this proxy to the public internet. Launch one Pi web session per configured port:

~~~sh
PI_SWARM_WEB_ORIGIN=https://swarm.example.net PI_SWARM_WEB_PORT=5188 pi
~~~

Run `/swarm web`, expand the phone connection panel on the computer and open the copied link on your phone. Keep the link private; `/swarm web off` revokes it. In Android Chrome use Add to Home screen or Install; in iPhone Safari use Share → Add to Home Screen. If the home screen app opens without a session, paste the same link into its computer connection form. The app requires an online computer and is not a native or offline app.

## Standalone read-only monitoring

Copy `.env.example` to `.env.local` and set `SWARM_PROJECT` to the project directory where you run `/swarm`. Restart Vite, select Local Runs, and choose a current or historical run. This mode reads saved files from `.pi/swarms/<run>/` and cannot post to an existing swarm. The composer can copy forwarding instructions for the Pi terminal.

Agent details show recent child-session activity rather than a token-by-token stream or the full main Pi session. Logs may contain local code or command output; do not expose the workspace port publicly.

~~~sh
npm test
npm run build
~~~
