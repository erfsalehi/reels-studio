import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { UsageError } from "../../lib/errors";
import { checkFrames, checkVideo, formatQa } from "../../lib/qa";
import { needPositional, num, parse } from "../util";

export const summary = "delivery QA for a finished MP4, or --frames for a rendered PNG sequence";
const usage = "reel qa <file.mp4> [--silent] [--min-s N] [--max-s N]   |   reel qa --frames <dir> [--expect-seconds S]";

export async function run(argv: string[]): Promise<number> {
  const { values, positionals } = parse(
    argv,
    {
      frames: { type: "boolean" },
      "expect-seconds": { type: "string" },
      silent: { type: "boolean" },
      "min-s": { type: "string" },
      "max-s": { type: "string" },
    },
    usage,
  );
  needPositional(positionals, 1, usage);
  const target = resolve(positionals[0]);
  if (!existsSync(target)) throw new UsageError(`${positionals[0]} not found`);
  const results = values.frames
    ? await checkFrames(target, { expectSeconds: num(values["expect-seconds"], "--expect-seconds") })
    : await checkVideo(target, { silent: values.silent, minS: num(values["min-s"], "--min-s"), maxS: num(values["max-s"], "--max-s") });
  const { lines, ok } = formatQa(results);
  for (const l of lines) console.log(l);
  return ok ? 0 : 1;
}
