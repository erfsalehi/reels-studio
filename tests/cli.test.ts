import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, test } from "node:test";
import { stringify } from "yaml";
import { Captions, ReelSpec, Timing } from "../src/schema";
import { main } from "../src/cli/reel";
import { createReel } from "../src/cli/commands/new";
import { run as runFrames, pool } from "../src/cli/commands/frames";
import { run as runVo } from "../src/cli/commands/vo";
import { run as runTiming } from "../src/cli/commands/timing";
import { TimingError, UsageError } from "../src/lib/errors";
import { loadReelData, runGates } from "../src/lib/gates";
import { OpenRouter, type FetchLike } from "../src/lib/openrouter";
import { ROOT, setReelsDir, setStylesDir } from "../src/lib/paths";
import { parseReelSpec } from "../src/lib/spec";
import { tempDir, wordsFor } from "./helpers";

const reels = tempDir("reel-cli-");
const styles = tempDir("reel-styles-");
before(() => {
  setReelsDir(reels);
  setStylesDir(styles);
  mkdirSync(join(styles, "cartoon"));
  writeFileSync(join(styles, "cartoon", "style.yaml"), "name: cartoon\nprompts:\n  style: Flat cartoon.\n  suffix: No text.\n");
});

/** Silence a command's console output while it runs. */
async function quiet<T>(fn: () => Promise<T>): Promise<T> {
  const { log, error } = console;
  console.log = () => {};
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.log = log;
    console.error = error;
  }
}

function fakeClient(handler: (url: string, body: Record<string, unknown>) => Response): OpenRouter {
  const fetch: FetchLike = async (url, init) => handler(url, init?.body ? JSON.parse(String(init.body)) : {});
  return new OpenRouter({ apiKey: "sk-test", fetch, sleep: async () => {}, costLog: null });
}

describe("reel new", () => {
  test("templates/reel.yaml itself is a valid version-2 spec with one example beat", () => {
    const spec = parseReelSpec(readFileSync(join(ROOT, "templates", "reel.yaml"), "utf-8"));
    assert.equal(spec.version, 2);
    assert.equal(spec.beats.length, 1);
  });

  test("creates the folders, a valid reel.yaml and assets.md", () => {
    const dir = createReel("my-first", 'A "quoted" title: yes', "cartoon");
    for (const d of ["frames", "assets", "blender", "renders", "audio", "out"]) assert.ok(existsSync(join(dir, d)), d);
    const spec = parseReelSpec(readFileSync(join(dir, "reel.yaml"), "utf-8"));
    assert.equal(spec.slug, "my-first");
    assert.equal(spec.title, 'A "quoted" title: yes');
    assert.equal(spec.style, "cartoon");
    assert.equal(readFileSync(join(dir, "assets.md"), "utf-8"), "| Asset | Source | Licence | Notes |\n|---|---|---|---|\n");
    // A fresh reel fails the brief gates (empty hook/payoff) but loads.
    const results = runGates(loadReelData(dir), ["brief"]);
    assert.equal(results.find((r) => r.id === "brief.hook")?.status, "fail");
    assert.equal(results.find((r) => r.id === "brief.style")?.status, "pass");
  });

  test("--template starts from a channel template: the referee channel's Gemini voice cast", async () => {
    const { voiceRuns } = await import("../src/cli/commands/vo");
    const dir = createReel("davar-toei-99", "قسمت ۹۹", undefined, join(ROOT, "channels", "davar-toei", "reel.yaml"));
    const spec = parseReelSpec(readFileSync(join(dir, "reel.yaml"), "utf-8"));
    assert.equal(spec.slug, "davar-toei-99");
    assert.equal(spec.title, "قسمت ۹۹");
    assert.equal(spec.voice.model, "google/gemini-3.8-flash-tts");
    assert.deepEqual(
      voiceRuns(spec, spec.voice.voice ?? "", spec.voice.instructions).map((r) => r.voice),
      ["Fenrir", "Charon", "Orus", "Algenib", "Schedar", "Charon"],
    );
    assert.throws(() => createReel("no-template", "", undefined, "channels/nope/reel.yaml"), UsageError);
  });

  test("refuses an existing folder or a bad slug", () => {
    createReel("exists-already");
    assert.throws(() => createReel("exists-already"), UsageError);
    assert.throws(() => createReel("Bad_Slug"), UsageError);
  });
});

describe("exit codes", () => {
  test("help 0, unknown command 2, usage error 2, gate failure 1", async () => {
    assert.equal(await quiet(() => main([])), 0);
    assert.equal(await quiet(() => main(["nope"])), 2);
    assert.equal(await quiet(() => main(["check"])), 2);
    assert.equal(await quiet(() => main(["check", "no-such-reel"])), 2);
    assert.equal(await quiet(() => main(["check", "my-first", "--stage", "bogus"])), 2);
    assert.equal(await quiet(() => main(["check", "my-first", "--stage", "brief"])), 1);
  });
});

