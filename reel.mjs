#!/usr/bin/env node
// Cross-platform entry point for the studio CLI:  node reel.mjs <command> [args]
// It runs src/cli/reel.ts through tsx, so there is no build step.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const result = spawnSync(
  process.execPath,
  ["--import", "tsx", join(root, "src", "cli", "reel.ts"), ...process.argv.slice(2)],
  { stdio: "inherit", cwd: root },
);
if (result.error) {
  console.error(`reel: could not start (${result.error.message}). Run "npm install" in ${root} first.`);
  process.exit(1);
}
process.exit(result.status ?? 1);
