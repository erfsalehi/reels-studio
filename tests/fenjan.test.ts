import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { loadEditFile, loadReelSpec, loadTiming } from "../src/lib/spec";
import { shotTime } from "../src/three/chetoori/clock";
import { clockState, pebblePos } from "../src/three/chetoori/fenjan-clock";
import { waterSplit, isGarden } from "../src/three/chetoori/fenjan-world";
import { storyboard } from "../src/three/chetoori/schema";
import { dayCount, supply, timeOfDay } from "../src/three/chetoori/abgardesh";

test("the two-cup revision switches the stream after two sinks, then alternates noon, midnight and noon", () => {
  const dir = "reels/chetoori-41";
  const movie = loadTiming(dir);
  const shots = storyboard.parse(JSON.parse(readFileSync(dir + "/plan.json", "utf8")));
  const script = loadReelSpec(dir);
  const frame = (id: string, word: string) => {
    const b = movie.beats.find((row) => row.id === id)!;
    const index = script.beats
      .find((row) => row.id === id)!
      .vo.split(/\s+/)
      .indexOf(word);
    assert.ok(index >= 0);
    return shotTime(movie, shots, b.start_frame + shots.beats.find((row) => row.id === id)!.words[index]);
  };
  assert.equal(clockState(frame("count", "یه")).drop1, 1);
  const reset = movie.beats.find((b) => b.id === "second")!.start_frame;
  assert.equal(clockState(shotTime(movie, shots, reset)).amount, 0);
  assert.ok(clockState(frame("second", "بار")).amount > 0);
  assert.equal(clockState(frame("second", "حالا")).drop2, 1);
  for (let i = 0; i < movie.total_frames; i++) {
    const f = shotTime(movie, shots, i);
    if (supply(f).right > 0) assert.equal(clockState(f).drop2, 1);
  }
  const noon = frame("finish", "بازم");
  assert.equal(dayCount(noon), 7);
  assert.equal(timeOfDay(noon), 0);
  assert.equal(timeOfDay(frame("finish", "نصفه‌شب!")), 1);
  assert.ok(timeOfDay(frame("finish", "دوباره")) > 0);
  assert.equal(timeOfDay(frame("finish", "گرما")), 0);
  assert.deepEqual(
    loadEditFile(dir).sfx?.map((c) => c.src),
    ["audio/ambient.wav"],
  );
});

const root = "reels/chetoori-36";
const time = loadTiming(root);
const plan = storyboard.parse(JSON.parse(readFileSync(root + "/plan.json", "utf8")));
const at = (beat: string, u: number) => {
  const b = time.beats.find((b) => b.id === beat)!;
  return shotTime(time, plan, b.start_frame + Math.round((b.frames - 1) * u));
};
test("the bowl sinks twice, is emptied after one pebble and floats higher as the cat drinks", () => {
  const state = (beat: string, u: number) => clockState(at(beat, u));
  assert.ok(state("sink", 0.3).y > 60 && state("sink", 0.99).y < 39);
  assert.ok(pebblePos(at("count", 0.15))[0] < -70);
  assert.ok(pebblePos(at("count", 0.51))[0] > -55);
  assert.ok(state("count", 0.71).tilt < -1);
  assert.equal(state("count", 1).amount, 0);
  assert.ok(state("extra", 0.43).y > state("extra", 0).y + 2);
  assert.equal(state("thief", 0.94).tongue, 1);
  assert.equal(state("release", 0.2).tongue, 0);
  assert.ok(state("release", 0.5).y < 39);
});
test("the gate only turns after the second unit, and water reaches the other roots", () => {
  assert.deepEqual(waterSplit(at("extra", 0.97)), { gate: 0, left: 1, right: 0 });
  assert.equal(waterSplit(at("release", 0.49)).gate, 0);
  assert.equal(isGarden(at("release", 0.36)), false);
  assert.equal(isGarden(at("release", 0.75)), true);
  assert.deepEqual(waterSplit(at("release", 1)), { gate: 1, left: 0, right: 1 });
  for (let i = 0; i < time.total_frames; i++) {
    const f = shotTime(time, plan, i);
    const c = clockState(f);
    assert.ok(c.amount >= 0 && c.amount <= 1.00001);
    assert.ok([c.x, c.y, c.surface, ...c.grip].every(Number.isFinite));
    assert.ok(waterSplit(f).right === 0 || c.drop2 === 1);
  }
});
test("the studio edit mixes a separate Gemini narrator and Lyria track for the mystery", () => {
  const edit = loadEditFile(root);
  const spec = loadReelSpec(root);
  assert.equal(spec.voice.local_timing, true);
  assert.equal(spec.music.model, "lyria-4");
  assert.equal(edit.music, "audio/lyria-bed.wav");
  assert.equal(edit.vo, "audio/vo.wav");
  assert.ok(edit.musicVolume! > 0 && edit.musicDuck! < 1);
  const anchors = JSON.parse(readFileSync("channels/chetoori/episodes/36-fenjan/anchors.json", "utf8"));
  for (const b of time.beats) {
    const marks = anchors.phrases[b.id] as number[];
    assert.ok(marks[0] >= b.start_s && marks.at(-1)! <= b.end_s);
    assert.ok(marks.every((s, i) => i === 0 || s > marks[i - 1]));
  }
});
