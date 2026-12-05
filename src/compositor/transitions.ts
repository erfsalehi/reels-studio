/**
 * Shot transition maths. Pure (no React/Remotion) so it can be unit-tested.
 * The timeline never changes length: during the first `frames` frames of the incoming shot the
 * outgoing shot is held on its last frame underneath while the incoming one animates in.
 */
import type { Transition } from "../schema";

export type TransitionType = Transition["type"];
export const DEFAULT_TRANSITION_FRAMES = 8;

/** Transition length in frames, or 0 for a cut / no transition. Never longer than the incoming shot. */
export function transitionLength(t: { type: TransitionType; frames?: number } | undefined, shotFrames: number, isFirst: boolean): number {
  if (!t || t.type === "cut" || isFirst) return 0;
  return Math.max(0, Math.min(t.frames ?? DEFAULT_TRANSITION_FRAMES, shotFrames));
}

/** Linear progress in (0, 1] at shot-local frame f; 1 once the transition is over. */
export function linearProgress(f: number, frames: number): number {
  if (frames <= 0) return 1;
  return Math.min(1, Math.max(0, (f + 1) / frames));
}

const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOutQuint = (p: number) => (p < 0.5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2);

/** Visual state of one layer. Translations are in px, blurX is a horizontal-only blur in px. */
export type LayerFx = { opacity: number; tx: number; ty: number; scale: number; blurX: number };
const IDENTITY: LayerFx = { opacity: 1, tx: 0, ty: 0, scale: 1, blurX: 0 };

/**
 * Effects for the incoming shot and the held outgoing shot at linear progress p.
 * slide-left means the incoming shot moves leftwards (enters from the right edge); likewise for the others.
 */
export function transitionFx(type: TransitionType, p: number, width: number, height: number): { incoming: LayerFx; outgoing: LayerFx } {
  const q = Math.min(1, Math.max(0, p));
  const e = easeOutCubic(q);
  switch (type) {
    case "fade":
      return { incoming: { ...IDENTITY, opacity: q }, outgoing: IDENTITY };
    case "slide-left":
      return { incoming: { ...IDENTITY, tx: (1 - e) * width }, outgoing: IDENTITY };
    case "slide-right":
      return { incoming: { ...IDENTITY, tx: (e - 1) * width }, outgoing: IDENTITY };
    case "slide-up":
      return { incoming: { ...IDENTITY, ty: (1 - e) * height }, outgoing: IDENTITY };
    case "slide-down":
      return { incoming: { ...IDENTITY, ty: (e - 1) * height }, outgoing: IDENTITY };
    case "zoom":
      return { incoming: { ...IDENTITY, scale: 0.6 + 0.4 * e, opacity: Math.min(1, q * 2) }, outgoing: { ...IDENTITY, scale: 1 + 0.15 * e } };
    case "whip": {
      // A whip pan: both frames rush leftwards together, smeared most at the middle.
      const w = easeInOutQuint(q);
      const blur = Math.sin(Math.PI * q) * 60;
      return {
        incoming: { ...IDENTITY, tx: (1 - w) * width, blurX: blur },
        outgoing: { ...IDENTITY, tx: -w * width, blurX: blur },
      };
    }
    case "cut":
    default:
      return { incoming: IDENTITY, outgoing: IDENTITY };
  }
}

export type ShotSpan = { from: number; frames: number; transitionFrames: number };

/** Start frame of each shot plus its effective transition length. Shots are back to back. */
export function layoutShots(shots: ReadonlyArray<{ frames: number; transition?: { type: TransitionType; frames?: number } }>): ShotSpan[] {
  let from = 0;
  return shots.map((s, i) => {
    const span = { from, frames: s.frames, transitionFrames: transitionLength(s.transition, s.frames, i === 0) };
    from += s.frames;
    return span;
  });
}
