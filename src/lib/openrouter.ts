import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { Word } from "../schema";
import { ApiError, ReelError } from "./errors";
import { logsDir } from "./paths";
import type { PcmFormat } from "./ffmpeg";

export const API = "https://openrouter.ai/api/v1";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ClientOptions {
  /** Defaults to process.env.OPENROUTER_API_KEY, read when the first paid request is made. */
  apiKey?: string;
  fetch?: FetchLike;
  /** Waits between retries; tests pass a no-op. */
  sleep?: (ms: number) => Promise<void>;
  /** Total attempts per request (first try included). */
  attempts?: number;
  /** First backoff delay; doubles each retry, plus up to 50% jitter. */
  backoffMs?: number;
  random?: () => number;
  baseUrl?: string;
  /** CSV cost log, or null to disable. Default logs/openrouter_costs.csv. */
  costLog?: string | null;
}

export interface ImageRequest {
  prompt: string;
  /** Output path; the extension follows the returned media type. With n > 1, files get _1, _2 ... */
  out: string;
  model: string;
  aspect?: string;
  resolution?: string;
  refs?: string[];
  n?: number;
}

export interface SpeechRequest {
  input: string;
  model: string;
  voice: string;
  instructions?: string;
  speed?: number;
}

export interface SpeechResult {
  audioBytes: Uint8Array;
  mediaType: string;
  /** Set when the bytes are headerless PCM. */
  pcm?: PcmFormat;
}

export interface TimedSpeechResult extends SpeechResult {
  /** Word timings relative to the start of the audio. */
  words: Word[];
}

export interface MusicRequest {
  prompt: string;
  model: string;
  seed?: number;
}

export interface MusicResult extends SpeechResult {
  cost: number | null;
}

const RETRY_STATUS = (s: number) => s === 429 || s >= 500;
const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const MIME_EXT: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const EXT_MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" };

export function dataUrl(path: string): string {
  const mime = EXT_MIME[extname(path).toLowerCase()] ?? "image/png";
  return `data:${mime};base64,${readFileSync(path).toString("base64")}`;
}

/** Seconds (or an HTTP date) from a Retry-After header, as milliseconds. */
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const secs = Number(header);
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000);
  const at = Date.parse(header);
  return Number.isFinite(at) ? Math.max(0, at - now) : null;
}

/** Speech models that return word timings with the audio (timestamp_granularities); others are timed by transcription. */
export const returnsWordTimings = (model: string) => model.startsWith("elevenlabs/");

/** Models that only return raw PCM from the speech endpoint. */
const pcmOnly = (model: string) => model.startsWith("google/") || model.startsWith("heygen/");

export class OpenRouter {
  private readonly fetchFn: FetchLike;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly attempts: number;
  private readonly backoffMs: number;
  private readonly random: () => number;
  private readonly baseUrl: string;
  private readonly costLog: string | null;

  constructor(private readonly opts: ClientOptions = {}) {
    this.fetchFn = opts.fetch ?? ((input, init) => fetch(input, init));
    this.sleep = opts.sleep ?? realSleep;
    this.attempts = opts.attempts ?? 4;
    this.backoffMs = opts.backoffMs ?? 1000;
    this.random = opts.random ?? Math.random;
    this.baseUrl = opts.baseUrl ?? API;
    this.costLog = opts.costLog === undefined ? join(logsDir(), "openrouter_costs.csv") : opts.costLog;
  }

  /** True when an OpenRouter key is available (set here or in the environment). */
  hasKey(): boolean {
    return !!(this.opts.apiKey ?? process.env.OPENROUTER_API_KEY);
  }

  private key(): string {
    const k = this.opts.apiKey ?? process.env.OPENROUTER_API_KEY;
    if (!k) {
      throw new ReelError(
        "OPENROUTER_API_KEY is not set. Add it to .env in the repo root (see .env.example); get one at https://openrouter.ai/settings/keys",
      );
    }
    return k;
  }

