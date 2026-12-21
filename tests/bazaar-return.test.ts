import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Timing } from "../src/schema";
import { storyboard } from "../src/three/chetoori/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { lift, hoist } from "../src/three/chetoori/lift-motion";
import { rindAt, server, slots } from "../src/three/chetoori/lift-rinds";
const read = (file: string) => JSON.parse(readFileSync("reels/chetoori-42/" + file + ".json", "utf8"));
const time = Timing.parse(read("timing")),
  plan = storyboard.parse(read("plan"));
const frames = Array.from({ length: time.total_frames }, (_, i) => shotTime(time, plan, i));
const garden = frames.filter((f) => f.id === "garden");

test("one rope carries both loads without jumps", () => {
  let prev = lift(frames[0]);
  for (const f of frames) {
    const rig = lift(f);
    assert.ok(rig.progress >= -1e-8 && rig.progress <= 1.00001);
    assert.ok(Math.abs(rig.left + rig.right - hoist.low - hoist.high) < 1e-7);
    assert.ok(Math.abs(rig.left - prev.left) < 17.5, f.id + " " + f.u);
    prev = rig;
  }
});
test("the tank is empty and every rind is in the basket before anything moves", () => {
  let moving = 0;
  for (const f of garden) {
    const rig = lift(f);
    if (rig.progress === 1) continue;
    moving++;
    assert.equal(rig.fill, 0);
    assert.equal(rig.drain, 0);
    for (let i = 0; i < slots.length; i++) assert.equal(rindAt(f, i).v, 1);
  }
  assert.ok(moving > 35);
  const end = lift(garden.at(-1)!);
  assert.equal(end.left, hoist.low);
  assert.equal(end.right, hoist.high);
});
test("the rinds leave the tray on the answer, and travel with the basket", () => {
  const answer = garden[0].starts[12];
  const first = garden.find((f) => rindAt(f, 0).v > 0)!;
  assert.ok(Math.abs(first.local - answer) <= 8);
  for (const f of garden)
    for (let i = 0; i < slots.length; i++) {
      const r = rindAt(f, i);
      if (r.v < 1) continue;
      assert.ok(Math.abs(r.x - hoist.left - slots[i].x) < 1e-6);
      assert.ok(Math.abs(r.y - lift(f).left - slots[i].y) < 1e-6);
    }
  // The tray only shows up while the camera is still down at the garden.
  const shown = garden.find((f) => server(f).on)!;
  assert.ok(shown.cam.y + (shown.cam.w * 960) / 1080 < hoist.high);
});
test("the narrator is silent while the tank rides up", () => {
  const { words } = read("timing").beats.find((b: { id: string }) => b.id === "garden");
  const spoken = JSON.parse(readFileSync("reels/chetoori-42/audio/vo_words.json", "utf8"))[words[1] - 1];
  const start = garden.find((f) => lift(f).progress < 1)!;
  assert.ok(start.t > spoken.end - 0.1);
});
test("prices and fine print stay clear of the Persian subtitles", () => {
  for (const f of frames) {
    const lower = f.cam.y - (f.cam.w * (1322 - 63 - 960)) / 1080;
    if (f.id === "hook" && f.u < 0.5) assert.ok(lower < 15 && Math.abs(f.cam.x + 216) + 80 < f.cam.w / 2);
    if (f.id === "finish" && f.u > 0.59 && f.u < 0.755) assert.ok(lower < -9 && Math.abs(f.cam.x + 216) + 78 < f.cam.w / 2);
  }
});
