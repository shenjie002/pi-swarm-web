import { defineConfig, loadEnv } from "vite";
import { watchPlugin } from "./server/watch.js";
import { promptPlugin } from "./server/prompt.js";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "SWARM_");
  const enabled = env.SWARM_ENABLE_PI === "1";
  return { server: { host: "127.0.0.1" }, preview: { host: "127.0.0.1" }, plugins: [watchPlugin(env.SWARM_PROJECT, enabled), promptPlugin(env.SWARM_PROJECT, enabled, env.SWARM_PI_MODEL)] };
});
