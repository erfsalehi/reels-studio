import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ApiError, SpecError } from "./errors";
import { duration, ffmpeg, parseEbur128, probe } from "./ffmpeg";
import { GEMINI_API, geminiModelId, type RequestFn } from "./gemini";

// https://ai.google.dev/gemini-api/docs/music-generation (Interactions API, WAV)
export const LYRIA = "lyria-4";
export const LYRIA_USD = 0.1;
export const isLyria4 = (model: string) => geminiModelId(model) === LYRIA;

export function lyriaBody(prompt: string, seconds: number, bpm?: number) {
  if (!prompt.trim()) throw new SpecError("Lyria needs a music prompt.");
  if (!(seconds > 0 && seconds <= 300)) throw new SpecError("A single Lyria 4 track can cover up to 300 seconds.");
  const length = Math.max(45, Math.ceil(seconds));
  const input = [
    `Write a ${length}-second instrumental underscore${bpm ? " at " + bpm + " BPM" : ""}.`,
    prompt.trim(),
    "Instrumental only. No vocals, singing, humming, chants, spoken words or sound effects. Leave space for narration.",
  ].join("\n");
  return { model: LYRIA, input, response_format: { type: "audio", mime_type: "audio/wav" } };
}
type Body = ReturnType<typeof lyriaBody>;
export function masterPath(dir: string, body: Body) {
  const id = createHash("sha256").update(JSON.stringify(body)).digest("hex").slice(0, 24);
  return join(dir, "audio", "lyria", id + ".wav");
}

interface Interaction {
  status?: string;
  steps?: { type: string; content?: { type: string; data?: string; mime_type?: string }[] }[];
}

export async function lyriaMusic(body: Body, key: string, request: RequestFn): Promise<Buffer> {
  const res = await request(
    GEMINI_API + "/interactions",
    {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json", "Api-Revision": "2026-05-20", "x-goog-api-key": key },
      body: JSON.stringify(body),
    },
    360_000,
    LYRIA,
    "Gemini",
  );
  const interaction = (await res.json()) as Interaction;
  if (interaction.status && interaction.status !== "completed")
    throw new ApiError(`Gemini Lyria 4 interaction ${interaction.status}. No track saved.`);
  const audio = interaction.steps
    ?.filter((s) => s.type === "model_output")
    .flatMap((s) => s.content ?? [])
    .filter((p) => p.type === "audio" && p.data)
    .at(-1);
  if (!audio?.data) throw new ApiError("Gemini Lyria 4 returned no audio. Check the music prompt.");
  const wav = Buffer.from(audio.data, "base64");
  if (
    (audio.mime_type && audio.mime_type !== "audio/wav") ||
    wav.toString("ascii", 0, 4) !== "RIFF" ||
    wav.toString("ascii", 8, 12) !== "WAVE"
  )
    throw new ApiError("Gemini Lyria 4 returned unexpected audio. Expected a WAV file.");
  return wav;
}

// Keep the original response, including its provenance metadata. Only process the listening copy.
async function staged(out: string, produce: (tmp: string) => Promise<void>) {
  mkdirSync(dirname(out), { recursive: true });
  const dir = mkdtempSync(join(dirname(out), ".lyria-"));
  const tmp = join(dir, "track.wav");
  try {
    await produce(tmp);
    renameSync(tmp, out);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function checkMusic(file: string) {
  const { stderr } = await ffmpeg([
    "-v",
    "info",
    "-nostats",
    "-xerror",
    "-i",
    file,
    "-map",
    "0:a:0",
    "-af",
    "ebur128=peak=true:framelog=verbose",
    "-f",
    "null",
    "-",
  ]);
  const { truePeak } = parseEbur128(stderr);
  if (truePeak === null || truePeak < -65) throw new ApiError("Lyria 4 track is silent or inaudible.");
}

export async function saveMaster(out: string, wav: Buffer): Promise<void> {
  await staged(out, async (tmp) => {
    writeFileSync(tmp, wav);
    const info = await probe(tmp);
    const stream = info.streams.find((s) => s.codec_type === "audio");
    if (!(Number(info.format.duration) > 0)) throw new ApiError("Lyria 4 returned an empty WAV.");
    if (stream?.sample_rate !== "48000" || stream.channels !== 2) throw new ApiError("Expected a 48 kHz stereo Lyria master.");
    await checkMusic(tmp);
  });
}

export async function fitMusicBed(master: string, out: string, seconds: number): Promise<void> {
  const actual = await duration(master);
  if (actual < seconds * 0.9)
    throw new SpecError(
      `Lyria track is too short (${actual.toFixed(1)}s for ${seconds.toFixed(1)}s). Master kept at ${master}. Review before requesting another take.`,
    );
  const fade = Math.min(1.2, seconds / 4);
  const filters = [
    // The requested length is approximate. Accommodate small shortfalls without a hard loop.
    ...(actual < seconds ? ["atempo=" + actual / seconds] : []),
    "atrim=duration=" + seconds,
    "loudnorm=I=-19:TP=-2:LRA=7",
    "aresample=48000",
    "apad",
    "atrim=end_sample=" + Math.round(48000 * seconds),
    "afade=t=in:d=0.035",
    `afade=t=out:st=${seconds - fade}:d=${fade}`,
  ];
  await staged(out, async (tmp) => {
    await ffmpeg(["-xerror", "-i", master, "-af", filters.join(","), "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", tmp]);
    if (Math.abs((await duration(tmp)) - seconds) > 0.002) throw new SpecError("Music duration differs from the edit.");
    await checkMusic(tmp);
  });
}
