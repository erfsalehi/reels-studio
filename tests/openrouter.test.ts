import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { ApiError, ReelError } from "../src/lib/errors";
import { OpenRouter, retryAfterMs, type FetchLike } from "../src/lib/openrouter";
import { tempDir } from "./helpers";

interface Call {
  url: string;
  init?: RequestInit;
}

/** A fetch that answers from a script of responses (or thrown errors) and records each call. */
function fakeFetch(script: (Response | Error | (() => Response))[]) {
  const calls: Call[] = [];
  const fn: FetchLike = async (url, init) => {
    calls.push({ url, init });
    const next = script.shift();
    if (!next) throw new Error("fake fetch: no more responses");
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next() : next;
  };
  return { fn, calls };
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

function client(script: Parameters<typeof fakeFetch>[0], over: Partial<ConstructorParameters<typeof OpenRouter>[0]> = {}) {
  const f = fakeFetch(script);
  const sleeps: number[] = [];
  const api = new OpenRouter({
    apiKey: "sk-test",
    fetch: f.fn,
    sleep: async (ms) => void sleeps.push(ms),
    random: () => 0,
    costLog: null,
    ...over,
  });
  return { api, calls: f.calls, sleeps };
}

const MP3 = Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0]); // "ID3" header
const WORDS = [
  { text: "Hello", start: 0.05, end: 0.4 },
  { text: "world.", start: 0.45, end: 0.9 },
];
const REQ = { input: "Hello world.", model: "elevenlabs/eleven-v4", voice: "brian" };

describe("retry and backoff", () => {
  test("retries 5xx and 429 with exponential backoff, then succeeds", async () => {
    const { api, calls, sleeps } = client([json({}, 503), json({}, 429), json({}, 502), json({ ok: 1 })]);
    const res = await api.request("https://x/y", { method: "GET" }, 1000);
    assert.equal(res.status, 200);
    assert.equal(calls.length, 4);
    assert.deepEqual(sleeps, [1000, 2000, 4000]);
  });

  test("honours Retry-After", async () => {
    const { api, sleeps } = client([json({}, 429, { "retry-after": "7" }), json({})]);
    await api.request("https://x/y", {}, 1000);
    assert.deepEqual(sleeps, [7000]);
    assert.equal(retryAfterMs("Wed, 21 Oct 2015 07:28:05 GMT", Date.parse("Wed, 21 Oct 2015 07:28:00 GMT")), 5000);
  });

  test("network errors are retried; gives up after 4 attempts", async () => {
    const { api, calls } = client([new TypeError("fetch failed"), new TypeError("fetch failed"), new TypeError("fetch failed"), new TypeError("fetch failed")]);
    await assert.rejects(api.request("https://x/y", {}, 1000), (e: Error) => e instanceof ApiError && /network error/.test(e.message));
    assert.equal(calls.length, 4);
  });

  test("other 4xx fail at once with the status", async () => {
    const { api, calls } = client([json({ error: { message: "bad voice" } }, 400)]);
    await assert.rejects(api.request("https://x/y", {}, 1000), (e: Error) => e instanceof ApiError && e.status === 400 && /bad voice/.test(e.message));
    assert.equal(calls.length, 1);
  });

  test("a timeout aborts the request and is retried", async () => {
    const hang: FetchLike = (_url, init) =>
      new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)));
    let n = 0;
    const api = new OpenRouter({ apiKey: "k", costLog: null, sleep: async () => {}, fetch: (u, i) => (n++ < 1 ? hang(u, i) : Promise.resolve(json({}))) });
    const res = await api.request("https://x/y", {}, 20);
    assert.equal(res.status, 200);
    assert.equal(n, 2);
  });

  test("a missing key names OPENROUTER_API_KEY and .env", async () => {
    const { api, calls } = client([], { apiKey: "" });
    await assert.rejects(api.speech(REQ), (e: Error) => e instanceof ReelError && /OPENROUTER_API_KEY/.test(e.message) && /\.env/.test(e.message));
    assert.equal(calls.length, 0);
  });
});

