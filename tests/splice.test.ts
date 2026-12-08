import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { readWav, setPauses, spliceBeats, writeWav } from "../src/lib/splice";

const RATE = 1000;
/** Words of constant level `v`, silence between. */
const take = (v: number, length: number, words: [string, number, number][]) => {
  const samples = new Int16Array(length);
  for (const [, s, e] of words) samples.fill(v, s * RATE, e * RATE);
  return { samples, words: words.map(([text, start, end]) => ({ text, start, end })) };
};

describe("re-recording some beats", () => {
  // three beats: a (0.1-0.5), b c (0.7-1.2), d (1.6-2.0)
  const old = take(1000, 2200, [["a", 0.1, 0.5], ["b", 0.7, 0.9], ["c", 1, 1.2], ["d", 1.6, 2]]);

  test("the new beat keeps the old pauses and level; the others are untouched and only move", () => {
    const re = { ...take(500, 2000, [["b", 0.5, 0.9], ["c", 1, 1.4]]), first: 1, last: 1 };
    const out = spliceBeats(old, [1, 2, 1], [re], RATE);
    // the new line is 0.9 s instead of 0.5 s, so d moves by 0.4 s
    assert.deepEqual(out.words, [
      { text: "a", start: 0.1, end: 0.5 },
      { text: "b", start: 0.7, end: 1.1 },
      { text: "c", start: 1.2, end: 1.6 },
      { text: "d", start: 2, end: 2.4 },
    ]);
    assert.equal(out.samples.length, 2600);
    assert.deepEqual(out.samples.slice(0, 600), old.samples.slice(0, 600));
    assert.deepEqual(out.samples.slice(1800), old.samples.slice(1400));
    assert.equal(out.samples[900], 1000);
  });

  test("several beats in one take, at the end, running past the end of the take", () => {
    const re = { ...take(1000, 900, [["b", 0, 0.2], ["c", 0.3, 0.5], ["d", 0.6, 0.9]]), first: 1, last: 2 };
    const out = spliceBeats(old, [1, 2, 1], [re], RATE);
    assert.deepEqual(out.words.map((w) => w.start), [0.1, 0.7, 1, 1.3]);
    assert.equal(out.samples.length, 600 + 100 + 900 + 200);
  });

  test("a script whose word count changed elsewhere is refused", () => {
    assert.throws(() => spliceBeats(old, [1, 1, 1], [], RATE), /re-record all/);
  });

  test("pauses are set to an exact length, longer or shorter, and only once", () => {
    const longer = setPauses(old, [{ after: 0, seconds: 1 }, { after: 2, seconds: 0.2 }], RATE);
    assert.deepEqual(longer.words.map((w) => w.start), [0.1, 1.5, 1.8, 2.2]);
    assert.equal(longer.samples.length, 2200 + 800 - 200);
    assert.equal(longer.samples[1000], 0);
    assert.equal(longer.samples[1600], 1000);
    assert.equal(longer.samples[2300], 1000);
    assert.equal(setPauses(longer, [{ after: 0, seconds: 1 }], RATE).samples, longer.samples);
  });

  test("wav round trip", () => {
    const dir = mkdtempSync(join(tmpdir(), "splice-"));
    try {
      writeWav(join(dir, "x.wav"), old.samples, 48000);
      assert.deepEqual(readWav(join(dir, "x.wav")), { samples: old.samples, rate: 48000 });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
