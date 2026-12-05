import { resolve } from "node:path";
import { modelDefaults } from "../../lib/env";
import { UsageError } from "../../lib/errors";
import { OpenRouter } from "../../lib/openrouter";
import { needPositional, num, parse, show } from "../util";

export const summary = "generate one image from a prompt";
const usage = 'reel image "<prompt>" -o <path> [--ref p ...] [--model M] [--aspect 9:16] [--resolution 2K] [--n 1]';

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(
    argv,
    {
      out: { type: "string", short: "o" },
      ref: { type: "string", multiple: true },
      model: { type: "string" },
      aspect: { type: "string" },
      resolution: { type: "string" },
      n: { type: "string" },
    },
    usage,
  );
  needPositional(positionals, 1, usage);
  if (!values.out) throw new UsageError(`-o <path> is required\nusage: ${usage}`);
  const d = modelDefaults();
  const res = await (client ?? new OpenRouter()).image({
    prompt: positionals[0],
    out: resolve(values.out),
    model: values.model ?? d.imageModel,
    aspect: values.aspect ?? d.imageAspect,
    // An empty --resolution leaves it to the model.
    resolution: values.resolution === undefined ? d.imageResolution : values.resolution || undefined,
    refs: (values.ref ?? []).map((r) => resolve(r)),
    n: num(values.n, "--n") ?? 1,
  });
  console.log(`[image] ${res.files.map(show).join(", ")}${res.cost !== null ? `  ($${res.cost.toFixed(4)})` : ""}`);
  return 0;
}
