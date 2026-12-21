import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RULES, scriptOf, ttsScriptOf, type ReelSpec, type Word } from "../../schema";
import { modelDefaults } from "../../lib/env";
import { ReelError, UsageError } from "../../lib/errors";
import { duration, ffmpeg, toWav48 } from "../../lib/ffmpeg";
import { beatsGates, formatGate, gatesFailed, loadReelData, voGates } from "../../lib/gates";
import { alignTextToTranscript } from "../../lib/align";
import { estimateWordTimings, geminiKey, geminiSpeech, isGeminiTts } from "../../lib/gemini";
import { OpenRouter, returnsWordTimings, type SpeechRequest } from "../../lib/openrouter";
import { loadCaptions, loadReelSpec } from "../../lib/spec";
import { readWav, spliceBeats, writeWav, type Retake } from "../../lib/splice";
import { alignScriptToWords, scriptWords } from "../../lib/timing";
import { beatTable, existingReel, logAsset, needPositional, parse, show, today } from "../util";
import { writeHolds, writeTiming } from "./timing";

export const summary = "synthesise the voice-over from reel.yaml and derive captions + timing.json";
const usage = "reel vo <slug> [--beats b1,b2] [--model M] [--voice V] [--provider openrouter|gemini] [--local-timing] [--dry-run]";

/** Which service makes the take: "auto" uses Google's API for a Gemini voice when GEMINI_API_KEY is set, OpenRouter otherwise. */
export type VoiceProvider = "auto" | "openrouter" | "gemini";
export function voiceProvider(flag: string | undefined, env: NodeJS.ProcessEnv = process.env): VoiceProvider {
  const v = (flag ?? env.REEL_TTS_PROVIDER ?? "auto").toLowerCase();
  if (v !== "auto" && v !== "openrouter" && v !== "gemini") throw new UsageError(`--provider (or REEL_TTS_PROVIDER) is "${v}"; use openrouter, gemini or auto`);
  return v;
}

/** Silence between two speakers when beats have different voices. */
export const SPEAKER_GAP_S = 0.15;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

