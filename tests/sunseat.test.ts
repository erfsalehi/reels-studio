import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { shotTime } from "../src/three/chetoori/clock";
import { rays, bench, bakery } from "../src/three/chetoori/sun-optics";
import { storyboard } from "../src/three/chetoori/schema";
import { Timing, ReelSpec } from "../src/schema";

const read = (file: string) => readFileSync("reels/chetoori-28/" + file, "utf8");
const time = Timing.parse(JSON.parse(read("timing.json")));
const plan = storyboard.parse(JSON.parse(read("plan.json")));
const sample = (id: string, u: number) => {
  const b = time.beats.find((b) => b.id === id)!;
  return rays(shotTime(time, plan, b.start_frame + Math.round(u * (b.frames - 1))));
};

test("the Persian take stays on the direct Gemini path and drives the mix", () => {
  const spec = ReelSpec.parse(parse(read("reel.yaml")));
  assert.equal(spec.voice.local_timing, true);
  assert.match(spec.voice.model!, /^google\/gemini-.*-tts$/);
  assert.equal(JSON.parse(read("edit.json")).vo, "audio/vo.wav");
  const words = JSON.parse(read("audio/vo_words.json"));
  assert.equal(words.length, 177);
  assert.equal(words.map((w: { text: string }) => w.text).join(" "), read("vo.txt").trim().split(/\s+/).join(" "));
});

test("sunlight drifts from the bench to the baker twice before automatic tracking", () => {
  for (const [id, u, target] of [
    ["mirror", 1, bench],
    ["escape", 1, bakery],
    ["chase", 0.28, bench],
    ["chase", 0.54, bakery],
    ["chase", 1, bench],
  ] as const) {
    const [ray] = sample(id, u);
    assert.equal(ray.strength, 1);
    assert.ok(ray.end.distanceTo(target) < 1e-6);
  }
  assert.ok(sample("track", 0)[0].sun.distanceTo(sample("track", 1)[0].sun) > 240);
  for (let i = 0; i <= 100; i++) assert.ok(sample("track", i / 100)[0].end.distanceTo(bench) < 1e-6);
  const end = sample("square", 1);
  assert.deepEqual(
    end.map((r) => Math.round(r.end.x)),
    [36, -88, 160],
  );
  assert.ok(end.every((r) => r.strength === 1));
});

test("each animated ray has unit length and follows the reflected direction at every frame", () => {
  for (let i = 0; i < time.total_frames; i++) {
    for (const { normal, dir, end, mount, sun } of rays(shotTime(time, plan, i))) {
      assert.ok(Math.abs(normal.length() - 1) < 1e-8);
      assert.ok(Math.abs(dir.length() - 1) < 1e-8);
      const toSun = sun.clone().sub(mount).normalize();
      assert.ok(Math.abs(normal.dot(toSun) - normal.dot(dir)) < 1e-8);
      assert.ok(end.clone().sub(mount).normalize().distanceTo(dir) < 1e-8);
    }
  }
});
