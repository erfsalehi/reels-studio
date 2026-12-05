import { formatGate, gatesFailed, loadReelData, runGates, STAGES, type Stage } from "../../lib/gates";
import { UsageError } from "../../lib/errors";
import { existingReel, needPositional, parse } from "../util";

export const summary = "run the stage gates on a reel (PASS/FAIL/WARN/SKIP per gate)";
const usage = `reel check <slug> [--stage ${STAGES.join("|")}]`;

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(argv, { stage: { type: "string" } }, usage);
  needPositional(positionals, 1, usage);
  const dir = existingReel(positionals[0]);
  let stages: readonly Stage[] = STAGES;
  if (values.stage !== undefined) {
    if (!(STAGES as readonly string[]).includes(values.stage)) throw new UsageError(`unknown stage "${values.stage}"\nusage: ${usage}`);
    stages = [values.stage as Stage];
  }
  const results = runGates(loadReelData(dir), stages);
  for (const r of results) console.log(formatGate(r));
  const failed = gatesFailed(results);
  console.log(failed ? "GATES FAILED" : "GATES PASSED");
  return failed ? 1 : 0;
}
