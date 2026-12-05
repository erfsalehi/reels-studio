import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { Timing } from "../src/schema";
import { TimingError } from "../src/lib/errors";
import { alignScriptToWords, computeTiming, scriptWords } from "../src/lib/timing";
import { makeSpec, wordsFor } from "./helpers";

// one 0.10-0.40, two 0.45-0.75, three 0.80-1.10, four 1.15-1.45
const WORDS = wordsFor("one two three four");
const sumFrames = (t: Timing) => t.beats.reduce((n, b) => n + b.frames, 0);

describe("computeTiming", () => {
  test("voiced-only reel: beats split at the gap midpoint, tail after the last word", () => {
    const spec = makeSpec([{ id: "b1", vo: "One two" }, { id: "b2", vo: "three, four." }]);
    const { timing, captions } = computeTiming(spec, WORDS);
    assert.ok(Timing.safeParse(timing).success);
    assert.equal(timing.vo_start_frame, 0);
    assert.deepEqual(timing.beats.map((b) => [b.id, b.start_frame, b.frames, b.words]), [
      ["b1", 0, 23, [0, 2]],
      ["b2", 23, 45, [2, 4]],
    ]);
    assert.equal(timing.beats[1].start_s, 0.775);
    assert.equal(timing.total_frames, 68); // (1.45 + 0.8 default tail) * 30 = 67.5 -> 68
    assert.equal(sumFrames(timing), timing.total_frames);
    assert.equal(timing.vo_end_s, 1.45);
    // Captions show the script's own spelling and punctuation.
    assert.deepEqual(captions.map((c) => c.text), ["One", "two", "three,", "four."]);
    assert.equal(captions[0].start, 0.1);
  });

  test("leading silent beat shifts the voice-over and captions onto the global timeline", () => {
    const spec = makeSpec([
      { id: "intro", vo: "", hold_s: 1 },
      { id: "b1", vo: "one two" },
      { id: "b2", vo: "three four" },
    ]);
    const { timing, captions } = computeTiming(spec, WORDS);
    assert.equal(timing.vo_start_frame, 30);
    assert.deepEqual(timing.beats.map((b) => [b.id, b.start_frame, b.frames, b.words]), [
      ["intro", 0, 30, null],
      ["b1", 30, 23, [0, 2]],
      ["b2", 53, 45, [2, 4]],
    ]);
    assert.equal(captions[0].start, 1.1);
    assert.equal(captions[3].end, 2.45);
    assert.equal(timing.total_frames, 98);
    assert.equal(sumFrames(timing), timing.total_frames);
  });

  test("trailing silent beat adds its hold after the last voiced beat's own hold", () => {
    const spec = makeSpec([
      { id: "b1", vo: "one two" },
      { id: "b2", vo: "three four", hold_s: 0.55 },
      { id: "end", vo: "", hold_s: 1.5 },
    ]);
    const { timing } = computeTiming(spec, WORDS);
    assert.deepEqual(timing.beats.map((b) => [b.id, b.start_frame, b.frames]), [
      ["b1", 0, 23],
      ["b2", 23, 37],
      ["end", 60, 45],
    ]);
    assert.equal(timing.total_frames, 105);
    assert.equal(timing.total_s, 3.5);
    assert.equal(sumFrames(timing), timing.total_frames);
  });

  test("frames always sum exactly to total_frames", () => {
    const text = Array.from({ length: 40 }, (_, i) => `w${i}`).join(" ");
    const words = wordsFor(text, 0.137, 0.213, 0.071);
    const vo = text.split(" ");
    const beats = Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, vo: vo.slice(i * 5, i * 5 + 5).join(" ") }));
    const { timing } = computeTiming(makeSpec([{ id: "in", vo: "", hold_s: 0.733 }, ...beats, { id: "out", vo: "", hold_s: 1.27 }]), words);
    assert.equal(sumFrames(timing), timing.total_frames);
    timing.beats.forEach((b, i) => {
      if (i > 0) assert.equal(b.start_frame, timing.beats[i - 1].start_frame + timing.beats[i - 1].frames);
    });
  });

  test("a silent beat in the middle is an error", () => {
    const spec = makeSpec([{ id: "b1", vo: "one two" }, { id: "gap", vo: "", hold_s: 1 }, { id: "b2", vo: "three four" }]);
    assert.throws(() => computeTiming(spec, WORDS), (e: Error) => e instanceof TimingError && /"gap" is silent/.test(e.message));
  });

  test("a silent beat without hold_s is an error", () => {
    const spec = makeSpec([{ id: "intro", vo: "" }, { id: "b1", vo: "one two three four" }]);
    assert.throws(() => computeTiming(spec, WORDS), /needs hold_s/);
  });
});

describe("alignScriptToWords", () => {
  test("drops unspeakable TTS tokens and joins words split differently", () => {
    const spec = makeSpec([{ id: "b1", vo: "It's twenty-five o'clock — really!" }]);
    const tts = [
      { text: "It's", start: 0, end: 0.2 },
      { text: "twenty", start: 0.25, end: 0.5 },
      { text: "-", start: 0.5, end: 0.5 },
      { text: "five", start: 0.55, end: 0.8 },
      { text: "o'clock", start: 0.85, end: 1.2 },
      { text: "...", start: 1.2, end: 1.3 },
      { text: "really", start: 1.35, end: 1.7 },
    ];
    const { words, ranges } = alignScriptToWords(spec, tts);
    assert.deepEqual(words, [
      { text: "It's", start: 0, end: 0.2 },
      { text: "twenty-five", start: 0.25, end: 0.8 },
      { text: "o'clock —", start: 0.85, end: 1.2 },
      { text: "really!", start: 1.35, end: 1.7 },
    ]);
    assert.deepEqual(ranges, [[0, 4]]);
  });

  test("one TTS token covering several script words is shared by letter count", () => {
    const spec = makeSpec([{ id: "b1", vo: "New York" }]);
    const { words } = alignScriptToWords(spec, [{ text: "NewYork", start: 1, end: 1.7 }]);
    assert.deepEqual(words, [
      { text: "New", start: 1, end: 1.3 },
      { text: "York", start: 1.3, end: 1.7 },
    ]);
  });

  test("a real mismatch throws with the first difference in context", () => {
    const spec = makeSpec([{ id: "b1", vo: "the cat sat" }, { id: "b2", vo: "on the mat" }]);
    assert.throws(
      () => alignScriptToWords(spec, wordsFor("the dog sat on the mat")),
      (e: Error) => e instanceof TimingError && /word 2 \(beat "b1"\)/.test(e.message) && /\[cat\]/.test(e.message) && /\[dog\]/.test(e.message),
    );
  });

  test("missing or extra words throw", () => {
    const spec = makeSpec([{ id: "b1", vo: "one two three" }]);
    assert.throws(() => alignScriptToWords(spec, wordsFor("one two")), /ends before the script/);
    assert.throws(() => alignScriptToWords(spec, wordsFor("one two three four")), /words the script does not/);
  });

  test("scriptWords attaches leading unspeakable tokens to the next word", () => {
    assert.deepEqual(scriptWords(makeSpec([{ id: "b1", vo: "— wait" }])).map((w) => w.text), ["— wait"]);
  });
});
