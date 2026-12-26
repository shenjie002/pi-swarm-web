# Pi Swarm Web — agent handoff

## Connect an existing Pi installation

When the user asks to connect the browser to Pi, work from this repository. Use the Node version in `.nvmrc` (Node 24) and the npm lockfile. With user approval to modify the local pi-swarm plugin, run:

~~~sh
nvm use
npm run connect:pi
~~~

This locates the enabled local pi-swarm source, checks compatibility, installs locked dependencies, builds the frontend, saves an original-source backup, then enables the optional browser command. It does not change Pi settings or start a swarm. If detection fails, ask for the active plugin checkout and run `npm run connect:pi -- install /path/to/pi-swarm`. Do not patch a managed cache or an unrelated checkout by guessing. Use `npm run connect:pi -- check` for a read-only compatibility check. Report errors rather than claiming success.

Ask the user to restart Pi, then use `/swarm web` for the current session or `/swarm web <goal>` to open the workspace and begin planning. Plan approval stays in Pi. Plain `/swarm` is unchanged unless the user explicitly starts Pi with `PI_SWARM_UI=web`. Close the web service with `/swarm web off`; restore the pre-install plugin source with `npm run connect:pi -- remove`. Keep the web server loopback-only, and never paste the session URL or its token into issues, logs, or commits.

For optional private mobile access, have the user connect both devices to Tailscale and enable tailnet HTTPS. Start Pi with `PI_SWARM_WEB_TAILSCALE=1`, then run `/swarm web`. This uses a foreground Serve route on HTTPS port 8443, never Funnel. Do not overwrite an existing route or mix this mode with the custom HTTPS origin and port variables.
