import assert from "node:assert/strict";
import { test } from "node:test";
import { voicePlan, voiceProvider } from "../src/cli/commands/vo";
import { ApiError } from "../src/lib/errors";
import { estimateWordTimings, geminiKey, geminiModelId, geminiSpeech, geminiSpeechBody, isGeminiTts, type RequestFn } from "../src/lib/gemini";
import { OpenRouter } from "../src/lib/openrouter";

const req = { input: "سلام دنیا.", model: "google/gemini-3.8-flash-tts", voice: "Charon", instructions: "A calm host." };

test("a Gemini voice model is recognised with or without OpenRouter's prefix, and mapped to Google's id", () => {
  assert.equal(isGeminiTts("google/gemini-3.8-flash-tts"), true);
  assert.equal(isGeminiTts("gemini-3.8-flash-lite-tts"), true);
  assert.equal(isGeminiTts("elevenlabs/eleven-v4"), false);
  assert.equal(isGeminiTts("google/lyria-3-clip-preview"), false);
  assert.equal(geminiModelId("google/gemini-3.8-flash-tts"), "gemini-3.8-flash-tts");
  assert.equal(geminiKey({ GEMINI_API_KEY: "g" }), "g");
  assert.equal(geminiKey({ GOOGLE_API_KEY: "x" }), undefined);
  assert.equal(geminiKey({}), undefined);
});

test("the request sends the script word for word and the direction as style metadata", () => {
  assert.deepEqual(geminiSpeechBody(req), {
    contents: [{ role: "user", parts: [{ text: "سلام دنیا.", speech_metadata: { style: "A calm host." } }] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { voice: "Charon" } } },
  });
  const plain = geminiSpeechBody({ ...req, instructions: undefined }) as { contents: { parts: object[] }[] };
  assert.deepEqual(plain.contents[0].parts, [{ text: "سلام دنیا." }]);
  const fast = geminiSpeechBody({ ...req, speed: 1.2 }) as { contents: { parts: { speech_metadata: { style: string } }[] }[] };
  assert.match(fast.contents[0].parts[0].speech_metadata.style, /A calm host\. Speak at about 1\.2x/);
});

test("geminiSpeech posts to generateContent with the key in a header and decodes the audio", async () => {
  const calls: { url: string; init: RequestInit; service?: string }[] = [];
  const audio = Buffer.from([82, 73, 70, 70, 1, 2, 3, 4]);
  const request: RequestFn = async (url, init, _t, _label, service) => {
    calls.push({ url, init, service });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/wav", data: audio.toString("base64") } }] } }] }));
  };
  const res = await geminiSpeech(req, "secret", request);
  assert.equal(calls[0].url, "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent");
  assert.equal((calls[0].init.headers as Record<string, string>)["x-goog-api-key"], "secret");
  assert.ok(!calls[0].url.includes("secret"), "the key never goes in the URL");
  assert.equal(calls[0].service, "Gemini");
  assert.deepEqual([...res.audioBytes], [...audio]);
  assert.equal(res.mediaType, "audio/wav");
});

test("geminiSpeech says why when the answer carries no audio", async () => {
  const blocked: RequestFn = async () => new Response(JSON.stringify({ promptFeedback: { blockReason: "SAFETY" } }));
  await assert.rejects(geminiSpeech(req, "k", blocked), (e: unknown) => e instanceof ApiError && /no audio \(SAFETY\)/.test(e.message));
});

/** 1 kHz test audio: sound (amplitude 9000) in the given [from, to) second ranges, silence elsewhere. */
const tone = (seconds: number, ranges: [number, number][]) => {
  const s = new Int16Array(seconds * 1000);
  for (const [a, b] of ranges) for (let i = a * 1000; i < b * 1000; i++) s[i] = i % 2 ? 9000 : -9000;
  return s;
};

