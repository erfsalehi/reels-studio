import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReelSpec, Timing, Word } from "../../schema";
import { SpecError } from "../../lib/errors";
import { loadCaptions, loadReelSpec } from "../../lib/spec";
import { computeTiming, isSilent } from "../../lib/timing";
import { beatTable, existingReel, needPositional, parse, show } from "../util";

export const summary = "recompute audio/captions.json and timing.json from audio/vo_words.json";
const usage = "reel timing <slug>";

/** Derive and write audio/captions.json (global timeline) and timing.json. */
export function writeTiming(dir: string, spec: ReelSpec, rawWords: Word[]): { timing: Timing; captions: Word[] } {
  const result = computeTiming(spec, rawWords);
  mkdirSync(join(dir, "audio"), { recursive: true });
  writeFileSync(join(dir, "audio", "captions.json"), `${JSON.stringify(result.captions, null, 1)}\n`, "utf-8");
  writeFileSync(join(dir, "timing.json"), `${JSON.stringify(result.timing, null, 2)}\n`, "utf-8");
  return result;
}

/** audio/vo_words.json, or (legacy) audio/captions.json when the reel opens with a voiced beat. */
export function wordSource(dir: string, spec: ReelSpec): { file: string; words: Word[] } {
  const voWords = join(dir, "audio", "vo_words.json");
  if (existsSync(voWords)) return { file: voWords, words: loadCaptions(voWords) };
  const captions = join(dir, "audio", "captions.json");
  if (existsSync(captions) && spec.beats.length && !isSilent(spec.beats[0])) return { file: captions, words: loadCaptions(captions) };
  throw new SpecError(`${voWords} not found: run \`reel vo\` first`);
}

export async function run(argv: string[]): Promise<number> {
  const { positionals } = parse(argv, {}, usage);
  needPositional(positionals, 1, usage);
  const dir = existingReel(positionals[0]);
  const spec = loadReelSpec(dir);
  const src = wordSource(dir, spec);
  const { timing } = writeTiming(dir, spec, src.words);
  console.log(`[timing] from ${show(src.file)}`);
  for (const line of beatTable(timing)) console.log(line);
  console.log(`[timing] wrote ${show(join(dir, "timing.json"))} and ${show(join(dir, "audio", "captions.json"))}`);
  return 0;
}
