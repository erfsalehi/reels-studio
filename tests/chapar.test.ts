import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Timing } from "../src/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { storyboard } from "../src/three/chetoori/schema";
import { foot, pace, stride, period } from "../src/three/chetoori/chapar-horse";
import { relay, stops } from "../src/three/chetoori/chapar-story";
import { exchange, launch } from "../src/three/chetoori/chapar";
import { scrollAnchor } from "../src/three/chetoori/chapar-rider";
import { routePosition, stagePositions } from "../src/three/chetoori/chapar-relay";
import { night } from "../src/three/chetoori/chapar-land";

const read = (name: string) => JSON.parse(readFileSync("reels/chetoori-33/" + name + ".json", "utf8"));
const time = Timing.parse(read("timing")),
  plan = storyboard.parse(read("plan"));

test("the second rider stops before the next handoff and only the letter covers all five legs", () => {
  let last = -Infinity;
  for (let frame = 0; frame <= 300; frame++) {
    const u = frame / 300;
    const { x, z, progress, departure, take, knot } = stagePositions(u);
    assert.ok(x < z);
    if (progress < 1) assert.equal(take, 0);
    if (departure > 0) assert.equal(take, 1);
    if (take === 1) assert.ok(Math.abs(knot - (z + 18)) < 1e-6);
    if (take === 0) assert.equal(knot, x + 18);
    const point = routePosition(u);
    assert.ok(point.x >= last);
    assert.ok(Math.abs(point.x) < 470 && point.y < 380 && point.y > -267);
    last = point.x;
  }
  assert.equal(routePosition(0).progress, 0);
  assert.equal(routePosition(1).progress, 5);
});

test("the revised question, night ride and answer match the recorded words", () => {
  const load = (name: string) => JSON.parse(readFileSync("reels/chetoori-37/" + name + ".json", "utf8"));
  const timing = Timing.parse(load("timing")),
    board = storyboard.parse(load("plan"));
  const caps = load("audio/captions") as { text: string; start: number; end: number }[];
  assert.ok(caps[5].text.endsWith("؟") && caps[5].end < 3);
  const midnight = caps.find((w) => w.text === "شب")!;
  const frame = shotTime(timing, board, Math.round(midnight.start * timing.fps));
  assert.equal(frame.id, "night");
  assert.ok(night(frame) > 0.9);
  assert.ok(frame.beatSecond("pass", 0.928) > caps.find((w) => w.text.startsWith("دستش"))!.start);
  const answer = caps.find((w) => w.text.startsWith("هیچ‌کدوم"))!;
  const answerFrame = shotTime(timing, board, Math.round(answer.start * timing.fps));
  assert.equal(answerFrame.id, "finish");
  assert.ok(routePosition(answerFrame.u).progress < 0.01);
  assert.ok(timing.total_s <= 55);
});

test("hooves don't slide during stance or go below the road", () => {
  assert.ok(Math.abs(stride - pace * period) < 1e-8);
  for (const fore of [true, false])
    for (const far of [true, false]) {
      let contacts = 0,
        raised = 0;
      for (let i = 0; i < 1000; i++) {
        const d = (stride * i) / 1000;
        const pos = foot(d, 1, fore, far);
        assert.ok(pos.y >= 8);
        if (pos.phase < 0.29) {
          contacts++;
          const next = foot(d + 0.1, 1, fore, far);
          assert.ok(Math.abs(next.x + 0.1 - pos.x) < 1e-7);
          assert.equal(pos.y, 8);
        } else if (pos.y > 23) raised++;
      }
      assert.ok(contacts > 280 && raised > 200);
    }
  assert.equal(launch(0.3, 0.4, 0.7), 0);
  assert.ok(Math.abs(launch(1, 0.4, 0.7) - 0.45) < 1e-8);
});
test("the red seal crosses the handoff within the caption-safe area, then stays on the new rider", () => {
  const b = time.beats.find((b) => b.id === "pass")!;
  let prev: number[] | undefined;
  for (let j = 0; j < b.frames; j++) {
    const f = shotTime(time, plan, b.start_frame + j);
    const { handoff, release, next } = exchange(f.u, f.t);
    if (f.u > 0.3 && f.u < 0.825) {
      assert.ok(Math.abs(handoff[0] - f.cam.x) < f.cam.w * 0.4);
      assert.ok(Math.abs(handoff[1] - f.cam.y) < f.cam.w * 0.24);
    }
    if (prev) assert.ok(Math.hypot(handoff[0] - prev[0], handoff[1] - prev[1]) < 10);
    if (release === 1) assert.deepEqual(handoff, scrollAnchor(next, f.t));
    prev = handoff;
  }
});
test("the map path reaches each successive station without skipping or reversing", () => {
  for (const [i, [x, y]] of stops.entries()) {
    const v = i / (stops.length - 1);
    const q = relay(v);
    assert.ok(Math.hypot(q.x - x, q.y - y) < 0.005);
  }
  for (let j = 0; j < 1000; j++) assert.ok(relay(j / 1000).x <= relay((j + 1) / 1000).x);
});
