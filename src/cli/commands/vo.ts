import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RULES, scriptOf } from "../../schema";
import { modelDefaults } from "../../lib/env";
import { ReelError } from "../../lib/errors";
import { duration, toWav48 } from "../../lib/ffmpeg";
import { beatsGates, formatGate, gatesFailed, loadReelData, voGates } from "../../lib/gates";
import { OpenRouter } from "../../lib/openrouter";
import { loadCaptions, loadReelSpec } from "../../lib/spec";
import { scriptWords } from "../../lib/timing";
import { beatTable, existingReel, logAsset, needPositional, parse, show, today } from "../util";
import { writeTiming } from "./timing";

export const summary = "synthesise the voice-over from reel.yaml and derive captions + timing.json";
const usage = "reel vo <slug> [--model M] [--voice V] [--dry-run]";

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(
    argv,
    { model: { type: "string" }, voice: { type: "string" }, "dry-run": { type: "boolean" } },
    usage,
  );
  needPositional(positionals, 1, usage);
  const dir = existingReel(positionals[0]);
  const spec = loadReelSpec(dir);

  const beats = beatsGates(loadReelData(dir));
  if (gatesFailed(beats)) {
    for (const r of beats.filter((x) => x.status === "fail")) console.error(formatGate(r));
    console.error("fix the beats gates before recording the voice-over");
    return 1;
  }

  const script = scriptOf(spec);
  writeFileSync(join(dir, "vo.txt"), `${script}\n`, "utf-8");
  const words = scriptWords(spec).length;
  const budget = spec.length.target_s - RULES.voBudgetMarginS;
  if (values["dry-run"]) {
    console.log(script);
    console.log(`\n${words} words, about ${(words / RULES.wordsPerSecond).toFixed(1)}s at ${RULES.wordsPerSecond} w/s; budget ${budget.toFixed(1)}s`);
    return 0;
  }

  const audioDir = join(dir, "audio");
  const wav = join(audioDir, "vo.wav");
  const voWords = join(audioDir, "vo_words.json");
  if (spec.voice.source === "none") throw new ReelError('voice.source is "none" in reel.yaml: there is no voice-over to make');
  if (spec.voice.source === "recorded") {
    if (!existsSync(wav) || !existsSync(voWords)) {
      throw new ReelError(`voice.source is "recorded": put the recording at ${show(wav)} and its word timings at ${show(voWords)}`);
    }
    console.log("[vo] recorded voice-over: timing only");
  } else {
    const d = modelDefaults();
    const model = values.model ?? spec.voice.model ?? d.ttsModel;
    const voice = values.voice ?? spec.voice.voice ?? d.ttsVoice;
    const api = client ?? new OpenRouter();
    console.log(`[vo] ${model}, voice ${voice}, ${words} words`);
    const res = await api.speechWithTimestamps({ input: script, model, voice, instructions: spec.voice.instructions, speed: spec.voice.speed });
    mkdirSync(audioDir, { recursive: true });
    await toWav48(res.audioBytes, wav, res.pcm);
    writeFileSync(voWords, `${JSON.stringify(res.words, null, 1)}\n`, "utf-8");
    api.logCost("tts", model, show(wav), null);
    logAsset(dir, ["audio/vo.wav", `OpenRouter TTS ${model}, voice "${voice}"`, "generated", `narration, ${today()}`]);
    console.log(`[vo] ${show(wav)} (${(await duration(wav)).toFixed(1)}s)`);
  }

  const { timing } = writeTiming(dir, spec, loadCaptions(voWords));
  for (const line of beatTable(timing)) console.log(line);
  const gates = voGates(loadReelData(dir));
  const failures = gates.filter((g) => g.status === "fail");
  for (const g of failures) console.log(formatGate(g));
  return failures.length ? 1 : 0;
}