  /**
   * fetch with retry: 429, 5xx and network errors/timeouts are retried with exponential backoff
   * and jitter (Retry-After wins when present); other 4xx fail at once.
   */
  async request(url: string, init: RequestInit, timeoutMs: number, label = url, service = "OpenRouter"): Promise<Response> {
    let lastError = "";
    for (let attempt = 1; attempt <= this.attempts; attempt++) {
      let delay: number | null = null;
      try {
        const res = await this.fetchFn(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
        if (res.ok) return res;
        const detail = (await res.text().catch(() => "")).slice(0, 800);
        lastError = `${service} ${res.status} on ${label}: ${detail}`;
        if (!RETRY_STATUS(res.status)) throw new ApiError(lastError, res.status);
        delay = retryAfterMs(res.headers.get("retry-after"));
        if (attempt === this.attempts) throw new ApiError(lastError, res.status);
      } catch (e) {
        if (e instanceof ApiError) throw e;
        const err = e as Error;
        lastError =
          err.name === "TimeoutError" || err.name === "AbortError"
            ? `timed out after ${Math.round(timeoutMs / 1000)}s on ${label}`
            : `network error on ${label}: ${err.message}`;
        if (attempt === this.attempts) throw new ApiError(lastError);
      }
      const backoff = this.backoffMs * 2 ** (attempt - 1) * (1 + this.random() * 0.5);
      await this.sleep(delay ?? backoff);
    }
    throw new ApiError(lastError);
  }

  private post(path: string, body: unknown, timeoutMs = 300_000): Promise<Response> {
    return this.request(
      `${this.baseUrl}${path}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${this.key()}`, "Content-Type": "application/json", "X-Title": "Animation Studio" },
        body: JSON.stringify(body),
      },
      timeoutMs,
      path,
    );
  }

  /** Download a result URL (signed link: no auth header). */
  private async download(url: string): Promise<Uint8Array> {
    const res = await this.request(url, { method: "GET" }, 120_000, "result download");
    return new Uint8Array(await res.arrayBuffer());
  }

  logCost(kind: string, model: string, output: string, cost: number | null): void {
    if (!this.costLog) return;
    mkdirSync(dirname(this.costLog), { recursive: true });
    const isNew = !existsSync(this.costLog);
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, "0");
    const time = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    const csv = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const row = [time, kind, model, output, cost === null ? "" : cost.toFixed(4)].map(csv).join(",");
    appendFileSync(this.costLog, `${isNew ? "time,kind,model,output,cost_usd\n" : ""}${row}\n`, "utf-8");
  }

  // ---------- images ----------

  async image(req: ImageRequest): Promise<{ files: string[]; cost: number | null }> {
    const n = req.n ?? 1;
    const body: Record<string, unknown> = {
      model: req.model,
      prompt: req.prompt,
      aspect_ratio: req.aspect ?? "9:16",
      n,
      response_format: "b64_json",
    };
    if (req.resolution) body.resolution = req.resolution;
    if (req.refs?.length) {
      body.input_references = req.refs.map((r) => ({ type: "image_url", image_url: { url: dataUrl(r) } }));
    }
    const res = (await (await this.post("/images", body)).json()) as {
      data?: { b64_json?: string; url?: string; media_type?: string }[];
      usage?: { cost?: number };
    };
    const files: string[] = [];
    mkdirSync(dirname(req.out), { recursive: true });
    const stem = req.out.slice(0, req.out.length - extname(req.out).length);
    for (const [i, img] of (res.data ?? []).entries()) {
      const ext = MIME_EXT[img.media_type ?? "image/png"] ?? ".png";
      const dst = n === 1 ? `${stem}${ext}` : `${stem}_${i + 1}${ext}`;
      if (img.b64_json) writeFileSync(dst, Buffer.from(img.b64_json, "base64"));
      else if (img.url) writeFileSync(dst, await this.download(img.url));
      else continue;
      files.push(dst);
    }
    if (!files.length) throw new ApiError(`no image came back from ${req.model}`);
    const cost = res.usage?.cost ?? null;
    this.logCost("image", req.model, req.out, cost);
    return { files, cost };
  }

  // ---------- speech ----------

  private speechBody(req: SpeechRequest): Record<string, unknown> {
    const body: Record<string, unknown> = { model: req.model, input: req.input, voice: req.voice };
    if (req.instructions) body.instructions = req.instructions;
    if (req.speed !== undefined && req.speed !== 1) body.speed = req.speed;
    body.response_format = pcmOnly(req.model) ? "pcm" : "mp3";
    return body;
  }

  /** Plain speech: raw audio bytes. */
  async speech(req: SpeechRequest, pcmRate = 24000): Promise<SpeechResult> {
    const res = await this.post("/audio/speech", this.speechBody(req));
    const mediaType = res.headers.get("content-type") ?? "";
    const audioBytes = new Uint8Array(await res.arrayBuffer());
    return { audioBytes, mediaType, pcm: isPcm(mediaType, audioBytes) ? { rate: pcmRate, channels: 1 } : undefined };
  }

  /**
   * Speech with word timings. The endpoint answers JSON instead of audio bytes: either
   * {audio (base64), media_type, words} or {url, expires_at, media_type, words}.
   */
  async speechWithTimestamps(req: SpeechRequest, pcmRate = 24000): Promise<TimedSpeechResult> {
    const res = await this.post("/audio/speech", { ...this.speechBody(req), timestamp_granularities: ["word"] });
    const type = res.headers.get("content-type") ?? "";
    const noTimings = () =>
      new ApiError(
        `${req.model} does not return word timings. Use a model that supports timestamp_granularities, e.g. elevenlabs/eleven-v4 (--model elevenlabs/eleven-v4).`,
      );
    if (type && !type.includes("json")) throw noTimings();
    let json: { audio?: string; url?: string; media_type?: string; words?: unknown };
    try {
      json = (await res.json()) as typeof json;
    } catch {
      throw noTimings();
    }
    if (!Array.isArray(json.words) || json.words.length === 0) throw noTimings();
    const words = json.words.map((w, i) => {
      const parsed = Word.safeParse(w);
      if (!parsed.success) throw new ApiError(`word ${i} in the speech response is malformed: ${JSON.stringify(w)}`);
      return parsed.data;
    });
    let audioBytes: Uint8Array;
    if (json.audio) audioBytes = new Uint8Array(Buffer.from(json.audio, "base64"));
    else if (json.url) audioBytes = await this.download(json.url);
    else throw new ApiError("speech response has neither `audio` nor `url`");
    const mediaType = json.media_type ?? "";
    return { audioBytes, mediaType, words, pcm: isPcm(mediaType, audioBytes) ? { rate: pcmRate, channels: 1 } : undefined };
  }

  /**
   * Speech-to-text with word timestamps (POST /audio/transcriptions, verbose_json). Used to time voice
   * models that return audio only; the caller aligns the words to the text it sent.
   */
  async transcribeWords(audio: Uint8Array, format: string, model: string): Promise<{ words: Word[]; cost: number | null }> {
    const res = await this.post("/audio/transcriptions", {
      model,
      input_audio: { data: Buffer.from(audio).toString("base64"), format },
      response_format: "verbose_json",
      timestamp_granularities: ["word"],
    });
    const json = (await res.json()) as { words?: { word?: string; text?: string; start?: number; end?: number }[]; usage?: { cost?: number } };
    if (!Array.isArray(json.words) || !json.words.length) throw new ApiError(`${model} returned no word timestamps`);
    const words: Word[] = [];
    for (const [i, w] of json.words.entries()) {
      const text = (w.word ?? w.text ?? "").trim();
      if (!text) continue;
      const parsed = Word.safeParse({ text, start: w.start, end: w.end });
      if (!parsed.success) throw new ApiError(`word ${i} in the transcription is malformed: ${JSON.stringify(w)}`);
      words.push(parsed.data);
    }
    return { words, cost: json.usage?.cost ?? null };
  }

  async voices(model: string): Promise<string[]> {
    const res = await this.request(`${this.baseUrl}/audio/speech/models`, { method: "GET" }, 60_000, "/audio/speech/models");
    const json = (await res.json()) as {
      data?: { id: string; output_modalities?: { type?: string; supported_parameters?: { voice?: { values?: string[] } } }[] }[];
    };
    const m = (json.data ?? []).find((x) => x.id === model);
    if (!m) throw new ReelError(`${model} not found in /audio/speech/models`);
    for (const om of m.output_modalities ?? []) {
      if (om.type === "speech") return om.supported_parameters?.voice?.values ?? [];
    }
    return [];
  }

  // ---------- music ----------

  /** Music comes back as base64 audio chunks in an SSE stream from /chat/completions. */
  async music(req: MusicRequest): Promise<MusicResult> {
    const body: Record<string, unknown> = {
      model: req.model,
      messages: [{ role: "user", content: req.prompt }],
      modalities: ["text", "audio"],
      stream: true,
    };
    if (req.seed !== undefined) body.seed = req.seed;
    const res = await this.post("/chat/completions", body, 600_000);
    const chunks: string[] = [];
    let cost: number | null = null;
    const onEvent = (data: string): boolean => {
      if (data === "[DONE]") return false;
      let ev: { usage?: { cost?: number }; choices?: { delta?: { audio?: { data?: string } }; message?: { audio?: { data?: string } } }[] };
      try {
        ev = JSON.parse(data);
      } catch {
        return true;
      }
      if (ev.usage?.cost !== undefined) cost = ev.usage.cost;
      for (const ch of ev.choices ?? []) {
        for (const src of [ch.delta, ch.message]) if (src?.audio?.data) chunks.push(src.audio.data);
      }
      return true;
    };
    await readSse(res, onEvent);
    if (!chunks.length) throw new ApiError("no audio came back (the model may have refused the prompt; avoid naming artists or songs)");
    // Decoded chunk by chunk: a chunk may carry its own base64 padding.
    const audioBytes = new Uint8Array(Buffer.concat(chunks.map((c) => Buffer.from(c, "base64"))));
    // Lyria's raw PCM is 48 kHz stereo.
    return { audioBytes, mediaType: "", cost, pcm: isPcm("", audioBytes) ? { rate: 48000, channels: 2 } : undefined };
  }
}

function isPcm(mediaType: string, bytes: Uint8Array): boolean {
  if (/pcm|L16/i.test(mediaType)) return true;
  if (mediaType && !/octet-stream/.test(mediaType)) return false;
  const ascii = String.fromCharCode(...bytes.subarray(0, 4));
  const mp3 = ascii.startsWith("ID3") || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  return !(ascii === "RIFF" || ascii === "fLaC" || ascii === "OggS" || mp3);
}

/** Feed each `data:` payload of a server-sent-event stream to onEvent until it returns false. */
export async function readSse(res: Response, onEvent: (data: string) => boolean): Promise<void> {
  if (!res.body) {
    for (const line of (await res.text()).split(/\r?\n/)) {
      if (line.startsWith("data:") && !onEvent(line.slice(5).trim())) return;
    }
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    buf += done ? decoder.decode() : decoder.decode(value, { stream: true });
    const lines = buf.split(/\r?\n/);
    buf = done ? "" : (lines.pop() ?? "");
    for (const line of lines) {
      if (line.startsWith("data:") && !onEvent(line.slice(5).trim())) {
        await reader.cancel().catch(() => undefined);
        return;
      }
    }
    if (done) return;
  }
}