type Beats = ReelSpec["beats"];
/** Consecutive voiced beats that share a voice and direction: one TTS call each. Silent beats are left out. */
export function voiceRuns(spec: Pick<ReelSpec, "beats">, fallback: string, direction?: string): { voice: string; instructions?: string; beats: Beats }[] {
  const runs: { voice: string; instructions?: string; beats: Beats }[] = [];
  for (const b of spec.beats) {
    if (!b.vo.trim()) continue;
    const v = b.voice ?? fallback;
    const ins = b.instructions ?? direction;
    const last = runs[runs.length - 1];
    if (last && last.voice === v && last.instructions === ins) last.beats.push(b);
    else runs.push({ voice: v, instructions: ins, beats: [b] });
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

/** Who makes the take and who times it, for this model with the keys that are set. */
export function voicePlan(api: OpenRouter, model: string, sttModel: string, provider: VoiceProvider = "auto"): { tts: "gemini" | "openrouter"; timing: string } {
  if (provider === "gemini") {
    if (!isGeminiTts(model)) throw new ReelError(`--provider gemini needs a Gemini voice model (google/gemini-…-tts); this one is ${model}`);
    if (!geminiKey()) throw new ReelError("GEMINI_API_KEY is not set. Add it to .env in the repo root (see .env.example); get one at https://aistudio.google.com/apikey");
  }
  const tts = provider !== "openrouter" && isGeminiTts(model) && geminiKey() ? "gemini" : "openrouter";
  if (tts === "openrouter") return { tts, timing: returnsWordTimings(model) ? "" : sttModel };
  return { tts, timing: api.hasKey() ? sttModel : "the pauses in the audio (estimate)" };
}

/**
 * One TTS call to a 48 kHz WAV at `out`, with its word timings. Models that return timings (ElevenLabs) give
 * them in the same call; the rest (Gemini) are transcribed with word timestamps by `sttModel`, and those
 * times are aligned letter by letter onto the exact text sent, so the words kept are the script's own.
 * With GEMINI_API_KEY set, a Gemini voice is made on Google's own API; if there is then no OpenRouter key
 * to transcribe with, the words are timed from the pauses in the audio.
 */
export async function synthesise(api: OpenRouter, req: SpeechRequest, out: string, sttModel: string, provider: VoiceProvider = "auto"): Promise<Word[]> {
  const plan = voicePlan(api, req.model, sttModel, provider);
  if (plan.tts === "gemini") {
    const res = await geminiSpeech(req, geminiKey()!, api.request.bind(api));
    await toWav48(res.audioBytes, out, res.pcm);
    api.logCost("tts", `${req.model} (Gemini API)`, show(out), null);
    if (!api.hasKey()) {
      const audio = readWav(out);
      return estimateWordTimings(req.input, audio.samples, audio.rate);
    }
  } else if (returnsWordTimings(req.model)) {
    const res = await api.speechWithTimestamps(req);
    await toWav48(res.audioBytes, out, res.pcm);
    api.logCost("tts", req.model, show(out), null);
    return res.words;
  } else {
    const res = await api.speech(req);
    await toWav48(res.audioBytes, out, res.pcm);
    api.logCost("tts", req.model, show(out), null);
  }
  const heard = await api.transcribeWords(new Uint8Array(readFileSync(out)), "wav", sttModel);
  api.logCost("stt", sttModel, show(out), heard.cost);
  return alignTextToTranscript(req.input, heard.words);
}

export async function run(argv: string[], client?: OpenRouter): Promise<number> {
  const { values, positionals } = parse(
    argv,
    { beats: { type: "string" }, model: { type: "string" }, voice: { type: "string" }, provider: { type: "string" }, "local-timing": {type:"boolean"}, "dry-run": { type: "boolean" } },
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
  if (values.beats && spec.voice.source !== "tts") throw new ReelError("--beats re-records a generated voice-over; this reel's voice.source is not tts");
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
    // Explicit Gemini-only runs fail closed if the direct key is missing.
    // An empty router key selects the offline alignment path after synthesis.
    const local = values["local-timing"] || spec.voice.local_timing;
    if (local && values.provider === "openrouter") throw new UsageError("--local-timing requires Gemini");
    const api = local ? new OpenRouter({ apiKey: "", attempts: 1 }) : client ?? new OpenRouter();
    const stt = d.sttModel;
    const runs = voiceRuns(spec, voice, spec.voice.instructions);
    const provider = local ? "gemini" : voiceProvider(values.provider);
    const plan = voicePlan(api, model, stt, provider);
    const how = `${plan.tts === "gemini" ? " on the Gemini API" : ""}${plan.timing ? ` (timed by ${plan.timing})` : ""}`;
    mkdirSync(audioDir, { recursive: true });
    if (values.beats) {
      if (!existsSync(wav) || !existsSync(voWords)) throw new ReelError("--beats needs an existing voice-over: run `reel vo` without it first");
      const ids = values.beats.split(",").map((x) => x.trim()).filter(Boolean);
      const voicedBeats = spec.beats.filter((b) => b.vo.trim());
      const unknown = ids.filter((id) => !voicedBeats.some((b) => b.id === id));
      if (unknown.length || !ids.length) throw new ReelError(`no voiced beat "${unknown.join(", ")}"; this reel has ${voicedBeats.map((b) => b.id).join(", ")}`);
      const old = readWav(wav);
      // throws when the script no longer matches the recording, so kept beats always say what reel.yaml says
      const { words: oldWords, ranges } = alignScriptToWords(spec, loadCaptions(voWords));
      const counts = ranges.flatMap((r) => (r ? [r[1] - r[0]] : []));
      const groups: Beats[] = [];
      voicedBeats.forEach((b, i) => {
        if (!ids.includes(b.id)) return;
        if (i && ids.includes(voicedBeats[i - 1].id)) groups[groups.length - 1].push(b);
        else groups.push([b]);
      });
      const tmp = mkdtempSync(join(tmpdir(), "reel-vo-"));
      try {
        const retakes: Retake[] = [];
        for (const [k, r] of groups.flatMap((beats) => voiceRuns({ beats }, voice, spec.voice.instructions)).entries()) {
          console.log(`[vo] ${model}, voice ${r.voice}: ${r.beats.map((b) => b.id).join(", ")} again${how}`);
          const part = join(tmp, `part_${k}.wav`);
          const timed = await synthesise(api, { input: ttsScriptOf({ beats: r.beats }), model, voice: r.voice, instructions: r.instructions, speed: spec.voice.speed }, part, stt, provider);
          const audio = readWav(part);
          if (audio.rate !== old.rate) throw new ReelError(`the new take is ${audio.rate} Hz, the old one ${old.rate} Hz`);
          const first = voicedBeats.indexOf(r.beats[0]);
          retakes.push({ samples: audio.samples, words: alignScriptToWords({ beats: r.beats }, timed).words, first, last: first + r.beats.length - 1 });
        }
        const joined = spliceBeats({ samples: old.samples, words: oldWords }, counts, retakes, old.rate);
        writeWav(wav, joined.samples, old.rate);
        writeFileSync(voWords, `${JSON.stringify(joined.words, null, 1)}\n`, "utf-8");
      } finally {
        rmSync(tmp, { recursive: true, force: true });
      }
    } else if (runs.length === 1) {
      console.log(`[vo] ${model}, voice ${runs[0].voice}, ${words} words${how}`);
      const timed = await synthesise(api, { input: voiced, model, voice: runs[0].voice, instructions: runs[0].instructions, speed: spec.voice.speed }, wav, stt, provider);
      writeFileSync(voWords, `${JSON.stringify(timed, null, 1)}\n`, "utf-8");
    } else {
      // One call per run of same-voice beats, joined with a short breath between speakers.
      const tmp = mkdtempSync(join(tmpdir(), "reel-vo-"));
      try {
        const parts: string[] = [];
        const all: Word[] = [];
        let offset = 0;
        for (const [k, r] of runs.entries()) {
          const input = ttsScriptOf({ beats: r.beats });
          console.log(`[vo] ${model}, voice ${r.voice}: ${r.beats.map((b) => b.id).join(", ")}${how}`);
          const part = join(tmp, `part_${k}.wav`);
          const timed = await synthesise(api, { input, model, voice: r.voice, instructions: r.instructions, speed: spec.voice.speed }, part, stt, provider);
          const len = await duration(part);
          for (const w of timed) all.push({ ...w, start: round3(w.start + offset), end: round3(w.end + offset) });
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
    writeHolds(dir, spec);
    const voices = [...new Set(runs.map((r) => r.voice))].map((v) => `"${v}"`).join(", ");
    logAsset(dir, ["audio/vo.wav", `${plan.tts === "gemini" ? "Gemini API" : "OpenRouter"} TTS ${model}, voice ${voices}${plan.timing ? `, timed by ${plan.timing}` : ""}`, "generated", `narration${values.beats ? ` (beats ${values.beats} re-recorded)` : ""}, ${today()}`]);
    console.log(`[vo] ${show(wav)} (${(await duration(wav)).toFixed(1)}s)`);
  }

  const { timing } = writeTiming(dir, spec, loadCaptions(voWords));
  for (const line of beatTable(timing)) console.log(line);
  const gates = voGates(loadReelData(dir));
  const failures = gates.filter((g) => g.status === "fail");
  for (const g of failures) console.log(formatGate(g));
  return failures.length ? 1 : 0;
}
