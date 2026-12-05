import { join, resolve } from "node:path";
import { modelDefaults } from "../../lib/env";
import { SpecError, UsageError } from "../../lib/errors";
import { duration, toWav48 } from "../../lib/ffmpeg";
import { OpenRouter } from "../../lib/openrouter";
import { loadReelSpec } from "../../lib/spec";
import { existingReel, logAsset, num, parse, show, today } from "../util";

export const summary = "generate a music bed (from reel.yaml music.prompt, or --prompt)";
const usage = 'reel music <slug> [--full] [--seed N]   |   reel music --prompt "..." -o <path> [--full] [--seed N]';

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(
    argv,
    { full: { type: "boolean" }, seed: { type: "string" }, prompt: { type: "string" }, out: { type: "string", short: "o" }, model: { type: "string" } },
    usage,
  );
  let prompt: string;
  let out: string;
  let dir: string | undefined;
  if (values.prompt !== undefined) {
    if (positionals.length || !values.out) throw new UsageError(`usage: ${usage}`);
    prompt = values.prompt;
    out = resolve(values.out);
  } else {
    if (positionals.length !== 1) throw new UsageError(`usage: ${usage}`);
    dir = existingReel(positionals[0]);
    const spec = loadReelSpec(dir);
    if (!spec.music.prompt) throw new SpecError("reel.yaml has no music.prompt (mood, genre, tempo; never name artists or songs)");
    prompt = spec.music.prompt;
    out = join(dir, "audio", "music.wav");
  }
  if (!out.toLowerCase().endsWith(".wav")) out = `${out.replace(/\.[^./\\]*$/, "")}.wav`;
  const d = modelDefaults();
  const model = values.model ?? (values.full ? d.musicFullModel : d.musicModel);
  const api = client ?? new OpenRouter();
  console.log(`[music] ${model}`);
  const res = await api.music({ prompt, model, seed: num(values.seed, "--seed") });
  await toWav48(res.audioBytes, out, res.pcm);
  api.logCost("music", model, show(out), res.cost);
  if (dir) logAsset(dir, ["audio/music.wav", `OpenRouter music ${model}`, "generated", `music bed, ${today()}`]);
  console.log(`[music] ${show(out)}  (${(await duration(out)).toFixed(1)}s)${res.cost !== null ? `  ($${res.cost.toFixed(4)})` : ""}`);
  return 0;
}
