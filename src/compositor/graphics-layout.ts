/**
 * Pure layout maths for the broadcast graphics (scorebug, chip, steps, choices). No React or
 * Remotion imports, so it runs under plain Node in tests; the components measure text in the
 * browser and hand the widths to these functions.
 */
import { wrapWords } from "./captions-layout";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

/** Western digits 0-9 → Persian digits ۰-۹; everything else is kept. */
export function toPersianDigits(s: string | number): string {
  return String(s).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

/** A score or step number as shown: Persian digits in rtl, as written otherwise. */
export function formatNumber(v: string | number, rtl: boolean): string {
  return rtl ? toPersianDigits(v) : String(v);
}

/** Scale (<= 1) that makes something `natural` px wide fit in `max` px. */
export function fitScale(natural: number, max: number): number {
  if (natural <= 0 || natural <= max) return 1;
  return max / natural;
}

/**
 * Left edge of a box `width` wide placed at `x` by its `anchor` edge (or centre), pushed so the box
 * stays inside [lo, hi]. A box wider than the zone is centred in it.
 */
export function placeBox(x: number, width: number, anchor: "left" | "center" | "right", lo: number, hi: number): number {
  if (width >= hi - lo) return (lo + hi) / 2 - width / 2;
  const left = anchor === "left" ? x : anchor === "right" ? x - width : x - width / 2;
  return Math.max(lo, Math.min(hi - width, left));
}

/** Tops of rows of the given heights stacked from `top` with `gap` between them. */
export function stackTops(heights: readonly number[], gap: number, top: number): number[] {
  const tops: number[] = [];
  let y = top;
  for (const h of heights) {
    tops.push(y);
    y += h + gap;
  }
  return tops;
}

/** True when a #rgb / #rrggbb colour is light enough to need dark text on it. */
export function isLight(color: string): boolean {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return false;
  const hex = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  // Relative luminance (sRGB, approximate gamma 2.2).
  const lum = 0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2;
  return lum > 0.35;
}

export type ChoicesLayout = {
  fontSize: number;
  /** Per option: lines as arrays of word indices. */
  lines: number[][][];
  heights: number[];
  tops: number[];
  /** False when even the smallest size overflows `bottom` (the cards are then laid out at floorFontSize). */
  fits: boolean;
};

/**
 * Size and stack the answer cards. Every card shares one font size: the largest size at which each
 * option wraps into at most 2 lines of `textWidth` and the stack fits between `top` and `bottom`.
 * Below `minFontSize` (the readability floor) a third line is allowed before shrinking further.
 * Word widths are measured at `refSize`; widths and the gap (in em) scale linearly with size.
 */
export function layoutChoices(opts: {
  widthsAtRef: readonly (readonly number[])[];
  refSize: number;
  gapEm: number;
  textWidth: number;
  lineHeightEm: number;
  /** Vertical padding inside a card, per side, in em of the font size. */
  padEm: number;
  /** Smallest card height in px (the letter badge needs room). */
  minCardHeight: number;
  cardGap: number;
  top: number;
  bottom: number;
  minFontSize?: number;
  floorFontSize?: number;
}): ChoicesLayout {
  const { widthsAtRef, refSize, gapEm, textWidth, lineHeightEm, padEm, minCardHeight, cardGap, top, bottom } = opts;
  const minFont = Math.min(opts.minFontSize ?? 56, refSize);
  const floor = Math.min(opts.floorFontSize ?? 36, minFont);
  const at = (size: number, maxLines: number) => {
    const k = size / refSize;
    const lines = widthsAtRef.map((ws) => wrapWords(ws.map((w) => w * k), gapEm * size, textWidth));
    const wordsFit = widthsAtRef.every((ws) => ws.every((w) => w * k <= textWidth));
    const heights = lines.map((l) => Math.max(minCardHeight, l.length * lineHeightEm * size + 2 * padEm * size));
    const total = heights.reduce((a, b) => a + b, 0) + cardGap * Math.max(0, heights.length - 1);
    const ok = wordsFit && lines.every((l) => l.length <= maxLines) && top + total <= bottom;
    return { fontSize: size, lines, heights, tops: stackTops(heights, cardGap, top), fits: ok };
  };
  for (let s = refSize; s >= minFont; s -= 1) {
    const r = at(s, 2);
    if (r.fits) return r;
  }
  for (let s = minFont; s >= floor; s -= 1) {
    const r = at(s, 3);
    if (r.fits) return r;
  }
  return { ...at(floor, 3), fits: false };
}

/**
 * The call-to-action pulse that runs over the letter badges once every card has landed: badge `i`
 * of `n` swells for `beat` frames, then the next one, then a rest, repeating. Returns the extra
 * scale (0 at rest, up to `amount`).
 */
export function badgePulse(frame: number, start: number, i: number, n: number, beat = 10, rest = 20, amount = 0.12): number {
  if (frame < start) return 0;
  const period = n * beat + rest;
  const t = (frame - start) % period;
  const local = t - i * beat;
  if (local < 0 || local >= beat) return 0;
  return amount * Math.sin((Math.PI * local) / beat);
}
