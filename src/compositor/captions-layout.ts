/**
 * Pure caption/text layout maths. No React or Remotion imports, so it runs under plain Node in tests;
 * the components measure words in the browser and hand the widths to these functions.
 */
import { normalizeWord, type Word } from "../schema";

/** Split words into on-screen groups: break on group size, sentence/clause ends (. ! ? ,), or pauses > 0.35 s. */
export function groupWords(words: readonly Word[], size: number): Word[][] {
  const groups: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const sentenceEnd = /[.!?,]$/.test(w.text);
    const pause = next ? next.start - w.end > 0.35 : true;
    if (cur.length >= size || sentenceEnd || pause) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  return groups;
}

/** Index of the group on screen at time t (seconds), or -1. A group stays up until the next one starts, at most `holdS` after its last word. */
export function activeGroupIndex(groups: readonly Word[][], t: number, holdS = 0.6): number {
  // Binary search for the last group that has started.
  let lo = 0;
  let hi = groups.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (groups[mid][0].start <= t) {
      idx = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (idx < 0) return -1;
  const g = groups[idx];
  const end = Math.min(groups[idx + 1]?.[0].start ?? Infinity, g[g.length - 1].end + holdS);
  return t < end ? idx : -1;
}

export const emphasisSet = (emphasis: readonly string[]): Set<string> => new Set(emphasis.map(normalizeWord).filter(Boolean));
export const isEmphasised = (set: Set<string>, word: string): boolean => set.has(normalizeWord(word));

/** Greedy word wrap. `widths` and `gap` in the same units; returns lines as arrays of word indices. */
export function wrapWords(widths: readonly number[], gap: number, maxWidth: number): number[][] {
  const lines: number[][] = [];
  let line: number[] = [];
  let w = 0;
  widths.forEach((ww, i) => {
    const next = line.length ? w + gap + ww : ww;
    if (line.length && next > maxWidth) {
      lines.push(line);
      line = [i];
      w = ww;
    } else {
      line.push(i);
      w = next;
    }
  });
  if (line.length) lines.push(line);
  return lines;
}

export type FitResult = { fontSize: number; lines: number[][] };

/**
 * Largest font size <= maxFontSize at which the words wrap into at most `maxLines` lines of `maxWidth`.
 * `widthsAtRef` are word widths measured at `refSize`; widths and the gap (in em) scale linearly with size.
 */
export function fitWords(opts: {
  widthsAtRef: readonly number[];
  refSize: number;
  gapEm: number;
  maxWidth: number;
  maxLines: number;
  maxFontSize: number;
  minFontSize?: number;
}): FitResult {
  const { widthsAtRef, refSize, gapEm, maxWidth, maxLines, maxFontSize } = opts;
  const minFontSize = opts.minFontSize ?? 12;
  const layout = (size: number) => {
    const k = size / refSize;
    const widths = widthsAtRef.map((w) => w * k);
    return { widths, lines: wrapWords(widths, gapEm * size, maxWidth) };
  };
  const fits = (size: number) => {
    const { widths, lines } = layout(size);
    return lines.length <= maxLines && widths.every((w) => w <= maxWidth);
  };
  if (!widthsAtRef.length || fits(maxFontSize)) return { fontSize: maxFontSize, lines: layout(maxFontSize).lines };
  // Line count only grows as size grows, so bisect.
  let lo = minFontSize;
  let hi = maxFontSize;
  if (!fits(lo)) return { fontSize: lo, lines: layout(lo).lines };
  for (let i = 0; i < 24 && hi - lo > 0.25; i++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  const size = Math.floor(lo * 4) / 4;
  return { fontSize: size, lines: layout(size).lines };
}

/**
 * Top edge of a block of `height` centred on `centerY`, pushed so it stays inside [y0 + pad, y1 - pad].
 * If the block is taller than the zone it is pinned to the top.
 */
export function clampBlockTop(centerY: number, height: number, y0: number, y1: number, pad = 0): number {
  const top = centerY - height / 2;
  const maxTop = y1 - pad - height;
  const minTop = y0 + pad;
  return Math.max(minTop, Math.min(maxTop, top));
}

/** Centre of a block of `width` around `centerX`, pushed inside [x0, x1]. */
export function clampCenter(center: number, size: number, lo: number, hi: number): number {
  if (size >= hi - lo) return (lo + hi) / 2;
  return Math.max(lo + size / 2, Math.min(hi - size / 2, center));
}