describe("speech with word timestamps", () => {
  test("inline base64 variant", async () => {
    const { api, calls } = client([json({ audio: MP3.toString("base64"), media_type: "audio/mpeg", words: WORDS })]);
    const res = await api.speechWithTimestamps({ ...REQ, instructions: "warm", speed: 1.1 });
    assert.deepEqual(Buffer.from(res.audioBytes), MP3);
    assert.equal(res.mediaType, "audio/mpeg");
    assert.equal(res.pcm, undefined);
    assert.deepEqual(res.words, WORDS);
    assert.match(calls[0].url, /\/audio\/speech$/);
    const body = JSON.parse(String(calls[0].init?.body));
    assert.deepEqual(body, { model: "elevenlabs/eleven-v4", input: "Hello world.", voice: "brian", instructions: "warm", speed: 1.1, response_format: "mp3", timestamp_granularities: ["word"] });
    assert.equal((calls[0].init?.headers as Record<string, string>).Authorization, "Bearer sk-test");
  });

  test("url variant downloads the audio without sending the key", async () => {
    const { api, calls } = client([
      json({ url: "https://cdn.example/a.mp3", expires_at: "2026-12-05T00:00:00Z", media_type: "audio/mpeg", words: WORDS }),
      new Response(MP3, { headers: { "content-type": "audio/mpeg" } }),
    ]);
    const res = await api.speechWithTimestamps(REQ);
    assert.deepEqual(Buffer.from(res.audioBytes), MP3);
    assert.deepEqual(res.words, WORDS);
    assert.equal(calls[1].url, "https://cdn.example/a.mp3");
    assert.equal(calls[1].init?.headers, undefined);
  });

  test("raw PCM media type is flagged for the WAV conversion", async () => {
    const { api } = client([json({ audio: Buffer.from([1, 2, 3, 4]).toString("base64"), media_type: "audio/pcm", words: WORDS })]);
    assert.deepEqual((await api.speechWithTimestamps({ ...REQ, model: "google/gemini-tts" })).pcm, { rate: 24000, channels: 1 });
  });

  test("no words -> an error naming a model that has them", async () => {
    for (const reply of [json({ audio: MP3.toString("base64"), media_type: "audio/mpeg" }), new Response(MP3, { headers: { "content-type": "audio/mpeg" } })]) {
      const { api } = client([reply]);
      await assert.rejects(api.speechWithTimestamps({ ...REQ, model: "other/tts" }), (e: Error) => /does not return word timings/.test(e.message) && /elevenlabs\/eleven-v4/.test(e.message));
    }
  });
});

describe("images, music, voices, cost log", () => {
  test("images: b64 and url results, refs as data URLs, cost logged", async () => {
    const dir = tempDir();
    const ref = join(dir, "ref.png");
    writeFileSync(ref, Buffer.from("png-bytes"));
    const costLog = join(dir, "logs", "costs.csv");
    const { api, calls } = client(
      [
        json({ data: [{ b64_json: Buffer.from("img1").toString("base64"), media_type: "image/png" }, { url: "https://cdn/x.jpg", media_type: "image/jpeg" }], usage: { cost: 0.018 } }),
        new Response(Buffer.from("img2")),
      ],
      { costLog },
    );
    const res = await api.image({ prompt: "p", out: join(dir, "out", "shot.png"), model: "m", resolution: "2K", refs: [ref], n: 2 });
    assert.deepEqual(res.files, [join(dir, "out", "shot_1.png"), join(dir, "out", "shot_2.jpg")]);
    assert.equal(readFileSync(res.files[1], "utf-8"), "img2");
    const body = JSON.parse(String(calls[0].init?.body));
    assert.equal(body.aspect_ratio, "9:16");
    assert.equal(body.resolution, "2K");
    assert.equal(body.input_references[0].image_url.url, `data:image/png;base64,${Buffer.from("png-bytes").toString("base64")}`);
    const csv = readFileSync(costLog, "utf-8").trim().split("\n");
    assert.equal(csv[0], "time,kind,model,output,cost_usd");
    assert.match(csv[1], /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d,image,m,.*shot\.png,0\.0180$/);
  });

  test("music: SSE chunks are joined; Lyria raw PCM is 48 kHz stereo", async () => {
    const pcm = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
    const half = (b: Buffer) => b.toString("base64");
    const sse = [
      ": keep-alive",
      `data: ${JSON.stringify({ choices: [{ delta: { audio: { data: half(pcm.subarray(0, 3)) } } }] })}`,
      "",
      `data: ${JSON.stringify({ choices: [{ delta: { audio: { data: half(pcm.subarray(3)) } } }], usage: { cost: 0.04 } })}`,
      "data: [DONE]",
      "",
    ].join("\n");
    const { api, calls } = client([new Response(sse, { headers: { "content-type": "text/event-stream" } })]);
    const res = await api.music({ prompt: "lofi", model: "google/lyria-3-clip-preview", seed: 7 });
    assert.deepEqual(Buffer.from(res.audioBytes), pcm);
    assert.equal(res.cost, 0.04);
    assert.deepEqual(res.pcm, { rate: 48000, channels: 2 });
    const body = JSON.parse(String(calls[0].init?.body));
    assert.deepEqual(body.modalities, ["text", "audio"]);
    assert.equal(body.stream, true);
    assert.equal(body.seed, 7);
  });

  test("music with no audio is an error", async () => {
    const { api } = client([new Response("data: [DONE]\n")]);
    await assert.rejects(api.music({ prompt: "x", model: "m" }), /no audio came back/);
  });

  test("voices for a model", async () => {
    const { api } = client([
      json({ data: [{ id: "elevenlabs/eleven-v4", output_modalities: [{ type: "speech", supported_parameters: { voice: { values: ["brian", "rachel"] } } }] }] }),
    ]);
    assert.deepEqual(await api.voices("elevenlabs/eleven-v4"), ["brian", "rachel"]);
  });
});