describe("reel vo / reel timing", () => {
  const spec = {
    version: 2,
    slug: "voiced",
    hook: "h",
    payoff: "p",
    style: "cartoon",
    length: { target_s: 4, min_s: 1, max_s: 45 },
    voice: { source: "tts", voice: "rachel", instructions: "calm" },
    beats: [
      { id: "intro", vo: "", hold_s: 0.5 },
      { id: "b1", vo: "Hello there," },
      { id: "b2", vo: "general Kenobi." },
    ],
  };
  const raw = wordsFor("Hello there, general Kenobi.");

  test("--dry-run writes vo.txt and calls nothing", async () => {
    const dir = createReel("voiced");
    writeFileSync(join(dir, "reel.yaml"), stringify(spec));
    const client = fakeClient(() => {
      throw new Error("must not be called");
    });
    assert.equal(await quiet(() => runVo(["voiced", "--dry-run"], client)), 0);
    assert.equal(readFileSync(join(dir, "vo.txt"), "utf-8"), "Hello there, general Kenobi.\n");
  });

  test("synthesises, writes wav, raw words, global captions, timing and an assets row", async () => {
    const dir = join(reels, "voiced");
    const wav = join(tempDir(), "tone.wav");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=440:duration=1.5", "-ar", "24000", wav]);
    let body: Record<string, unknown> = {};
    const client = fakeClient((url, b) => {
      body = b;
      assert.match(url, /\/audio\/speech$/);
      return new Response(JSON.stringify({ audio: readFileSync(wav).toString("base64"), media_type: "audio/wav", words: raw }), {
        headers: { "content-type": "application/json" },
      });
    });
    assert.equal(await quiet(() => runVo(["voiced", "--model", "elevenlabs/eleven-v4"], client)), 0);
    assert.equal(body.voice, "rachel");
    assert.equal(body.instructions, "calm");
    assert.deepEqual(body.timestamp_granularities, ["word"]);

    const probe = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=sample_rate", "-of", "csv=p=0", join(dir, "audio", "vo.wav")], { encoding: "utf-8" });
    assert.equal(probe.trim(), "48000");
    assert.deepEqual(Captions.parse(JSON.parse(readFileSync(join(dir, "audio", "vo_words.json"), "utf-8"))), raw);
    const captions = Captions.parse(JSON.parse(readFileSync(join(dir, "audio", "captions.json"), "utf-8")));
    assert.equal(captions[0].start, raw[0].start + 0.5);
    const timing = Timing.parse(JSON.parse(readFileSync(join(dir, "timing.json"), "utf-8")));
    assert.equal(timing.vo_start_frame, 15);
    assert.deepEqual(timing.beats.map((b) => b.id), ["intro", "b1", "b2"]);
    assert.match(readFileSync(join(dir, "assets.md"), "utf-8"), /\| audio\/vo\.wav \| OpenRouter TTS elevenlabs\/eleven-v4, voice "rachel" \| generated \|/);
    const vo = runGates(loadReelData(dir), ["vo"]);
    assert.ok(vo.every((r) => r.status === "pass"), JSON.stringify(vo));
  });

  // --provider openrouter: this is the OpenRouter route, whatever keys the machine's own .env holds
  test("a model without timings (Gemini) is synthesised as plain speech, then timed by a transcription aligned to the text sent", async () => {
    const dir = createReel("gemini-voiced");
    writeFileSync(join(dir, "reel.yaml"), stringify({ ...spec, slug: "gemini-voiced", voice: { source: "tts", voice: "Kore", instructions: "calm" } }));
    const pcm = Buffer.alloc(24000 * 2 * 2); // 2 s of 24 kHz mono silence, headerless like Gemini's
    const bodies: Record<string, Record<string, unknown>> = {};
    const client = fakeClient((url, b) => {
      if (url.endsWith("/audio/speech")) {
        bodies.speech = b;
        return new Response(pcm, { headers: { "content-type": "audio/pcm" } });
      }
      assert.match(url, /\/audio\/transcriptions$/);
      bodies.stt = b;
      // the transcriber spells one word its own way and splits another
      const heard = [
        { word: "Hello", start: 0.1, end: 0.4 },
        { word: "their,", start: 0.45, end: 0.8 },
        { word: "gen", start: 0.9, end: 1.1 },
        { word: "eral", start: 1.1, end: 1.3 },
        { word: "Kenobi.", start: 1.35, end: 1.9 },
      ];
      return new Response(JSON.stringify({ text: "x", words: heard, usage: { cost: 0.001 } }), { headers: { "content-type": "application/json" } });
    });
    assert.equal(await quiet(() => runVo(["gemini-voiced", "--model", "google/gemini-3.8-flash-tts", "--provider", "openrouter"], client)), 0);
    assert.equal(bodies.speech.voice, "Kore");
    assert.equal(bodies.speech.timestamp_granularities, undefined);
    assert.equal(bodies.speech.response_format, "pcm");
    assert.equal(bodies.stt.model, "elevenlabs/scribe-v2");
    assert.equal(bodies.stt.response_format, "verbose_json");
    assert.deepEqual(bodies.stt.timestamp_granularities, ["word"]);
    assert.equal((bodies.stt.input_audio as { format: string }).format, "wav");
    const words = Captions.parse(JSON.parse(readFileSync(join(dir, "audio", "vo_words.json"), "utf-8")));
    assert.deepEqual(words.map((w) => w.text), ["Hello", "there,", "general", "Kenobi."]);
    assert.deepEqual([words[2].start, words[2].end], [0.9, 1.3]);
    assert.match(readFileSync(join(dir, "assets.md"), "utf-8"), /google\/gemini-3\.8-flash-tts, voice "Kore", timed by elevenlabs\/scribe-v2/);
  });

  test("timing recomputes after reel.yaml changes, and the vo gate notices staleness first", async () => {
    const dir = join(reels, "voiced");
    const edited = { ...spec, beats: [...spec.beats.slice(0, 2), { ...spec.beats[2], hold_s: 2 }] };
    writeFileSync(join(dir, "reel.yaml"), stringify(edited));
    assert.equal(runGates(loadReelData(dir), ["vo"]).find((r) => r.id === "vo.timing")?.status, "fail");
    assert.equal(await quiet(() => runTiming(["voiced"])), 0);
    assert.equal(runGates(loadReelData(dir), ["vo"]).find((r) => r.id === "vo.timing")?.status, "pass");
  });

  test("a voice-over that does not match the script throws but keeps the paid-for audio", async () => {
    const dir = createReel("mismatch");
    writeFileSync(join(dir, "reel.yaml"), stringify({ ...spec, slug: "mismatch" }));
    const wav = join(tempDir(), "tone.wav");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=duration=1", wav]);
    const client = fakeClient(
      () =>
        new Response(JSON.stringify({ audio: readFileSync(wav).toString("base64"), media_type: "audio/wav", words: wordsFor("Hello where, general Kenobi.") }), {
          headers: { "content-type": "application/json" },
        }),
    );
    await assert.rejects(
      quiet(() => runVo(["mismatch", "--model", "elevenlabs/eleven-v4"], client)),
      (e: Error) => e instanceof TimingError && /\[there,\]/.test(e.message) && /\[where,\]/.test(e.message),
    );
    assert.ok(existsSync(join(dir, "audio", "vo.wav")));
    assert.ok(existsSync(join(dir, "audio", "vo_words.json")));
    assert.ok(!existsSync(join(dir, "timing.json")));
  });
});

