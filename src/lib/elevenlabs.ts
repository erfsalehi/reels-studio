import { z } from "zod";
import { ApiError, ReelError } from "./errors";

/**
 * ElevenLabs sound effects: a short text prompt in, a sound out. Used for the hits, whooshes, whistles
 * and crowds an edit places with `sfx`. The key is ELEVENLABS_API_KEY in .env; it is sent only in the
 * request header and never printed.
 * API: POST /v1/sound-generation (https://elevenlabs.io/docs/api-reference/text-to-sound-effects/convert).
 */
export const ELEVENLABS_API = "https://api.elevenlabs.io/v1";
/** The newest sound-effects model the API lists. */
export const SFX_MODEL = "eleven_text_to_sound_v3";

export const elevenKey = (env: NodeJS.ProcessEnv = process.env): string | undefined => env.ELEVENLABS_API_KEY || undefined;

export const SoundJob = z
  .object({
    /** Where the sound goes, reel-relative, e.g. audio/sfx/hit.wav. Always written as 48 kHz WAV. */
    out: z.string().regex(/\.wav$/i, "must end in .wav"),
    /** What it is, in English: the source, the action, the space. No music, no speech. */
    text: z.string().min(3),
    /** Length in seconds, 0.5 to 30. Left out, the model picks one from the prompt. */
    seconds: z.number().min(0.5).max(30).optional(),
    /** 0..1: how closely to follow the prompt (higher is more literal and less varied). Default 0.3. */
    influence: z.number().min(0).max(1).optional(),
    /** A bed that repeats without a seam (crowd, rain). */
    loop: z.boolean().optional(),
  })
  .strict();
export type SoundJob = z.infer<typeof SoundJob>;
export const SoundJobs = z.array(SoundJob).min(1);

export type SoundRequest = Omit<SoundJob, "out"> & { model?: string };

export function soundBody(req: SoundRequest): Record<string, unknown> {
  const body: Record<string, unknown> = { text: req.text, model_id: req.model ?? SFX_MODEL };
  if (req.seconds !== undefined) body.duration_seconds = req.seconds;
  if (req.influence !== undefined) body.prompt_influence = req.influence;
  if (req.loop) body.loop = true;
  return body;
}

export type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

/** One sound effect as MP3 bytes. */
export async function soundEffect(req: SoundRequest, key: string | undefined = elevenKey(), fetchFn: FetchFn = (u, i) => fetch(u, i), timeoutMs = 120_000): Promise<Uint8Array> {
  if (!key) throw new ReelError("ELEVENLABS_API_KEY is not set. Add it to .env in the repo root (see .env.example); get one at https://elevenlabs.io/app/settings/api-keys");
  let res: Response;
  try {
    res = await fetchFn(`${ELEVENLABS_API}/sound-generation?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify(soundBody(req)),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new ApiError(`ElevenLabs could not be reached: ${(e as Error).message}`);
  }
  if (!res.ok) {
    let why = "";
    try {
      const j = (await res.json()) as { detail?: unknown };
      const d = j.detail;
      why = typeof d === "string" ? d : Array.isArray(d) ? d.map((x: { msg?: string }) => x.msg).filter(Boolean).join("; ") : ((d as { message?: string })?.message ?? "");
    } catch {
      // no JSON body
    }
    const hint = res.status === 401 ? " (the key was refused)" : res.status === 402 || res.status === 429 ? " (out of credits, or too many requests)" : "";
    throw new ApiError(`ElevenLabs sound effects answered ${res.status}${hint}${why ? `: ${why}` : ""}`, res.status);
  }
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length < 200) throw new ApiError("ElevenLabs sound effects returned no audio");
  return bytes;
}
