import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Timing } from "../src/schema";
import { storyboard } from "../src/three/chetoori/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { lift, hoist, loading, recipient, nextOrder } from "../src/three/chetoori/lift-motion";
const read = (file: string) => JSON.parse(readFileSync("reels/chetoori-35/" + file + ".json", "utf8"));
const time = Timing.parse(read("timing")),
  plan = storyboard.parse(read("plan"));
const frames = Array.from({ length: time.total_frames }, (_, i) => shotTime(time, plan, i));

test("both pulley tangencies meet the cable and travel conserves its length", () => {
  let prev = lift(frames[0]);
  for (const f of frames) {
    const rig = lift(f);
    assert.ok(rig.progress >= -1e-8 && rig.progress <= 1.00001);
    assert.ok(Math.max(rig.left, rig.right) + hoist.knot < hoist.wheelY);
    assert.ok(Math.abs((rig.angle - prev.angle) * hoist.radius + rig.left - prev.left) < 1e-7);
    assert.ok(Math.abs(rig.left + rig.right - hoist.low - hoist.high) < 1e-7);
    assert.ok(Math.abs(rig.left - prev.left) < 17);
    prev = rig;
  }
});
test("water only flows at the corresponding landing with tank attached", () => {
  let taps = 0,
    drains = 0,
    prev = lift(frames[0]);
  for (const f of frames) {
    const rig = lift(f);
    if (rig.tap > 0) {
      assert.equal(rig.right, hoist.high);
      assert.equal(rig.installed, 1);
      taps++;
    }
    if (rig.drain > 0) {
      assert.equal(rig.right, hoist.low);
      assert.equal(rig.fill <= prev.fill, true);
      drains++;
    }
    if (f.id === "tank" && rig.progress > 0) assert.equal(rig.fill, 1);
    if (f.id === "garden" && rig.progress < 1) assert.equal(rig.fill, 0);
    prev = rig;
  }
  assert.ok(taps > 35 && drains > 45);
});
test("the melon stays with the vendor and then the sling until Sam picks it up", () => {
  for (const f of frames) {
    const load = loading(f),
      receiver = recipient(f),
      rig = lift(f);
    if (load.move > 0 && load.move < 1) {
      assert.ok(load.reach > 0.95);
      assert.ok(Math.hypot(load.hands[1][0] - load.x, load.hands[1][1] - load.y) < 22);
    }
    if (load.move === 1 && receiver.liftOut === 0) {
      assert.equal(load.x, hoist.left);
      assert.equal(receiver.fx, load.x);
      assert.ok(Math.abs(load.y - receiver.fy) < 1e-6);
    }
    if (receiver.liftOut > 0 && receiver.liftOut < 1) assert.equal(rig.left, hoist.high);
  }
  for (let i = 0; i < 3; i++) {
    const fruit = nextOrder(1, i);
    assert.equal(fruit.v, 1);
    assert.ok(Math.abs(fruit.x - hoist.left) < 25);
  }
});
test("the price and fine print stay clear of Persian subtitles", () => {
  for (const f of frames) {
    const lower = f.cam.y - (f.cam.w * (1322 - 63 - 960)) / 1080;
    if (f.id === "hook" && f.u < 0.58) {
      assert.ok(lower < 15);
      assert.ok(Math.abs(f.cam.x + 216) + 80 < f.cam.w / 2);
    }
    if (f.id === "finish" && f.u > 0.55 && f.u < 0.68) {
      assert.ok(lower < -9);
      assert.ok(Math.abs(f.cam.x + 216) + 78 < f.cam.w / 2);
    }
  }
});
