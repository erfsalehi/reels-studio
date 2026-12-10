import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { run } from "../src/cli/commands/sfx";
import { ELEVENLABS_API, SFX_MODEL, SoundJobs, elevenKey, soundBody, soundEffect, type FetchFn } from "../src/lib/elevenlabs";
import { ApiError, ReelError, UsageError } from "../src/lib/errors";
import { duration, ffmpeg } from "../src/lib/ffmpeg";
import { reelsDir, setReelsDir } from "../src/lib/paths";

test("the key comes only from ELEVENLABS_API_KEY", () => {
  assert.equal(elevenKey({ ELEVENLABS_API_KEY: "k" }), "k");
  assert.equal(elevenKey({ ELEVENLABS_API_KEY: "" }), undefined);
  assert.equal(elevenKey({}), undefined);
});

test("the request body carries the prompt and only the options that were set", () => {
  assert.deepEqual(soundBody({ text: "a referee whistle" }), { text: "a referee whistle", model_id: SFX_MODEL });
  assert.deepEqual(soundBody({ text: "crowd", seconds: 8, influence: 0.6, loop: true, model: "eleven_text_to_sound_v2" }), {
    text: "crowd",
    model_id: "eleven_text_to_sound_v2",
    duration_seconds: 8,
    prompt_influence: 0.6,
    loop: true,
  });
});

test("a job list is checked: .wav output, a real prompt, length within 0.5-30 s", () => {
  assert.equal(SoundJobs.safeParse([{ out: "audio/sfx/hit.wav", text: "a hard kick", seconds: 1 }]).success, true);
  assert.equal(SoundJobs.safeParse([{ out: "audio/sfx/hit.mp3", text: "a hard kick" }]).success, false);
  assert.equal(SoundJobs.safeParse([{ out: "a.wav", text: "a hard kick", seconds: 45 }]).success, false);
  assert.equal(SoundJobs.safeParse([{ out: "a.wav", text: "a hard kick", volume: 1 }]).success, false);
  assert.equal(SoundJobs.safeParse([]).success, false);
});

test("soundEffect posts to the sound-generation endpoint with the key in the header, and returns the bytes", async () => {
  const seen: { url: string; init: RequestInit }[] = [];
  const fake: FetchFn = async (url, init) => {
    seen.push({ url, init });
    return new Response(new Uint8Array(400).fill(7), { status: 200 });
  };
  const bytes = await soundEffect({ text: "a hard kick", seconds: 1 }, "secret", fake);
  assert.equal(bytes.length, 400);
  assert.equal(seen[0].url, `${ELEVENLABS_API}/sound-generation?output_format=mp3_44100_128`);
  assert.equal((seen[0].init.headers as Record<string, string>)["xi-api-key"], "secret");
  assert.deepEqual(JSON.parse(seen[0].init.body as string), { text: "a hard kick", model_id: SFX_MODEL, duration_seconds: 1 });
});

test("soundEffect explains a missing key and a refused request without leaking the key", async () => {
  await assert.rejects(soundEffect({ text: "a hard kick" }, undefined, async () => new Response("")), (e: Error) => e instanceof ReelError && /ELEVENLABS_API_KEY is not set/.test(e.message));
  const refused: FetchFn = async () => new Response(JSON.stringify({ detail: { status: "invalid_api_key", message: "Invalid API key" } }), { status: 401 });
  await assert.rejects(soundEffect({ text: "a hard kick" }, "secret", refused), (e: Error) => e instanceof ApiError && /401 \(the key was refused\): Invalid API key/.test(e.message) && !e.message.includes("secret"));
  const invalid: FetchFn = async () => new Response(JSON.stringify({ detail: [{ loc: ["body", "duration_seconds"], msg: "too long", type: "value_error" }] }), { status: 422 });
  await assert.rejects(soundEffect({ text: "a hard kick" }, "secret", invalid), /422: too long/);
});

test("reel sfx --text writes a 48 kHz WAV, skips it when it exists, and rejects bad options", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "reel-sfx-"));
  try {
    const mp3 = join(tmp, "src.mp3");
    await ffmpeg(["-f", "lavfi", "-i", "sine=frequency=440:duration=0.6", "-c:a", "libmp3lame", mp3]);
    let calls = 0;
    const fake: FetchFn = async () => {
      calls++;
      return new Response(new Uint8Array(readFileSync(mp3)), { status: 200 });
    };
    const out = join(tmp, "hit.wav");
    assert.equal(await run(["--text", "a hard kick", "-o", out, "--seconds", "0.6"], fake, "k"), 0);
    assert.ok(existsSync(out));
    assert.ok(Math.abs((await duration(out)) - 0.6) < 0.15);
    assert.equal(await run(["--text", "a hard kick", "-o", out], fake, "k"), 0);
    assert.equal(calls, 1, "an existing file is not generated again without --force");
    assert.equal(await run(["--text", "a hard kick", "-o", out, "--force"], fake, "k"), 0);
    assert.equal(calls, 2);
    await assert.rejects(run(["--text", "a hard kick", "-o", join(tmp, "x.mp3")], fake, "k"), UsageError);
    await assert.rejects(run(["--text", "a hard kick"], fake, "k"), UsageError);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test("reel sfx <slug>: without a key it makes nothing and succeeds; with one it writes the generated set beside the current sounds", async () => {
  const before = reelsDir();
  const reels = mkdtempSync(join(tmpdir(), "reel-sfx-reels-"));
  setReelsDir(reels);
  const saved = process.env.ELEVENLABS_API_KEY;
  delete process.env.ELEVENLABS_API_KEY;
  try {
    const dir = join(reels, "demo");
    mkdirSync(join(dir, "audio", "sfx"), { recursive: true });
    writeFileSync(join(dir, "audio", "sfx", "jobs.json"), JSON.stringify([{ out: "audio/sfx/hit.wav", text: "a hard kick", seconds: 0.6 }]));
    writeFileSync(join(dir, "audio", "sfx", "hit.wav"), "the current sound");
    const mp3 = join(reels, "src.mp3");
    await ffmpeg(["-f", "lavfi", "-i", "sine=frequency=440:duration=0.6", "-c:a", "libmp3lame", mp3]);
    let calls = 0;
    const fake: FetchFn = async () => {
      calls++;
      return new Response(new Uint8Array(readFileSync(mp3)), { status: 200 });
    };

    assert.equal(await run(["demo"], fake), 0);
    assert.equal(calls, 0, "no key: nothing is generated");
    assert.equal(existsSync(join(dir, "audio", "sfx", "eleven")), false);

    assert.equal(await run(["demo"], fake, "k"), 0);
    assert.equal(calls, 1);
    assert.ok(existsSync(join(dir, "audio", "sfx", "eleven", "hit.wav")));
    assert.equal(readFileSync(join(dir, "audio", "sfx", "hit.wav"), "utf-8"), "the current sound", "the current sound is left alone");
    assert.match(readFileSync(join(dir, "assets.md"), "utf-8"), /audio\/sfx\/eleven\/hit\.wav \| ElevenLabs sound effects/);
  } finally {
    setReelsDir(before);
    if (saved !== undefined) process.env.ELEVENLABS_API_KEY = saved;
    rmSync(reels, { recursive: true, force: true });
  }
});