describe("reel frames", () => {
  test("pool keeps going after a failure and counts failures", async () => {
    const done: number[] = [];
    const failed = await pool([1, 2, 3, 4, 5], 2, async (n) => {
      if (n === 2) throw new Error("boom");
      done.push(n);
    });
    assert.equal(failed, 1);
    assert.deepEqual(done.sort(), [1, 3, 4, 5]);
  });

  test("runs jobs with assembled prompts, skips existing outputs, logs assets, exit 1 on any failure", async () => {
    const dir = createReel("framed");
    const yaml = ReelSpec.parse({
      version: 2,
      slug: "framed",
      cast: [
        { id: "maya", name: "Maya", description: "yellow raincoat" },
        { id: "bob", name: "Bob", description: "green suit" },
      ],
    });
    writeFileSync(join(dir, "reel.yaml"), stringify(yaml));
    writeFileSync(join(dir, "frames", "done.png"), "x");
    writeFileSync(
      join(dir, "frames", "jobs.json"),
      JSON.stringify([
        { out: "frames/a.png", scene: "Maya at the door.", cast: ["maya"] },
        { out: "frames/b.png", scene: "BREAK", cast: [] },
        { out: "reels/framed/frames/c.png", prompt: "verbatim legacy prompt" },
        { out: "frames/done.png", scene: "skip me" },
      ]),
    );
    const prompts: string[] = [];
    const client = fakeClient((_url, body) => {
      prompts.push(String(body.prompt));
      if (String(body.prompt).includes("BREAK")) return new Response("{}", { status: 400 });
      return new Response(JSON.stringify({ data: [{ b64_json: Buffer.from("img").toString("base64"), media_type: "image/png" }] }), {
        headers: { "content-type": "application/json" },
      });
    });
    assert.equal(await quiet(() => runFrames(["framed", "--workers", "2"], client)), 1);
    assert.equal(prompts.length, 3, JSON.stringify(prompts));
    const maya = prompts.find((p) => p.includes("Maya at the door."));
    assert.equal(maya, "Flat cartoon.\nMaya: yellow raincoat\nExactly 1 character in frame: Maya.\nMaya at the door.\nNo text.");
    assert.ok(prompts.includes("verbatim legacy prompt"));
    assert.ok(existsSync(join(dir, "frames", "a.png")));
    assert.ok(existsSync(join(dir, "frames", "c.png")));
    assert.ok(!existsSync(join(dir, "frames", "b.png")));
    const md = readFileSync(join(dir, "assets.md"), "utf-8");
    assert.match(md, /\| frames\/a\.png \| OpenRouter bytedance-seed\/seedream-5-5 \(generated\) \|/);
    assert.match(md, /\| frames\/c\.png \|/);
  });
});
