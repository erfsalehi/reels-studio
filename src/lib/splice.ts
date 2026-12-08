import { readFileSync, writeFileSync } from "node:fs";
import type { Word } from "../schema";
import { ReelError } from "./errors";

/** Mono 16-bit audio with the word timings of what is said in it. */
export interface Take {
  samples: Int16Array;
  words: Word[];
}
/** A new recording of the voiced beats `first`..`last` (positions in the list of voiced beats). */
export interface Retake extends Take {
  first: number;
  last: number;
}

const FADE_S = 0.008;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** RMS over the spoken parts only, so pauses don't count. */
function speechRms({ samples, words }: Take, rate: number): number {
  let sum = 0;
  let n = 0;
  for (const w of words) {
    const end = Math.min(samples.length, Math.round(w.end * rate));
    for (let i = Math.round(w.start * rate); i < end; i++, n++) sum += samples[i] ** 2;
  }
  return n ? Math.sqrt(sum / n) : 0;
}

/**
 * Replace some beats of a voice-over and leave the others sample for sample as they were. Cuts sit in the
 * middle of the pause between two beats; a retake keeps the pauses of the beats it replaces and is
 * brought to their level. `counts` is how many of `old.words` each voiced beat has.
 */
export function spliceBeats(old: Take, counts: readonly number[], retakes: readonly Retake[], rate: number): Take {
  const at = [0];
  for (const c of counts) at.push(at[at.length - 1] + c);
  if (at[at.length - 1] !== old.words.length) throw new ReelError(`the old voice-over has ${old.words.length} words, the script ${at[at.length - 1]}: re-record all of it`);
  const cuts = at.map((w, k) =>
    k === 0 ? 0 : k === counts.length ? old.samples.length : Math.round(((old.words[w - 1].end + old.words[w].start) / 2) * rate),
  );

  const parts: Int16Array[] = [];
  const words: Word[] = [];
  let pos = 0;
  const add = (samples: Int16Array, ws: readonly Word[], shift: number) => {
    for (const w of ws) words.push({ text: w.text, start: round3(w.start + shift), end: round3(w.end + shift) });
    parts.push(samples);
    pos += samples.length;
  };

  for (let k = 0; k < counts.length; ) {
    const r = retakes.find((x) => x.first === k);
    if (!r) {
      add(old.samples.slice(cuts[k], cuts[k + 1]), old.words.slice(at[k], at[k + 1]), (pos - cuts[k]) / rate);
      k++;
      continue;
    }
    const was = old.words.slice(at[k], at[r.last + 1]);
    const from = Math.round(r.words[0].start * rate) - (Math.round(was[0].start * rate) - cuts[k]);
    const to = Math.round(r.words[r.words.length - 1].end * rate) + (cuts[r.last + 1] - Math.round(was[was.length - 1].end * rate));
    const level = speechRms(r, rate);
    const gain = level ? Math.min(2, Math.max(0.5, speechRms({ samples: old.samples, words: was }, rate) / level)) : 1;
    const fade = Math.round(FADE_S * rate);
    // outside the take there is only silence
    const clip = Int16Array.from({ length: to - from }, (_, i) => {
      const edge = Math.min(1, i / fade, (to - from - 1 - i) / fade);
      return Math.max(-32768, Math.min(32767, Math.round((r.samples[from + i] ?? 0) * gain * edge)));
    });
    add(clip, r.words, (pos - from) / rate);
    k = r.last + 1;
  }

  const samples = new Int16Array(pos);
  let o = 0;
  for (const p of parts) {
    samples.set(p, o);
    o += p.length;
  }
  return { samples, words };
}

/**
 * Make the pause after word `after` exactly `seconds` long, for each entry, by adding silence to or taking
 * it from the middle of the pause that is there. Running it again changes nothing.
 */
export function setPauses(take: Take, pauses: readonly { after: number; seconds: number }[], rate: number): Take {
  let { samples, words } = take;
  for (const { after, seconds } of pauses) {
    const gap = words[after + 1].start - words[after].end;
    const delta = Math.round((seconds - gap) * rate);
    if (Math.abs(delta) < rate / 1000) continue;
    const mid = Math.round(((words[after].end + words[after + 1].start) / 2) * rate);
    const out = new Int16Array(samples.length + delta);
    const cut = delta < 0 ? mid + Math.ceil(delta / 2) : mid;
    out.set(samples.subarray(0, cut));
    out.set(samples.subarray(delta < 0 ? cut - delta : cut), delta < 0 ? cut : cut + delta);
    // the breath on either side fades into the new silence instead of clicking
    if (delta > 0) {
      const fade = Math.min(Math.round(FADE_S * rate), cut, out.length - cut - delta);
      for (let i = 0; i < fade; i++) {
        out[cut - 1 - i] = Math.round((out[cut - 1 - i] * i) / fade);
        out[cut + delta + i] = Math.round((out[cut + delta + i] * i) / fade);
      }
    }
    samples = out;
    words = words.map((w, i) => (i > after ? { ...w, start: round3(w.start + delta / rate), end: round3(w.end + delta / rate) } : w));
  }
  return { samples, words };
}

/** Samples of a mono 16-bit PCM WAV, as `toWav48` writes it. */
export function readWav(path: string): { samples: Int16Array; rate: number } {
  const b = readFileSync(path);
  let rate = 0;
  for (let p = 12; p + 8 <= b.length; ) {
    const id = b.toString("latin1", p, p + 4);
    const size = b.readUInt32LE(p + 4);
    if (id === "fmt ") {
      rate = b.readUInt32LE(p + 12);
      if (b.readUInt16LE(p + 10) !== 1 || b.readUInt16LE(p + 22) !== 16) throw new ReelError(`${path} is not mono 16-bit`);
    } else if (id === "data") {
      const n = Math.floor(Math.min(size, b.length - p - 8) / 2);
      return { rate, samples: Int16Array.from({ length: n }, (_, i) => b.readInt16LE(p + 8 + i * 2)) };
    }
    p += 8 + size + (size % 2);
  }
  throw new ReelError(`${path} has no audio data`);
}

export function writeWav(path: string, samples: Int16Array, rate: number): void {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0, "latin1");
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write("WAVEfmt ", 8, "latin1");
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36, "latin1");
  b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(s, 44 + i * 2));
  writeFileSync(path, b);
}
