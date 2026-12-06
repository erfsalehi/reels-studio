import { normalizeWord, type Word } from "../schema";

/**
 * Word timings for a known text from a transcript of its audio. The transcript (from a speech-to-text
 * model) may spell, split or join words differently from the text, so the two are aligned letter by
 * letter (edit distance over the normalised letters): each text word takes its times from the transcript
 * letters it lines up with. The words returned are the text's own, so captions never show the
 * transcriber's spelling. A text word with no letters matched gets the gap between its neighbours.
 */
export function alignTextToTranscript(text: string, transcript: readonly Word[]): Word[] {
  const tokens = text.split(/\s+/).filter((t) => normalizeWord(t));
  if (!tokens.length) return [];
  const heard = transcript.filter((w) => normalizeWord(w.text));
  if (!heard.length) throw new Error("the transcript has no words to time the text with");

  // letters on both sides; each transcript letter gets an even share of its word's time
  const a: { ch: string; word: number }[] = [];
  tokens.forEach((t, i) => {
    for (const ch of letters(t)) a.push({ ch, word: i });
  });
  const b: { ch: string; t0: number; t1: number }[] = [];
  for (const w of heard) {
    const ls = letters(w.text);
    const span = Math.max(0, w.end - w.start);
    ls.forEach((ch, k) => b.push({ ch, t0: w.start + (span * k) / ls.length, t1: w.start + (span * (k + 1)) / ls.length }));
  }

  // edit-distance table, then walk back recording which b letter each a letter sits on
  const n = a.length;
  const m = b.length;
  const W = m + 1;
  const cost = new Uint32Array((n + 1) * W);
  for (let i = 0; i <= n; i++) cost[i * W] = i;
  for (let j = 0; j <= m; j++) cost[j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sub = cost[(i - 1) * W + j - 1] + (same(a[i - 1].ch, b[j - 1].ch) ? 0 : 1);
      cost[i * W + j] = Math.min(sub, cost[(i - 1) * W + j] + 1, cost[i * W + j - 1] + 1);
    }
  }
  const at = new Int32Array(n).fill(-1);
  for (let i = n, j = m; i > 0 && j >= 0; ) {
    if (j > 0 && cost[i * W + j] === cost[(i - 1) * W + j - 1] + (same(a[i - 1].ch, b[j - 1].ch) ? 0 : 1)) {
      at[i - 1] = j - 1;
      i--;
      j--;
    } else if (cost[i * W + j] === cost[(i - 1) * W + j] + 1) {
      i--; // a letter the transcript lacks
    } else j--; // a letter only the transcript has
  }

  const start: (number | null)[] = tokens.map(() => null);
  const end: (number | null)[] = tokens.map(() => null);
  a.forEach((x, i) => {
    if (at[i] < 0) return;
    const c = b[at[i]];
    start[x.word] = start[x.word] === null ? c.t0 : Math.min(start[x.word]!, c.t0);
    end[x.word] = end[x.word] === null ? c.t1 : Math.max(end[x.word]!, c.t1);
  });

  // unmatched words fill the gap between their neighbours; times never run backwards
  const out: Word[] = [];
  let prevEnd = heard[0].start;
  for (let i = 0; i < tokens.length; i++) {
    let s = start[i];
    let e = end[i];
    if (s === null || e === null) {
      let k = i + 1;
      while (k < tokens.length && start[k] === null) k++;
      const next = k < tokens.length ? start[k]! : heard[heard.length - 1].end;
      const share = Math.max(0, next - prevEnd) / (k - i);
      s = prevEnd;
      e = prevEnd + share;
    }
    s = Math.max(s, prevEnd);
    e = Math.max(e, s);
    out.push({ text: tokens[i], start: round3(s), end: round3(e) });
    prevEnd = e;
  }
  return out;
}

const round3 = (x: number) => Math.round(x * 1000) / 1000;
const letters = (w: string) => [...normalizeWord(fold(w))];
/** Persian and Arabic letter variants a transcriber may swap. */
const fold = (w: string) => w.replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ؤ/g, "و");
const same = (x: string, y: string) => x === y;
