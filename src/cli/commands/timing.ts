import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ReelSpec, Timing, Word } from "../../schema";
import { RULES } from "../../schema";
import { SpecError } from "../../lib/errors";
import { loadCaptions, loadReelSpec } from "../../lib/spec";
import { readWav, setPauses, writeWav } from "../../lib/splice";
import { alignScriptToWords, computeTiming, isSilent } from "../../lib/timing";
import { beatTable, existingReel, needPositional, parse, show } from "../util";

export const summary = "recompute audio/captions.json and timing.json from audio/vo_words.json (and set the hold_s pauses)";
const usage = "reel timing <slug>";

/** Derive and write audio/captions.json (global timeline) and timing.json. */
export function writeTiming(dir: string, spec: ReelSpec, rawWords: Word[]): { timing: Timing; captions: Word[] } {
  const result = computeTiming(spec, rawWords);
  mkdirSync(join(dir, "audio"), { recursive: true });
  writeFileSync(join(dir, "audio", "captions.json"), `${JSON.stringify(result.captions, null, 1)}\n`, "utf-8");
  writeFileSync(join(dir, "timing.json"), `${JSON.stringify(result.timing, null, 2)}\n`, "utf-8");
  return result;
}

/** Put the hold_s pauses of a generated voice-over into audio/vo.wav and audio/vo_words.json (the last voiced beat's is picture only). */
export function writeHolds(dir: string, spec: ReelSpec): void {
  const wav = join(dir, "audio", "vo.wav");
  const file = join(dir, "audio", "vo_words.json");
  if (spec.voice.source !== "tts" || !existsSync(wav) || !existsSync(file)) return;
  const voiced = spec.beats.map((b, i) => ({ b, i })).filter(({ b }) => !isSilent(b));
  if (!voiced.slice(0, -1).some(({ b }) => b.hold_s !== undefined)) return;
  const { words, ranges } = alignScriptToWords(spec, loadCaptions(file));
  const pauses = voiced.slice(0, -1).flatMap(({ b, i }) => (b.hold_s === undefined ? [] : [{ after: ranges[i]![1] - 1, seconds: b.hold_s + RULES.holdLeadS }]));
  const old = readWav(wav);
  const take = setPauses({ samples: old.samples, words }, pauses, old.rate);
  if (take.samples === old.samples) return;
  writeWav(wav, take.samples, old.rate);
  writeFileSync(file, `${JSON.stringify(take.words, null, 1)}\n`, "utf-8");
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
  writeHolds(dir, spec);
  const src = wordSource(dir, spec);
  const { timing } = writeTiming(dir, spec, src.words);
  console.log(`[timing] from ${show(src.file)}`);
  for (const line of beatTable(timing)) console.log(line);
  console.log(`[timing] wrote ${show(join(dir, "timing.json"))} and ${show(join(dir, "audio", "captions.json"))}`);
  return 0;
}
