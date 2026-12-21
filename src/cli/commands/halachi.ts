import { spawnSync } from "node:child_process";
import { ROOT } from "../../lib/paths";

export const summary = "Hala Chi episode tools (JSON). Start with halachi tools.";
export async function run(argv: string[]) {
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "channels/chetoori/studio/main.mjs", ...(argv.length ? argv : ["tools"])],
    {
      cwd: ROOT,
      stdio: "inherit",
    },
  );
  if (result.error) throw result.error;
  return result.status ?? 1;
}
