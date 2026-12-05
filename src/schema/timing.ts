import { z } from "zod";
import { FPS } from "./constants";

/**
 * reels/<slug>/timing.json: when each beat happens, derived from the voice-over's word timings by
 * `reel vo` / `reel timing`. Never edit it by hand. Blender scripts (blender/reelkit/timing.py),
 * the gate checker and `reel render` all read it, so beats, renders and the edit cannot drift apart.
 */
export const BeatTiming = z.object({
  id: z.string(),
  start_s: z.number().min(0),
  end_s: z.number().min(0),
  /** First frame of the beat on the global timeline, 0-based. */
  start_frame: z.number().int().min(0),
  /** Length in frames. The beats' frames add up to total_frames exactly. */
  frames: z.number().int().positive(),
  /** Indices [first, endExclusive) into audio/captions.json, or null for a silent beat. */
  words: z.tuple([z.number().int().min(0), z.number().int().min(0)]).nullable(),
});
export type BeatTiming = z.infer<typeof BeatTiming>;

export const Timing = z.object({
  fps: z.literal(FPS),
  total_frames: z.number().int().positive(),
  total_s: z.number().positive(),
  /** Global frame the voice-over file starts on (non-zero when the reel opens with a silent beat). */
  vo_start_frame: z.number().int().min(0),
  /** Global time the last word ends. */
  vo_end_s: z.number().min(0),
  beats: z.array(BeatTiming).min(1),
});
export type Timing = z.infer<typeof Timing>;
