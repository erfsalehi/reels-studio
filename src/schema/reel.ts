import { z } from "zod";

/**
 * reels/<slug>/reel.yaml: the one hand-written description of a reel. The script (vo.txt), the
 * timing (timing.json), image prompts and shot lengths are all derived from it by `reel` commands.
 *
 * Parsing is lenient so a fresh template loads; the gate checker (`reel check`) is what insists
 * on a hook, a budget that fits, and so on.
 */

export const SLUG = /^[a-z0-9][a-z0-9-]{1,60}$/;

export const Beat = z.object({
  /** Short id used by shots, timing and Blender scripts, e.g. "b1" or "hook". */
  id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
  /** Narration spoken during this beat. Empty for a silent beat (allowed only first or last; set hold_s). */
  vo: z.string().default(""),
  /**
   * The line as sent to the voice model, when it needs pronunciation help: `vo` with vowel marks
   * (Persian/Arabic harakat, ezafe), never other words. Captions still show `vo`. The beats gate
   * checks both have the same words once marks are ignored.
   */
  tts: z.string().optional(),
  /** Silent beat: its length in seconds. Voiced beat: silence kept after its final word (a countdown, a reaction); `reel vo` / `reel timing` put it in the voice-over. */
  hold_s: z.number().min(0).optional(),
  /** What the viewer sees. */
  on_screen: z.string().default(""),
  /** Words from `vo` to show in the emphasis colour. */
  emphasis: z.array(z.string()).default([]),
  /**
   * How the shot is made: blender = 3D render; three = 3D in three.js (src/three kit, `reel three`); layers = 2.5D cut-outs in the compositor;
   * code = compositor graphics only; image = a still with a push-in; video = a supplied clip.
   */
  route: z.enum(["blender", "three", "layers", "code", "image", "video"]).default("blender"),
  /** Camera move in words, e.g. "push-in" or "orbit left". */
  camera: z.string().default(""),
  /** Ids from `cast` that appear in this beat. Image prompts only describe these characters. */
  cast: z.array(z.string()).default([]),
  /** Camera cuts inside the beat. A beat may run longer than 4 s only if cuts keep each stretch under 4 s. */
  cuts: z.number().int().min(0).default(0),
  /**
   * TTS voice for this beat's line (a second speaker: a commentator, a captain). Default: voice.voice.
   * Consecutive beats with the same voice (and the same `instructions`) are synthesised in one call.
   */
  voice: z.string().optional(),
  /** Tone and pacing direction for this beat's line, for models that take it (Gemini). Default: voice.instructions. */
  instructions: z.string().optional(),
});
export type Beat = z.infer<typeof Beat>;

export const CastMember = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
  name: z.string().default(""),
  /** Appearance, written once and reused in every image prompt for beats that list this id. */
  description: z.string().default(""),
  humanoid: z.boolean().default(false),
  /** Reference image for this character, relative to the reel folder. */
  ref: z.string().optional(),
});
export type CastMember = z.infer<typeof CastMember>;

export const ReelSpec = z.object({
  version: z.literal(2),
  title: z.string().default(""),
  slug: z.string().regex(SLUG),
  /** Scene identifier for channels with a reusable stage and score. */
  scene: z.string().optional(),
  platform: z.array(z.enum(["instagram", "tiktok", "youtube_shorts"])).default(["instagram"]),
  /** Style pack name: a folder under styles/. "custom" is the free-form pack. */
  style: z.string().default("cartoon"),
  length: z
    .object({
      /** Planned length in seconds. The real length follows the voice-over once it exists. */
      target_s: z.number().positive().default(25),
      min_s: z.number().positive().default(15),
      max_s: z.number().positive().default(45),
    })
    .default({ target_s: 25, min_s: 15, max_s: 45 }),
  /** What the viewer SEES in the first second (not just hears). */
  hook: z.string().default(""),
  /** The one thing they remember. */
  payoff: z.string().default(""),
  cta: z.string().default(""),
  /** 3-5 hex colours; overrides the style pack's palette. */
  palette: z.array(z.string()).default([]),
  voice: z
    .object({
      source: z.enum(["tts", "recorded", "none"]).default("tts"),
      model: z.string().optional(),
      voice: z.string().optional(),
      /** Tone and pacing direction, for models that take it. */
      instructions: z.string().optional(),
      speed: z.number().positive().optional(),
      local_timing: z.boolean().optional(),
    })
    .default({ source: "tts" }),
  /** Local Foley. Offset and trim use seconds. Word numbers are zero-based within each beat. */
  foley: z.object({
    model: z.enum(["stable", "moss"]).default("stable"),
    seed: z.number().int().min(0).max(4294967295).default(38),
    cues: z.array(z.object({
      sound: z.string().regex(/^[a-z0-9_-]+$/),
      beat: z.string().min(1),
      word: z.number().int().nonnegative().optional(),
      offset: z.number().default(0),
      gainDb: z.number().min(-75).max(0),
      trim: z.number().nonnegative().default(0),
      seconds: z.number().positive().optional(),
      fade: z.number().nonnegative().default(0.035),
      lowpass: z.number().min(120).max(20000).default(15000),
      pan: z.number().min(-1).max(1).default(0),
      seed: z.number().int().min(0).max(4294967295).optional(),
      model: z.enum(["stable", "moss"]).optional(),
    }).strict()).min(1),
  }).strict().optional(),
  music: z
    .object({
      mode: z.enum(["none", "generated", "file"]).default("generated"),
      /** "lyria-4" uses Google's Gemini API. Other model IDs use OpenRouter. */
      model: z.string().trim().min(1).optional(),
      /** Mood, genre and tempo for a generated bed. Never name artists or songs. */
      prompt: z.string().optional(),
      /** A licensed track in audio/, when mode is "file". */
      file: z.string().optional(),
      bpm: z.number().positive().optional(),
    })
    .default({ mode: "generated" }),
  captions: z
    .object({
      style: z.enum(["kinetic", "subtitle", "none"]).default("kinetic"),
      emphasis_color: z.string().optional(),
      y: z.number().optional(),
      font_size: z.number().positive().optional(),
    })
    .default({ style: "kinetic" }),
  cast: z.array(CastMember).default([]),
  props: z.array(z.string()).default([]),
  beats: z.array(Beat).default([]),
  /** Text placed on screen by the compositor. Never ask an image or 3D render to draw text. */
  on_screen_text: z
    .array(
      z.object({
        text: z.string().min(1),
        /** Beat during which the text shows. */
        beat: z.string(),
        /** Seconds after the beat starts (default 0) and how long it stays (default: to the end of the beat). */
        at_s: z.number().min(0).optional(),
        for_s: z.number().positive().optional(),
        animate: z.enum(["slam", "pop", "fade", "none"]).optional(),
      }),
    )
    .default([]),
  notes: z.string().optional(),
});
export type ReelSpec = z.infer<typeof ReelSpec>;

/** The voiced text in beat order: each beat's `tts` (vowel-marked) where it has one, else its `vo`. */
export const ttsScriptOf = (spec: Pick<ReelSpec, "beats">): string =>
  spec.beats
    .map((b) => (b.tts ?? b.vo).trim())
    .filter(Boolean)
    .join(" ");

/** The narration as one string, in beat order: what captions must match (and what TTS reads when no beat sets `tts`). */
export const scriptOf = (spec: Pick<ReelSpec, "beats">): string =>
  spec.beats
    .map((b) => b.vo.trim())
    .filter(Boolean)
    .join(" ");
