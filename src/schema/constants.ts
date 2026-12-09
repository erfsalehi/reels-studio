/** Delivery format for every reel. */
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/**
 * Area that stays clear of platform UI on a 1080x1920 frame. Captions, on-screen text and key
 * subjects must stay inside it. Change it here only: the compositor, the gate checker and the
 * Blender review sheet all read this one definition (blender/reelkit mirrors the numbers).
 */
export const SAFE = { x0: 90, x1: 990, y0: 250, y1: 1420 } as const;

/** Pipeline rules that the gate checker enforces (docs/PIPELINE.md explains each one). */
export const RULES = {
  /** Narration pace used to budget the script before the voice-over exists. */
  wordsPerSecond: 2.7,
  /** Seconds of the target length that must stay free of narration. */
  voBudgetMarginS: 1.5,
  /** Longest stretch without a cut or camera change. */
  maxCutIntervalS: 4,
  /** Shortest plausible spoken word; anything shorter is a timing error. */
  minWordS: 0.03,
  /** Silence kept after the last word when a beat does not set hold_s. */
  defaultTailS: 0.8,
  /** After the pause of a voiced beat with hold_s: how early the next beat's picture starts before its first word. */
  holdLeadS: 0.2,
  /** The key subject's height as a share of the frame, in most review frames of a shot (three route). */
  subjectMinHeight: 1 / 3,
  /** Share of the key subject's visible area that must lie inside the safe zone. */
  subjectMinInside: 0.5,
  /** Delivery loudness. */
  lufs: -14,
  lufsTolerance: 1,
  truePeakMax: -1,
} as const;
