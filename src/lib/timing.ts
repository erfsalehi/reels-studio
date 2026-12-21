import { FPS, RULES, normalizeWord, type BeatTiming, type ReelSpec, type Timing, type Word } from "../schema";
import { TimingError } from "./errors";

/** Longest run of words that may be joined when script and TTS split a word differently. */
const MAX_JOIN = 4;

export interface ScriptWord {
  /** As written in the script, punctuation included: this is what captions show. */
  text: string;
  norm: string;
  beat: number;
}

export const isSilent = (beat: { vo: string }) => beat.vo.trim() === "";

/**
 * The script split into words, beat by beat. Tokens with nothing speakable in them (a dash, an
 * ellipsis) are attached to the word before them so they still show in the captions.
 */
export function scriptWords(spec: Pick<ReelSpec, "beats">): ScriptWord[] {
  const out: ScriptWord[] = [];
  spec.beats.forEach((beat, b) => {
    let carry = "";
    for (const token of beat.vo.trim().split(/\s+/).filter(Boolean)) {
      const norm = normalizeWord(token);
      const last = out[out.length - 1];
      if (!norm) {
        if (last && last.beat === b) last.text += ` ${token}`;
        else carry += `${token} `;
        continue;
      }
      out.push({ text: carry + token, norm, beat: b });
      carry = "";
    }
  });
  return out;
}

export interface Alignment {
  /** One entry per script word: the script's text with the voice-over's timing (audio-relative). */
  words: Word[];
  /** Per beat: [first, endExclusive) into `words`, or null for a silent beat. */
  ranges: ([number, number] | null)[];
}

const context = (list: string[], at: number) =>
  list
    .slice(Math.max(0, at - 3), at + 4)
    .map((w, k) => (Math.max(0, at - 3) + k === at ? `[${w}]` : w))
    .join(" ");

/**
 * Match the voice-over's words to the script 1:1 after normalizeWord. TTS tokens with nothing
 * speakable are dropped. A word split differently on the two sides (e.g. "twenty-five" vs
 * "twenty" "five") is joined only when the concatenation matches exactly; anything else throws
 * with the first mismatch in context.
 */
export function alignScriptToWords(spec: Pick<ReelSpec, "beats">, rawWords: readonly Word[]): Alignment {
  const script = scriptWords(spec);
  const tts = rawWords.map((w) => ({ ...w, norm: normalizeWord(w.text) })).filter((w) => w.norm);
  const words: Word[] = [];
  let i = 0;
  let j = 0;
  const round = (n: number) => Math.round(n * 1000) / 1000;

  while (i < script.length && j < tts.length) {
    if (script[i].norm === tts[j].norm) {
      words.push({ text: script[i].text, start: tts[j].start, end: tts[j].end });
      i++;
      j++;
      continue;
    }
    let matched = false;
    // One script word spoken as several TTS tokens.
    for (let k = 2; k <= MAX_JOIN && j + k <= tts.length && !matched; k++) {
      const joined = tts.slice(j, j + k).map((t) => t.norm).join("");
      if (joined === script[i].norm) {
        words.push({ text: script[i].text, start: tts[j].start, end: tts[j + k - 1].end });
        i++;
        j += k;
        matched = true;
      }
    }
    // Several script words returned as one TTS token: share its time by letter count.
    for (let k = 2; k <= MAX_JOIN && i + k <= script.length && !matched; k++) {
      const group = script.slice(i, i + k);
      if (group.some((s) => s.beat !== group[0].beat)) break;
      if (group.map((s) => s.norm).join("") !== tts[j].norm) continue;
      const total = group.reduce((n, s) => n + s.norm.length, 0);
      let t = tts[j].start;
      for (const s of group) {
        const end = t + ((tts[j].end - tts[j].start) * s.norm.length) / total;
        words.push({ text: s.text, start: round(t), end: round(end) });
        t = end;
      }
      i += k;
      j++;
      matched = true;
    }
    if (!matched) {
      const beat = spec.beats[script[i].beat];
      throw new TimingError(
        `voice-over does not match the script at word ${i + 1} (beat "${beat.id}"):\n` +
          `  script: ${context(script.map((s) => s.text), i)}\n` +
          `  voice:  ${context(tts.map((t) => t.text), j)}`,
      );
    }
  }
  if (i < script.length) {
    throw new TimingError(
      `the voice-over ends before the script: missing from word ${i + 1}: ${context(script.map((s) => s.text), i)}`,
    );
  }
  if (j < tts.length) {
    throw new TimingError(`the voice-over has words the script does not: ${context(tts.map((t) => t.text), j)}`);
  }

  // In colloquial Persian the conjunction و often sounds like a suffix on the
  // preceding word ("پنج‌و"). If the aligner assigned it zero time exactly on
  // that boundary, share the syllable within the word, preserving the raw take.
  for (let k = 1; k < words.length; k++) {
    const here = words[k], before = words[k - 1];
    if (script[k].norm !== "و" || here.start !== here.end || before.end !== here.start || script[k - 1].beat !== script[k].beat) continue;
    const split = round(Math.max(before.start + RULES.minWordS, here.end - 0.06));
    if (here.end - split >= RULES.minWordS - 1e-9) before.end = here.start = split;
  }
  const ranges = spec.beats.map((_, b): [number, number] | null => {
    let first = -1;
    let last = -1;
    script.forEach((s, k) => {
      if (s.beat !== b) return;
      if (first < 0) first = k;
      last = k;
    });
    return first < 0 ? null : [first, last + 1];
  });
  return { words, ranges };
}

