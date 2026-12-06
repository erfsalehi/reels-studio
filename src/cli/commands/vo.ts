import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RULES, scriptOf, ttsScriptOf, type ReelSpec, type Word } from "../../schema";
import { modelDefaults } from "../../lib/env";
import { ReelError } from "../../lib/errors";
import { duration, ffmpeg, toWav48 } from "../../lib/ffmpeg";
import { beatsGates, formatGate, gatesFailed, loadReelData, voGates } from "../../lib/gates";
import { OpenRouter } from "../../lib/openrouter";
import { loadCaptions, loadReelSpec } from "../../lib/spec";
import { scriptWords } from "../../lib/timing";
import { beatTable, existingReel, logAsset, needPositional, parse, show, today } from "../util";
import { writeTiming } from "./timing";

export const summary = "synthesise the voice-over from reel.yaml and derive captions + timing.json";
const usage = "reel vo <slug> [--model M] [--voice V] [--dry-run]";

/** Silence between two speakers when beats have different voices. */
export const SPEAKER_GAP_S = 0.15;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

type Beats = ReelSpec["beats"];
/** Consecutive voiced beats that share a voice: one TTS call each. Silent beats are left out. */
export function voiceRuns(spec: Pick<ReelSpec, "beats">, fallback: string): { voice: string; beats: Beats }[] {
  const runs: { voice: string; beats: Beats }[] = [];
  for (const b of spec.beats) {
    if (!b.vo.trim()) continue;
    const v = b.voice ?? fallback;
    const last = runs[runs.length - 1];
    if (last && last.voice === v) last.beats.push(b);
    else runs.push({ voice: v, beats: [b] });
  }
  return runs;
}

/** Join 48 kHz mono WAVs with `gap` seconds of silence between them. */
async function concatWithGaps(parts: string[], gap: number, out: string): Promise<void> {
  const inputs: string[] = [];
  const labels: string[] = [];
  parts.forEach((p, i) => {
    inputs.push("-i", p);
    labels.push(`[a${i}]`);
    if (i < parts.length - 1) labels.push("[gap]");
  });
  const n = parts.length;
  const fmt = parts.map((_, i) => `[${i}:a]aformat=sample_rates=48000:channel_layouts=mono[a${i}]`).join(";");
  // one silence source split into the gaps it needs
  const gaps = n - 1;
  const silence = `aevalsrc=0:s=48000:c=mono:d=${gap},asplit=${gaps}${Array.from({ length: gaps }, (_, i) => `[g${i}]`).join("")}`;
  let g = 0;
  const chain = labels.map((l) => (l === "[gap]" ? `[g${g++}]` : l)).join("");
  const graph = `${fmt};${silence};${chain}concat=n=${labels.length}:v=0:a=1[out]`;
  await ffmpeg([...inputs, "-filter_complex", graph, "-map", "[out]", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", out]);
}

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
  const voiced = ttsScriptOf(spec);
  if (values["dry-run"]) {
    console.log(script);
    if (voiced !== script) console.log(`
sent to the voice model (with vowel marks):
${voiced}`);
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
    const runs = voiceRuns(spec, voice);
    mkdirSync(audioDir, { recursive: true });
    if (runs.length === 1) {
      console.log(`[vo] ${model}, voice ${voice}, ${words} words`);
      const res = await api.speechWithTimestamps({ input: voiced, model, voice, instructions: spec.voice.instructions, speed: spec.voice.speed });
      await toWav48(res.audioBytes, wav, res.pcm);
      writeFileSync(voWords, `${JSON.stringify(res.words, null, 1)}\n`, "utf-8");
      api.logCost("tts", model, show(wav), null);
    } else {
      // One call per run of same-voice beats, joined with a short breath between speakers.
      const tmp = mkdtempSync(join(tmpdir(), "reel-vo-"));
      try {
        const parts: string[] = [];
        const all: Word[] = [];
        let offset = 0;
        for (const [k, r] of runs.entries()) {
          const input = ttsScriptOf({ beats: r.beats });
          console.log(`[vo] ${model}, voice ${r.voice}: ${r.beats.map((b) => b.id).join(", ")}`);
          const res = await api.speechWithTimestamps({ input, model, voice: r.voice, instructions: spec.voice.instructions, speed: spec.voice.speed });
          const part = join(tmp, `part_${k}.wav`);
          await toWav48(res.audioBytes, part, res.pcm);
          api.logCost("tts", model, `${show(wav)} (${r.voice})`, null);
          const len = await duration(part);
          for (const w of res.words) all.push({ ...w, start: round3(w.start + offset), end: round3(w.end + offset) });
          parts.push(part);
          offset += len;
          if (k < runs.length - 1) offset += SPEAKER_GAP_S;
        }
        await concatWithGaps(parts, SPEAKER_GAP_S, wav);
        writeFileSync(voWords, `${JSON.stringify(all, null, 1)}\n`, "utf-8");
      } finally {
        rmSync(tmp, { recursive: true, force: true });
      }
    }
    const voices = [...new Set(runs.map((r) => r.voice))].map((v) => `"${v}"`).join(", ");
    logAsset(dir, ["audio/vo.wav", `OpenRouter TTS ${model}, voice ${voices}`, "generated", `narration, ${today()}`]);
    console.log(`[vo] ${show(wav)} (${(await duration(wav)).toFixed(1)}s)`);
  }

  const { timing } = writeTiming(dir, spec, loadCaptions(voWords));
  for (const line of beatTable(timing)) console.log(line);
  const gates = voGates(loadReelData(dir));
  const failures = gates.filter((g) => g.status === "fail");
  for (const g of failures) console.log(formatGate(g));
  return failures.length ? 1 : 0;
}
