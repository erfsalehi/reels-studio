import assert from "node:assert/strict";
import { test } from "node:test";
import { duckEnvelope, musicVolumeAt, speakingIntervals, tailFade } from "../src/compositor/ducking";

const w = (start: number, end: number) => ({ text: "x", start, end });

test("speakingIntervals merges gaps shorter than 0.35 s", () => {
  const iv = speakingIntervals([w(2, 2.5), w(0, 0.4), w(0.6, 1), w(1.4, 1.6)]);
  assert.deepEqual(iv, [
    { start: 0, end: 1 },
    { start: 1.4, end: 1.6 },
    { start: 2, end: 2.5 },
  ]);
  assert.deepEqual(speakingIntervals([]), []);
});

test("duckEnvelope ramps down before speech and up over the release", () => {
  const d = duckEnvelope([{ start: 1, end: 2 }], { fps: 30, attackFrames: 4, releaseFrames: 10 });
  assert.equal(d(0), 0);
  assert.equal(d(26), 0); // 30 - 4
  assert.equal(d(28), 0.5);
  assert.equal(d(30), 1);
  assert.equal(d(45), 1);
  assert.equal(d(60), 1);
  assert.equal(d(65), 0.5);
  assert.equal(d(70), 0);
  assert.equal(d(500), 0);
  // monotone ramps: no single-frame jump bigger than 1/attack
  let prev = d(0);
  for (let f = 1; f < 90; f++) {
    const v = d(f);
    assert.ok(Math.abs(v - prev) <= 0.25 + 1e-9, `jump at ${f}`);
    prev = v;
  }
});

test("duckEnvelope takes the deeper duck where ramps overlap", () => {
  const d = duckEnvelope([{ start: 0, end: 1 }, { start: 1.4, end: 2 }], { fps: 30, attackFrames: 4, releaseFrames: 10 });
  // frame 39: release of the first (1 - 9/10 = 0.1) vs attack of the second (42 - 39 = 3 -> 0.25)
  assert.equal(d(39), 0.25);
  assert.ok(d(35) > 0);
});

test("duckEnvelope with no speech never ducks", () => {
  const d = duckEnvelope([], { fps: 30 });
  assert.equal(d(10), 0);
});

test("musicVolumeAt", () => {
  assert.equal(musicVolumeAt(0, 0.2, 0.45), 0.2);
  assert.ok(Math.abs(musicVolumeAt(1, 0.2, 0.45) - 0.09) < 1e-12);
});

test("tailFade is 1 before the tail and reaches 0 on the last frame", () => {
  assert.equal(tailFade(0, 100), 1);
  assert.equal(tailFade(70, 100), 1);
  assert.ok(tailFade(87, 100) > 0 && tailFade(87, 100) < 1);
  assert.equal(tailFade(99, 100), 0);
});