test("estimateWordTimings puts each phrase between the pauses and shares it out by word length", () => {
  const words = estimateWordTimings("aaaa bb. cccccc dd", tone(4, [[0.5, 1.5], [2, 3]]), 1000);
  assert.deepEqual(words.map((w) => w.text), ["aaaa", "bb.", "cccccc", "dd"]);
  assert.equal(words[0].start, 0.5);
  assert.equal(words[1].end, 1.5);
  assert.equal(words[2].start, 2);
  assert.equal(words[3].end, 3);
  // longer words get more time, and words never overlap or run backwards
  assert.ok(words[0].end - words[0].start > words[1].end - words[1].start);
  assert.ok(words[2].end - words[2].start > words[3].end - words[3].start);
  for (let i = 1; i < words.length; i++) assert.ok(words[i].start >= words[i - 1].end, `word ${i} starts before the last one ends`);
  // many short words in little audio still come out in order, none overlapping
  const crowded = estimateWordTimings(Array.from({ length: 40 }, (_, i) => `w${i}`).join(" "), tone(1, [[0.1, 0.9]]), 1000);
  for (let i = 1; i < crowded.length; i++) assert.ok(crowded[i].start >= crowded[i - 1].end && crowded[i].end > crowded[i].start, `crowded word ${i}`);
});

test("estimateWordTimings copes with no usable pause, vowel marks and silence", () => {
  const one = estimateWordTimings("aa bb. cc", tone(2, [[0.2, 1.8]]), 1000);
  assert.equal(one[0].start, 0.2);
  assert.equal(one[2].end, 1.8);
  // harakat add no length: the marked word gets the same share as the plain one
  const marked = estimateWordTimings("سَلام سلام", tone(2, [[0, 2]]), 1000);
  assert.ok(Math.abs(marked[0].end - marked[0].start - (marked[1].end - marked[1].start)) < 0.03);
  assert.deepEqual(estimateWordTimings("… !", tone(1, [[0, 1]]), 1000), []);
  assert.throws(() => estimateWordTimings("aa", new Int16Array(1000), 1000), /silent/);
});

test("voicePlan uses Google's API for a Gemini voice only when its key is set, and says how the words are timed", () => {
  const saved = { g: process.env.GEMINI_API_KEY, o: process.env.OPENROUTER_API_KEY };
  try {
    delete process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    const withKey = new OpenRouter({ apiKey: "or", costLog: null });
    const noKey = new OpenRouter({ costLog: null });
    assert.deepEqual(voicePlan(withKey, "google/gemini-3.8-flash-tts", "scribe"), { tts: "openrouter", timing: "scribe" });
    assert.deepEqual(voicePlan(withKey, "elevenlabs/eleven-v4", "scribe"), { tts: "openrouter", timing: "" });
    process.env.GEMINI_API_KEY = "g";
    assert.deepEqual(voicePlan(withKey, "google/gemini-3.8-flash-tts", "scribe"), { tts: "gemini", timing: "scribe" });
    assert.equal(voicePlan(noKey, "google/gemini-3.8-flash-tts", "scribe").timing, "the pauses in the audio (estimate)");
    assert.equal(voicePlan(withKey, "elevenlabs/eleven-v4", "scribe").tts, "openrouter");
    // both keys set: the provider option picks either one
    assert.equal(voicePlan(withKey, "google/gemini-3.8-flash-tts", "scribe", "openrouter").tts, "openrouter");
    assert.equal(voicePlan(withKey, "google/gemini-3.8-flash-tts", "scribe", "gemini").tts, "gemini");
    assert.throws(() => voicePlan(withKey, "elevenlabs/eleven-v4", "scribe", "gemini"), /needs a Gemini voice model/);
    delete process.env.GEMINI_API_KEY;
    assert.throws(() => voicePlan(withKey, "google/gemini-3.8-flash-tts", "scribe", "gemini"), /GEMINI_API_KEY is not set/);
    assert.equal(voiceProvider(undefined, {}), "auto");
    assert.equal(voiceProvider(undefined, { REEL_TTS_PROVIDER: "OpenRouter" }), "openrouter");
    assert.equal(voiceProvider("gemini", { REEL_TTS_PROVIDER: "openrouter" }), "gemini");
    assert.throws(() => voiceProvider("google"), /use openrouter, gemini or auto/);
  } finally {
    for (const [k, v] of [["GEMINI_API_KEY", saved.g], ["OPENROUTER_API_KEY", saved.o]] as const) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
