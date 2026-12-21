import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { halachiScore } from "../channels/chetoori/score";
import { run } from "../src/cli/commands/music";
import { duration, ffmpeg, probe } from "../src/lib/ffmpeg";
import { fitMusicBed, lyriaBody, lyriaMusic, masterPath, saveMaster } from "../src/lib/lyria";
import { OpenRouter } from "../src/lib/openrouter";
import { reelsDir, setReelsDir } from "../src/lib/paths";
import { loadEditFile, loadTiming } from "../src/lib/spec";

const body = lyriaBody("Plucked strings.", 22, 96);
const audio = (data: Buffer) => ({ type: "audio", mime_type: "audio/wav", data: data.toString("base64") });
const response = (bytes: Buffer) =>
  Response.json({
    status: "completed",
    steps: [
      { type: "model_output", content: [{ type: "text", text: "song plan" }] },
      { type: "model_output", content: [audio(bytes)] },
      { type: "user_input", content: [audio(Buffer.from("never select this"))] },
    ],
  });

test("Lyria uses Gemini Interactions WAV, with instrumental direction and no script", async () => {
  assert.match(body.input, /45-second.*96 BPM/);
  assert.match(body.input, /Instrumental only/);
  assert.throws(() => lyriaBody("score", 301), /300/);
  const bytes = Buffer.from("RIFF____WAVE");
  const actual = await lyriaMusic(body, "test-key", async (url, init, timeout, _label, service) => {
    assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/interactions");
    assert.equal(service, "Gemini");
    assert.equal(init.method, "POST");
    assert.ok(timeout >= 300000);
    assert.deepEqual(init.headers, { "x-goog-api-key": "test-key", "Api-Revision": "2026-05-20", "Content-Type": "application/json" });
    assert.deepEqual(JSON.parse(String(init.body)), {
      model: "lyria-4",
      input: body.input,
      response_format: { type: "audio", mime_type: "audio/wav" },
    });
    return response(bytes);
  });
  assert.deepEqual(actual, bytes);
});

test("unfinished interactions, input-only audio and non-WAV audio cannot become a bed", async () => {
  const request = (r: Response) => lyriaMusic(body, "key", async () => r);
  await assert.rejects(request(Response.json({ status: "failed" })), /failed/);
  await assert.rejects(request(Response.json({ steps: [{ type: "user_input", content: [audio(Buffer.alloc(10))] }] })), /no audio/);
  await assert.rejects(request(response(Buffer.from("ID3"))), /WAV/);
});

