import type { Word } from "../schema";
import { ApiError } from "./errors";
import type { SpeechRequest, SpeechResult } from "./openrouter";

/*
 * Gemini text-to-speech called on Google's own API with GEMINI_API_KEY, instead of through OpenRouter.
 * Request and response follow https://ai.google.dev/gemini-api/docs/generate-content/speech-generation
 * (Gemini 3.8 TTS): the text is read out word for word, the direction goes in `speech_metadata.style`,
 * and the answer is a 24 kHz mono 16-bit WAV in base64.
 */

export const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta";

/** The key for Google's API, if one is set. Only this name: a GOOGLE_API_KEY kept for something else must not reroute the voice. */
export const geminiKey = (env: NodeJS.ProcessEnv = process.env): string | undefined => env.GEMINI_API_KEY || undefined;

/** Voice models Google serves itself: OpenRouter's "google/gemini-…-tts" ids, or the bare Google id. */
export const isGeminiTts = (model: string): boolean => /^(google\/)?gemini-.*tts/.test(model);

/** Google's model id for an OpenRouter one: "google/gemini-3.8-flash-tts" -> "gemini-3.8-flash-tts". */
export const geminiModelId = (model: string): string => model.replace(/^google\//, "");

export type RequestFn = (url: string, init: RequestInit, timeoutMs: number, label?: string, service?: string) => Promise<Response>;

/** The generateContent body for one single-speaker take. */
export function geminiSpeechBody(req: SpeechRequest): Record<string, unknown> {
  // the text is a verbatim transcript; tone and pace are metadata, never part of it
  const style = [req.instructions?.trim(), req.speed && req.speed !== 1 ? `Speak at about ${req.speed}x normal pace.` : ""].filter(Boolean).join(" ");
  return {
    contents: [{ role: "user", parts: [style ? { text: req.input, speech_metadata: { style } } : { text: req.input }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: req.voice } } },
  };
}

/** One take from Google's API. `request` is a retrying fetch (OpenRouter.request). */
export async function geminiSpeech(req: SpeechRequest, key: string, request: RequestFn): Promise<SpeechResult> {
  const model = geminiModelId(req.model);
  const res = await request(
    `${GEMINI_API}/models/${model}:generateContent`,
    { method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(geminiSpeechBody(req)) },
    300_000,
    `${model}:generateContent`,
    "Gemini",
  );
  const json = (await res.json()) as {
    candidates?: { finishReason?: string; content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[];
    promptFeedback?: { blockReason?: string };
  };
  const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part?.inlineData?.data) {
    const why = json.promptFeedback?.blockReason ?? json.candidates?.[0]?.finishReason ?? "no audio in the answer";
    throw new ApiError(`Gemini ${model} returned no audio (${why})`);
  }
  const audioBytes = new Uint8Array(Buffer.from(part.inlineData.data, "base64"));
  // 3.8 answers with a WAV; older models with headerless 24 kHz PCM, which `pcm` describes
  return { audioBytes, mediaType: part.inlineData.mimeType ?? "", pcm: { rate: 24000, channels: 1 } };
}

const PHRASE_END = /[.!?…,،؛:؟]["'»)]*$/;
const letterCount = (w: string) => (w.match(/[\p{L}\p{N}]/gu) ?? []).length;

/**
 * Word timings worked out from the audio alone, for when there is no transcription service to time it
 * (a Gemini key without an OpenRouter key). The take says exactly `text`, so: find where there is sound
 * (10 ms windows above 4% of the peak), take the longest pauses as the breaks between the text's phrases
 * (it breaks at punctuation), and inside each phrase give every word a share of the sounding time in
 * proportion to its letters. Good to a few tenths of a second, which is enough for captions; a transcript
 * (Scribe through OpenRouter) is more exact and is used whenever that key is set.
 */
export function estimateWordTimings(text: string, samples: Int16Array, rate: number): Word[] {
  const tokens = text.split(/\s+/).filter((t) => letterCount(t) > 0);
  if (!tokens.length) return [];
  const win = Math.max(1, Math.round(rate * 0.01));
  const n = Math.ceil(samples.length / win);
  const level = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = Math.abs(samples[i]);
    if (v > level[Math.floor(i / win)]) level[Math.floor(i / win)] = v;
    if (v > peak) peak = v;
  }
  if (peak === 0) throw new ApiError("the voice-over is silent: there is nothing to time the words against");
  const loud = Array.from(level, (v) => v > peak * 0.04);
  const first = loud.indexOf(true);
  const last = loud.lastIndexOf(true);
  // pauses of at least 0.15 s between the first and the last sound, as [start, end) windows
  const pauses: [number, number][] = [];
  for (let i = first; i <= last; i++) {
    if (loud[i]) continue;
    let j = i;
    while (j <= last && !loud[j]) j++;
    if (j - i >= 15) pauses.push([i, j]);
    i = j;
  }
  const phrases: string[][] = [[]];
  for (const t of tokens) {
    phrases[phrases.length - 1].push(t);
    if (PHRASE_END.test(t)) phrases.push([]);
  }
  if (!phrases[phrases.length - 1].length) phrases.pop();
  // the phrase breaks are the longest pauses; with fewer pauses than breaks, the last phrases share a span
  const breaks = [...pauses].sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, phrases.length - 1).sort((a, b) => a[0] - b[0]);
  const spans: [number, number][] = [];
  let from = first;
  for (const [a, b] of breaks) {
    spans.push([from, a]);
    from = b;
  }
  spans.push([from, last + 1]);
  const groups = spans.map((_, i) => (i < spans.length - 1 ? phrases[i] : phrases.slice(i).flat()));

  const sec = (w: number) => Math.round(((w * win) / rate) * 1000) / 1000;
  const out: Word[] = [];
  groups.forEach((words, g) => {
    const [a, b] = spans[g];
    // sounding windows of this span, in order: a word's share of them is its time
    const sounding: number[] = [];
    for (let i = a; i < b; i++) if (loud[i]) sounding.push(i);
    const weights = words.map((w) => letterCount(w) + 1);
    const total = weights.reduce((x, y) => x + y, 0);
    // word k takes the sounding windows [cut(k), cut(k + 1)): the cuts only move forward, so words never overlap
    let done = 0;
    let at = 0;
    words.forEach((w, k) => {
      done += weights[k];
      const left = words.length - 1 - k;
      const next = Math.max(at + 1, Math.min(sounding.length - left, Math.round((done / total) * sounding.length)));
      const i1 = Math.min(sounding.length, next) - 1;
      const i0 = Math.min(at, i1);
      out.push({ text: w, start: sec(sounding[i0]), end: sec(sounding[i1] + 1) });
      at = next;
    });
  });
  return out;
}
