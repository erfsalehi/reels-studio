import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./paths";

export const MODEL_DEFAULTS = {
  OPENROUTER_IMAGE_MODEL: "bytedance-seed/seedream-5-5",
  OPENROUTER_TTS_MODEL: "google/gemini-3.8-flash-tts",
  OPENROUTER_TTS_VOICE: "Charon",
  /** Times voice models that return audio only (Gemini): word timestamps, aligned to the script. */
  OPENROUTER_STT_MODEL: "elevenlabs/scribe-v2",
  OPENROUTER_MUSIC_MODEL: "google/lyria-3-clip-preview",
} as const;

export const IMAGE_RESOLUTION = "2K";
export const IMAGE_ASPECT = "9:16";
/** Used by `reel music --full`. */
export const MUSIC_FULL_MODEL = "google/lyria-3-pro-preview";

/**
 * Load KEY=VALUE lines from <root>/.env into process.env without overriding variables that are
 * already set. Empty values are skipped so "KEY=" in .env never hides a default. Values are
 * never printed.
 */
export function loadEnv(root: string = ROOT, env: NodeJS.ProcessEnv = process.env): void {
  const file = join(root, ".env");
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, "utf-8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const eq = line.indexOf("=");
    const key = line.slice(0, eq).replace(/^export\s+/, "").trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && value && !env[key]) env[key] = value;
  }
}

/** Model defaults after env/.env overrides. Flags override these in the commands. */
export function modelDefaults(env: NodeJS.ProcessEnv = process.env) {
  const pick = (k: keyof typeof MODEL_DEFAULTS) => env[k] || MODEL_DEFAULTS[k];
  return {
    imageModel: pick("OPENROUTER_IMAGE_MODEL"),
    imageResolution: IMAGE_RESOLUTION,
    imageAspect: IMAGE_ASPECT,
    ttsModel: pick("OPENROUTER_TTS_MODEL"),
    ttsVoice: pick("OPENROUTER_TTS_VOICE"),
    sttModel: pick("OPENROUTER_STT_MODEL"),
    musicModel: pick("OPENROUTER_MUSIC_MODEL"),
    musicFullModel: MUSIC_FULL_MODEL,
  };
}