function sandbox(t: import("node:test").TestContext) {
  const root = mkdtempSync(join(tmpdir(), "lyria-test-"));
  const old = reelsDir();
  const key = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  setReelsDir(root);
  t.after(() => {
    setReelsDir(old);
    if (key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = key;
    rmSync(root, { recursive: true, force: true });
  });
  return root;
}

test("standalone dry run is offline, rejects a seed and never falls back to OpenRouter", async (t) => {
  const out = join(sandbox(t), "song.wav");
  const args = ["--model", "google/lyria-4", "--prompt", "A light groove", "-o", out];
  const api = new OpenRouter({ fetch: async () => assert.fail("unexpected request"), costLog: null, attempts: 1 });
  assert.equal(await run([...args, "--dry-run"], api), 0);
  assert.equal(existsSync(out), false);
  await assert.rejects(run(args, api), /GEMINI_API_KEY/);
  await assert.rejects(run([...args, "--seed", "7"], api), /seed/);
  await assert.rejects(run([...args, "--seconds", "30"], api), /45/);
});

test("a silent response or cache cannot overwrite a good take", async (t) => {
  const root = sandbox(t);
  const source = join(root, "silent.wav");
  const out = join(root, "existing.wav");
  writeFileSync(out, "previous take");
  await ffmpeg(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo:d=3", source]);
  await assert.rejects(saveMaster(out, readFileSync(source)), /silent/);
  await assert.rejects(fitMusicBed(source, out, 2), /silent/);
  assert.equal(readFileSync(out, "utf8"), "previous take");
});

test("YAML selects Lyria, reuses the master and retains the previous mix when generation fails", async (t) => {
  const root = sandbox(t);
  const dir = join(root, "demo");
  mkdirSync(dir);
  const spec = (bpm: number) =>
    writeFileSync(
      join(dir, "reel.yaml"),
      `version: 2\nslug: demo\nlength: {target_s: 2.5}\nmusic: {mode: generated, model: lyria-4, bpm: ${bpm}, prompt: "Muted tar."}\n`,
    );
  spec(104);
  const source = join(root, "fixture.wav");
  await ffmpeg(["-f", "lavfi", "-i", "sine=f=360:d=3", "-ac", "2", "-ar", "48000", source]);
  const wav = readFileSync(source);
  const log = join(root, "cost.csv");
  let calls = 0;
  const api = new OpenRouter({
    costLog: log,
    attempts: 1,
    fetch: async (_url, init) => {
      calls++;
      assert.match(JSON.parse(String(init?.body)).input, /104 BPM/);
      return response(calls === 1 ? wav : Buffer.from("RIFF____WAVEnot-a-real-file"));
    },
  });
  process.env.GEMINI_API_KEY = "fixture";
  await assert.rejects(run(["demo", "--cached-only"], api), /No matching/);
  await run(["demo"], api);
  const master = masterPath(dir, lyriaBody("Muted tar.", 45, 104));
  const bed = join(dir, "audio/lyria-bed.wav");
  assert.deepEqual(readFileSync(master), wav);
  assert.equal(await duration(bed), 2.5);
  const stream = (await probe(bed)).streams[0];
  assert.equal(stream.sample_rate, "48000");
  assert.equal(stream.channels, 2);
  assert.equal(stream.codec_name, "pcm_s16le");
  const mix = readFileSync(bed);
  rmSync(bed);
  delete process.env.GEMINI_API_KEY;
  await run(["demo"], api);
  assert.deepEqual(readFileSync(bed), mix);
  assert.equal(calls, 1);
  assert.equal(readFileSync(log, "utf8").trim().split("\n").length, 2);
  assert.match(readFileSync(join(dir, "assets.md"), "utf8"), /lyria-4/);
  process.env.GEMINI_API_KEY = "fixture";
  await assert.rejects(run(["demo", "--force"], api), /ffprobe|empty WAV/);
  assert.deepEqual(readFileSync(master), wav);
  assert.deepEqual(readFileSync(bed), mix);
  spec(105);
  await assert.rejects(run(["demo", "--cached-only"], api), /No matching/);
  await assert.rejects(fitMusicBed(master, bed, 5), /too short/);
  assert.deepEqual(readFileSync(bed), mix);
});

test("Hala Chi --plan uses actual cue times and a cached track while preserving voice, Foley and the local score", async (t) => {
  const root = sandbox(t);
  const slug = "chetoori-34";
  const dir = join(root, slug);
  mkdirSync(join(dir, "audio/lyria"), { recursive: true });
  for (const name of ["reel.yaml", "timing.json", "audio/captions.json", "audio/vo_words.json"])
    copyFileSync(join("reels", slug, name), join(dir, name));
  const timing = loadTiming(dir);
  const seconds = timing.total_frames / timing.fps;
  const prompt = halachiScore("aftab", timing);
  assert.match(prompt, /santur/);
  assert.ok(prompt.includes(timing.beats[1].start_s.toFixed(1) + "s"));
  assert.doesNotMatch(prompt, /[\u0600-\u06FF]/);
  const master = masterPath(dir, lyriaBody(prompt, seconds + 3));
  await ffmpeg(["-f", "lavfi", "-i", "sine=f=240:d=56", "-ar", "48000", "-ac", "2", master]);
  writeFileSync(join(dir, "assets.md"), "");
  writeFileSync(join(dir, "audio/score.wav"), "keep this");
  writeFileSync(join(dir, "audio/vo.wav"), "narration");
  const result = execFileSync(process.execPath, ["channels/chetoori/build.mjs", "34", "--plan", "--lyria"], {
    env: { ...process.env, REEL_REELS_DIR: root, GEMINI_API_KEY: "fixture", OPENROUTER_API_KEY: "fixture" },
    encoding: "utf8",
  });
  assert.match(result, /cached/);
  const edit = loadEditFile(dir);
  assert.equal(edit.music, "audio/lyria-bed.wav");
  assert.ok(Math.abs((await duration(join(dir, edit.music))) - seconds) < 0.0001);
  assert.equal(edit.vo, "audio/vo.wav");
  assert.equal(edit.musicDuck, 0.53);
  assert.ok(existsSync(join(dir, "audio/ambient.wav")));
  assert.equal(readFileSync(join(dir, "audio/score.wav"), "utf8"), "keep this");
  assert.equal(readFileSync(join(dir, "audio/vo.wav"), "utf8"), "narration");
  execFileSync(process.execPath, ["channels/chetoori/edit.mjs", "34"], { env: { ...process.env, REEL_REELS_DIR: root } });
  assert.equal(loadEditFile(dir).music, "audio/score.wav");
});
