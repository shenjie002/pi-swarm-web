---
name: install-pi-swarm-web
description: Install or verify Pi Swarm Web for an existing Pi installation with an enabled local pi-swarm checkout.
---

# Install Pi Swarm Web

Work on the user's computer and reply in their language. Follow [AGENTS.md](AGENTS.md) in the checkout. Do not install or reconfigure Pi or pi-swarm, start a swarm, or change Tailscale settings as part of this workflow.

1. **Get the project.** Reuse the user's existing `pi-swarm-web` checkout if available; do not overwrite local changes. Otherwise, clone the official repository into a stable location agreed with the user (not a temporary directory). The installer records the checkout path for Pi to use later.

   ```sh
   git clone https://github.com/shenjie002/pi-swarm-web.git
   cd pi-swarm-web
   ```

2. **Check prerequisites.** Use the Node.js version in `.nvmrc` (Node 24) and confirm that `node --version` and `npm --version` work. If `nvm` is available, load it in your shell and run `nvm use`; if the pinned major version is missing, use `nvm install` with the user's approval. If no suitable Node version or version manager is available, ask how the user wants to install Node. Run the following read-only check from the repo:

   ```sh
   npm run connect:pi -- check
   ```

   If detection fails, ask for the active local pi-swarm checkout and run `npm run connect:pi -- check /path/to/pi-swarm`. If Pi or the enabled local plugin is missing, or the check reports incompatibility, explain the blocker. Do not guess a checkout or patch a package-manager cache.

3. **Get approval and install.** Explain that installation runs `npm ci`, builds the workspace, saves an original-source backup, and modifies the local pi-swarm plugin to enable `/swarm web`. It does not edit Pi settings or start a swarm. After the user approves the plugin change, run the installer from the same checkout with Node 24 active:

   ```sh
   npm run connect:pi
   ```

   If the check required an explicit plugin path, use `npm run connect:pi -- install /path/to/pi-swarm` with that same path. Report errors rather than claiming success. Keep the repository at its installed path.

4. **Hand off.** After a successful install, ask the user to restart Pi and run `/swarm web`. This opens the current session without starting a swarm. To close the web service, use `/swarm web off`; to restore the backed-up plugin source, use `npm run connect:pi -- remove` (append the same plugin path if needed), then restart Pi. Do not share session URLs or tokens in logs, issues, or messages. Optional phone access is separate; see the repository README for Tailscale Serve setup.
