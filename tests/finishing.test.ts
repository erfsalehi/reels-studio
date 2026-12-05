import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { REENCODE } from "../src/cli/commands/render";
import { contactSheetArgs, parseReviewLine } from "../src/cli/commands/review";
import { deliveryReady } from "../src/lib/qa";
import { loudnessChain, measureLufs, probe } from "../src/lib/ffmpeg";
import { tempDir } from "./helpers";

const dir = tempDir("reel-finish-");
const ffmpeg = (...args: string[]) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args]);

test("REVIEW_JSON line parsing", () => {
  assert.deepEqual(parseReviewLine('REVIEW_JSON {"files":["renders/s/review/r1_0001.png"]}'), ["renders/s/review/r1_0001.png"]);
  assert.equal(parseReviewLine("Fra:1 Mem:12M rendering"), undefined);
  assert.throws(() => parseReviewLine('REVIEW_JSON {"files":[1]}'));
});

test("contact sheet: frames side by side at one height with the safe zone drawn", async () => {
  const files = [1, 2, 3].map((i) => join(dir, `r1_000${i}.png`));
  for (const f of files) ffmpeg("-f", "lavfi", "-i", "color=c=blue:size=540x960", "-frames:v", "1", f);
  const sheet = join(dir, "r1_sheet.png");
  ffmpeg(...contactSheetArgs(files, sheet));
  const v = (await probe(sheet)).streams[0];
  assert.equal(v.width, 540 * 3);
  assert.equal(v.height, 960);
  // A pixel on the safe-zone outline (x0 = 90/1080 of the width) is red, the centre stays blue.
  const px = (x: number, y: number) =>
    execFileSync("ffmpeg", ["-v", "error", "-i", sheet, "-vf", `crop=1:1:${x}:${y}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
  assert.ok(px(46, 400)[0] > 150, "outline should be red");
  assert.ok(px(270, 480)[2] > 150, "centre should be blue");

  const single = join(dir, "single.png");
  ffmpeg(...contactSheetArgs(files.slice(0, 1), single));
  assert.equal((await probe(single)).streams[0].width, 540);
});

test("render copies a delivery-ready stream and re-encodes anything else", () => {
  const ready = { codec_type: "video", codec_name: "h264", pix_fmt: "yuv420p", color_range: "tv", color_space: "bt709", color_primaries: "bt709", color_transfer: "bt709" };
  assert.equal(deliveryReady(ready), true);
  assert.equal(deliveryReady({ ...ready, pix_fmt: "yuvj420p" }), false);
  assert.equal(deliveryReady({ ...ready, color_range: "pc" }), false);
  assert.equal(deliveryReady({ ...ready, color_transfer: undefined }), false);
  assert.equal(deliveryReady(undefined), false);
});

test("the render re-encode turns full-range, untagged video into delivery-ready BT.709", async () => {
  const src = join(dir, "fullrange.mp4");
  ffmpeg("-f", "lavfi", "-i", "testsrc2=size=320x568:rate=30:duration=0.2", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuvj420p", src);
  const out = join(dir, "delivery.mp4");
  ffmpeg("-i", src, ...REENCODE.map((a) => (a === "slow" ? "ultrafast" : a)), out);
  const v = (await probe(out)).streams.find((s) => s.codec_type === "video");
  assert.equal(deliveryReady(v), true, JSON.stringify(v));
});

test("loudness loop lands within 0.3 LU of -14 LUFS", async () => {
  const quiet = join(dir, "quiet.wav");
  ffmpeg("-f", "lavfi", "-i", "sine=frequency=440:duration=4:sample_rate=48000", "-af", "volume=-20dB", quiet);
  const chain = await loudnessChain(quiet);
  assert.match(chain, /^volume=-?[\d.]+dB,aresample=192000,alimiter/);
  assert.ok(Math.abs((await measureLufs(quiet, chain)) + 14) <= 0.3);
});
