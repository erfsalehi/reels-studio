import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { alignTextToTranscript } from "../src/lib/align";
import { returnsWordTimings } from "../src/lib/openrouter";

const w = (text: string, start: number, end: number) => ({ text, start, end });

describe("aligning a text to a transcript of its audio", () => {
  test("an exact transcript gives each word its own times, in the text's spelling", () => {
    const out = alignTextToTranscript("داوَر! گُلِه!", [w("داور", 0.1, 0.5), w("گله", 0.55, 0.9)]);
    assert.deepEqual(out, [w("داوَر!", 0.1, 0.5), w("گُلِه!", 0.55, 0.9)]);
  });

  test("a misspelt, split or joined transcript still times every text word", () => {
    const out = alignTextToTranscript("توپ تو بود", [w("طوپ", 0, 0.3), w("توبود", 0.35, 0.95)]);
    assert.deepEqual(out.map((x) => x.text), ["توپ", "تو", "بود"]);
    assert.equal(out[0].start, 0);
    assert.equal(out[1].start, 0.35);
    assert.ok(out[1].end <= out[2].start + 1e-9 && out[2].end === 0.95, JSON.stringify(out));
  });

  test("Arabic letter forms from the transcriber match the Persian ones", () => {
    const out = alignTextToTranscript("یک کار", [w("يك", 0, 0.2), w("كار", 0.3, 0.6)]);
    assert.deepEqual(out, [w("یک", 0, 0.2), w("کار", 0.3, 0.6)]);
  });

  test("a word the transcript missed fills the gap between its neighbours; times never run backwards", () => {
    const out = alignTextToTranscript("one two three", [w("one", 0, 0.4), w("three", 1.0, 1.4)]);
    assert.deepEqual(out.map((x) => x.text), ["one", "two", "three"]);
    assert.ok(out[1].start >= out[0].end && out[1].end <= out[2].start, JSON.stringify(out));
    for (let i = 1; i < out.length; i++) assert.ok(out[i].start >= out[i - 1].end - 1e-9);
  });

  test("only ElevenLabs speech models return their own word timings", () => {
    assert.equal(returnsWordTimings("elevenlabs/eleven-v4"), true);
    assert.equal(returnsWordTimings("google/gemini-3.8-flash-tts"), false);
  });
});