/** Silent beats are allowed only first and/or last, and must say how long they hold. */
export function checkSilentBeats(spec: Pick<ReelSpec, "beats">): string[] {
  const problems: string[] = [];
  const n = spec.beats.length;
  spec.beats.forEach((beat, i) => {
    if (!isSilent(beat)) return;
    if (i !== 0 && i !== n - 1) problems.push(`beat "${beat.id}" is silent but is neither the first nor the last beat`);
    else if (beat.hold_s === undefined || beat.hold_s <= 0) problems.push(`silent beat "${beat.id}" needs hold_s (its length in seconds)`);
  });
  if (n > 0 && spec.beats.every(isSilent)) problems.push("every beat is silent: there is no narration to time");
  return problems;
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Beat timing derived from the voice-over. `rawWords` are relative to the start of the audio file.
 * Returns timing.json and the captions on the global timeline.
 */
export function computeTiming(spec: Pick<ReelSpec, "beats">, rawWords: readonly Word[]): { timing: Timing; captions: Word[] } {
  if (!spec.beats.length) throw new TimingError("reel.yaml has no beats");
  const problems = checkSilentBeats(spec);
  if (problems.length) throw new TimingError(problems.join("; "));

  const { words, ranges } = alignScriptToWords(spec, rawWords);
  const beats = spec.beats;
  const leading = isSilent(beats[0]);
  const voStartFrame = leading ? Math.round((beats[0].hold_s ?? 0) * FPS) : 0;
  const offset = voStartFrame / FPS;
  const captions = words.map((w) => ({ text: w.text, start: r3(w.start + offset), end: r3(w.end + offset) }));

  const voiced = beats.map((b, i) => i).filter((i) => ranges[i] !== null);
  const lastVoiced = voiced[voiced.length - 1];
  const starts: number[] = [];
  let end = 0;
  beats.forEach((beat, i) => {
    const range = ranges[i];
    if (!range) {
      starts.push(i === 0 ? 0 : end);
      if (i !== 0) end += beat.hold_s ?? 0;
      return;
    }
    if (i === voiced[0]) starts.push(leading ? offset : 0);
    else {
      const before = voiced[voiced.indexOf(i) - 1];
      const prev = ranges[before] as [number, number];
      const spoken = captions[prev[1] - 1].end;
      const next = captions[range[0]].start;
      const hold = beats[before].hold_s;
      // a held beat keeps its whole pause; otherwise the cut sits in the middle of the gap
      starts.push(hold === undefined ? (spoken + next) / 2 : Math.max(spoken, Math.min(spoken + hold, next)));
    }
    if (i === lastVoiced) end = captions[range[1] - 1].end + (beat.hold_s ?? RULES.defaultTailS);
  });

  const startFrames = starts.map((s) => Math.round(s * FPS));
  const totalFrames = Math.round(end * FPS);
  const out: BeatTiming[] = beats.map((beat, i) => {
    const next = i + 1 < beats.length ? startFrames[i + 1] : totalFrames;
    const frames = next - startFrames[i];
    if (frames < 1) throw new TimingError(`beat "${beat.id}" comes out at ${frames} frames; every beat needs at least 1`);
    return {
      id: beat.id,
      start_s: r3(starts[i]),
      end_s: r3(i + 1 < beats.length ? starts[i + 1] : end),
      start_frame: startFrames[i],
      frames,
      words: ranges[i],
    };
  });
  const timing: Timing = {
    fps: FPS,
    total_frames: totalFrames,
    total_s: r3(totalFrames / FPS),
    vo_start_frame: voStartFrame,
    vo_end_s: captions.length ? captions[captions.length - 1].end : 0,
    beats: out,
  };
  return { timing, captions };
}
