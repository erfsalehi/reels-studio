import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadEnv } from "../lib/env";
import { ReelError, UsageError } from "../lib/errors";

interface Command {
  summary: string;
  run(argv: string[]): Promise<number>;
}

// Loaded on demand so `reel help` and quick commands don't import everything.
const COMMANDS: Record<string, () => Promise<Command>> = {
  halachi: () => import("./commands/halachi"),
  new: () => import("./commands/new"),
  check: () => import("./commands/check"),
  vo: () => import("./commands/vo"),
  timing: () => import("./commands/timing"),
  image: () => import("./commands/image"),
  frames: () => import("./commands/frames"),
  music: () => import("./commands/music"),
  foley: () => import("./commands/foley"),
  sfx: () => import("./commands/sfx"),
  voices: () => import("./commands/voices"),
  render: () => import("./commands/render"),
  qa: () => import("./commands/qa"),
  blender: () => import("./commands/blender"),
  review: () => import("./commands/review"),
  shots: () => import("./commands/shots"),
  three: () => import("./commands/three"),
};

async function help(): Promise<string> {
  const lines = ["usage: node reel.mjs <command> [args]", "", "commands:"];
  for (const [name, load] of Object.entries(COMMANDS)) lines.push(`  ${name.padEnd(8)} ${(await load()).summary}`);
  lines.push(`  ${"help".padEnd(8)} this list`, "", "Exit codes: 0 ok, 1 gate/QA/job failure, 2 usage error.");
  return lines.join("\n");
}

/** Run one command line; returns the exit code. Errors are printed here and nowhere else. */
export async function main(argv: string[]): Promise<number> {
  loadEnv();
  const [name, ...rest] = argv;
  if (!name || name === "help" || name === "--help" || name === "-h") {
    console.log(await help());
    return 0;
  }
  const load = COMMANDS[name];
  if (!load) {
    console.error(`unknown command "${name}"\n\n${await help()}`);
    return 2;
  }
  try {
    return await (await load()).run(rest);
  } catch (e) {
    if (e instanceof UsageError) {
      console.error(e.message);
      return 2;
    }
    if (e instanceof ReelError) {
      console.error(`error: ${e.message}`);
      return 1;
    }
    console.error(e);
    return 1;
  }
}

const invokedDirectly = (() => {
  try {
    return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (invokedDirectly) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
