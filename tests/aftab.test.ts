import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { Timing, ReelSpec } from "../src/schema";
import { storyboard } from "../src/three/chetoori/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { portage } from "../src/three/chetoori/aftab";
import { brew, elbow, serving } from "../src/three/chetoori/aftab-tea";
import { rays, bench, bakery } from "../src/three/chetoori/sun-optics";

const read = (file: string) => readFileSync("reels/chetoori-34/" + file, "utf8");
const time = Timing.parse(JSON.parse(read("timing.json")));
const plan = storyboard.parse(JSON.parse(read("plan.json")));
const frames = (id: string) => {
  const b = time.beats.find((b) => b.id === id)!;
  return Array.from({ length: b.frames }, (_, j) => shotTime(time, plan, b.start_frame + j));
};

test("the shorter edit keeps Gemini narration and a single timed Persian script", () => {
  const spec = ReelSpec.parse(parse(read("reel.yaml")));
  assert.equal(spec.voice.local_timing, true);
  assert.match(spec.voice.model!, /^google\/gemini-.*-tts$/);
  assert.equal(JSON.parse(read("edit.json")).vo, "audio/vo.wav");
  assert.ok(time.total_s >= 50 && time.total_s <= 55);
  assert.equal(read("vo.txt").trim(), spec.beats.map((b) => b.vo).join(" "));
});

test("one carried mirror reaches the pivot before the light turns on", () => {
  const climb = frames("mirror").map((f) => ({ ...portage(f), strength: rays(f)[0].strength }));
  assert.equal(climb[0].set, 0);
  for (const [j, m] of climb.entries()) {
    if (m.strength > 0) {
      assert.equal(m.panX, 315);
      assert.equal(m.panY, 552);
      assert.equal(m.set, 1);
    }
    if (j) assert.ok(Math.hypot(m.panX - climb[j - 1].panX, m.panY - climb[j - 1].panY) < 16);
  }
  assert.equal(climb.at(-1)!.strength, 1);
});

test("the baker is lit twice, then the motor keeps the light fixed as the sun moves", () => {
  for (const id of ["escape", "chase"]) {
    assert.ok(rays(frames(id).at(-1)!)[0].end.distanceTo(bakery) < 1e-6);
  }
  assert.ok(frames("chase").some((f) => rays(f)[0].end.distanceTo(bench) < 1e-6));
  const track = frames("track").filter((f) => f.u > 0.33);
  assert.ok(rays(track[0])[0].sun.distanceTo(rays(track.at(-1)!)[0].sun) > 230);
  for (const f of track) assert.ok(rays(f)[0].end.distanceTo(bench) < 1e-6);
  assert.ok(rays(frames("square").at(-1)!).every((m) => m.strength === 1));
});

test("the kettle settles on the bench and stays there with the full glass", () => {
  const pour = frames("escape").map((f) => brew(f));
  assert.ok(pour[0].y >= 79);
  assert.ok(pour.slice(1).every((v, i) => v.y <= pour[i].y && v.fill >= pour[i].fill));
  for (const item of pour.slice(Math.ceil(pour.length * 0.3)))
    assert.deepEqual([item.y, item.a + 0, item.fill], [54, 0, 1]);
});

test("the chair, tray and price are held through the last shot and clear of captions", () => {
  const finish = frames("finish");
  for (const [i, f] of finish.entries()) {
    const s = serving(f);
    if (s.sy > 3.01) assert.deepEqual(s.touch, [s.seat - 26, s.sy + 97]);
    if (s.ty > 56.01) assert.deepEqual(s.support, [s.tray + 6, s.ty - 2]);
    assert.equal(s.ticket, 1);
    assert.ok(s.tilt >= 0.11);
    const elbowY = elbow(s.owner + 13, 99, s.touch, 1)[1];
    assert.ok(elbowY < 115, "elbow above chin at " + i);
    if (s.pull > 0 && s.pull < 1) {
      assert.ok(Math.hypot(s.x - s.touch[0], s.y - s.touch[1]) < 24);
    }
    if (f.u > 0.24) {
      assert.ok(f.cam.y - (s.y - 16) < f.cam.w * 0.274, "price hidden by captions at " + i);
      assert.ok(Math.abs(s.x - f.cam.x) + 28 < f.cam.w * 0.48, "price outside shot at " + i);
    }
  }
  const last = serving(finish.at(-1)!);
  assert.equal(last.x, last.tray);
  assert.equal(last.flip, 0);
});
