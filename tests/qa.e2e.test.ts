import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { main } from "../src/cli/reel";
import { checkFrames, checkVideo, type QaCheck } from "../src/lib/qa";
import { tempDir } from "./helpers";

const dir = tempDir("reel-qa-");
const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args]);
const result = (checks: QaCheck[], prefix: string) => checks.find((c) => c.name.startsWith(prefix))?.passed;

async function quietMain(argv: string[]): Promise<number> {
  const { log } = console;
  console.log = () => {};
  try {
    return await main(argv);
  } finally {
    console.log = log;
  }
}

describe("qa on real files", () => {
  test("a moving 1080x1920 H.264 + AAC clip passes the format, black and freeze checks", async () => {
    const file = join(dir, "good.mp4");
    ffmpeg(
      "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=15.5",
      "-f", "lavfi", "-i", "sine=frequency=330:duration=15.5:sample_rate=48000",
      "-c:v", "libx264", "-preset", "ultrafast",
      "-vf", "setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709,format=yuv420p",
      "-c:a", "aac", "-shortest", file,
    );
    const checks = await checkVideo(file);
    for (const name of ["resolution", "30 fps", "H.264", "BT.709", "length 15-45s", "audio AAC", "audio 48 kHz", "no black opening", "no frozen picture"]) {
      assert.equal(result(checks, name), true, `${name}: ${JSON.stringify(checks)}`);
    }
    // Loudness and true peak are measured (whether this test tone meets -14 LUFS doesn't matter).
    assert.ok(checks.some((c) => c.name.startsWith("loudness")));
    assert.ok(checks.some((c) => c.name.startsWith("true peak")));
    assert.equal(await quietMain(["qa", file, "--min-s", "20"]), 1); // too short for a 20 s minimum
  });

  test("untagged colour and 44.1 kHz audio fail the BT.709 and 48 kHz checks", async () => {
    const file = join(dir, "untagged.mp4");
    ffmpeg(
      "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30:duration=1",
      "-f", "lavfi", "-i", "sine=frequency=330:duration=1:sample_rate=44100",
      "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", file,
    );
    const checks = await checkVideo(file);
    assert.equal(result(checks, "BT.709"), false);
    assert.equal(result(checks, "audio 48 kHz"), false);
  });

  test("a frozen, silent, wrong-size clip fails freeze, size and length; --silent skips audio", async () => {
    const file = join(dir, "frozen.mp4");
    ffmpeg("-f", "lavfi", "-i", "color=c=red:size=320x568:rate=30:duration=3", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", file);
    const checks = await checkVideo(file, { silent: true });
    assert.equal(result(checks, "no frozen picture"), false);
    assert.equal(result(checks, "resolution"), false);
    assert.equal(result(checks, "length"), false);
    assert.equal(result(checks, "audio (silent preview)"), null);
    assert.equal(result(checks, "no black opening"), true);
  });

  test("frame sequences: count, naming from 0001, size, black frames", async () => {
    const frames = join(dir, "shot_01");
    mkdirSync(frames);
    ffmpeg("-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=30", "-frames:v", "3", join(frames, "%04d.png"));
    const checks = await checkFrames(frames, { expectSeconds: 0.1 });
    assert.deepEqual(
      checks.map((c) => [c.name, c.passed]),
      [
        ["frames present", true],
        ["frame count = 3", true],
        ["no black frames", true],
        ["frame size 1080x1920", true],
      ],
    );
    assert.equal(await quietMain(["qa", "--frames", frames, "--expect-seconds", "0.1"]), 0);

    renameSync(join(frames, "0001.png"), join(frames, "0000.png"));
    assert.equal(result(await checkFrames(frames), "frame naming"), false);
  });
});
