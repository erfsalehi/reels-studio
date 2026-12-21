import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { ReelSpec, EditFile, Timing } from "../src/schema";
import { stageCast, type Track } from "../src/three/chetoori/blocking";
import { lens, shotTime, type Board } from "../src/three/chetoori/clock";

test("word-locked acting hands off a single character without a duplicate at the cut", () => {
  const tracks: Track = [
    { kind: "sami", x: -50, y: 0, move: "walk", to: [10, 0], untilWord: 1 },
    { kind: "sami", x: 10, y: 0, move: "swing", fromWord: 1 },
    { kind: "noghl", x: 60, y: 0, move: "sleep" },
  ];
  assert.equal(stageCast(tracks, 19, [0, 20], 30)[0].x, 10);
  assert.deepEqual(
    stageCast(tracks, 20, [0, 20], 30).map((a) => a.move),
    ["swing", "sleep"],
  );
  assert.throws(() => stageCast([tracks[0], tracks[0]], 2, [0, 20], 30), /Overlapping/);
  assert.throws(() => stageCast(tracks, 2, [0], 30), /word range/);
});
test("camera push-in has equal magnification ratios and no overshoot", () => {
  const k = [
    [0, 0, 50, 100],
    [1, 30, -20, 400],
  ];
  assert.ok(Math.abs(lens(k, 0.5).w - 200) < 1e-8);
  assert.equal(lens(k, -1).x, 0);
  assert.equal(lens(k, 1.3).x, 30);
});
test("courtyard starter includes the reusable cast, scene and a valid first camera", () => {
  const script = parse(readFileSync("channels/chetoori/reel.yaml", "utf8"));
  assert.deepEqual(
    ReelSpec.parse(script).cast.map((c) => c.id),
    ["sami", "noghl"],
  );
  assert.equal(script.scene, "workshop");
  const b = script.beats[0];
  assert.equal(stageCast(b.blocking, 30, [0, 10, 20, 30, 40], 60).length, 2);
});
for (const n of ["01", "02", "03"]) {
  test("chetoori " + n + " has frame-accurate blocking, camera, cutaway and sound cues", () => {
    const read = (name: string) => readFileSync("reels/chetoori-" + n + "/" + name, "utf8");
    const spec = parse(read("reel.yaml"));
    const plan: Board = JSON.parse(read("plan.json"));
    const timing = Timing.parse(JSON.parse(read("timing.json")));
    const edit = EditFile.parse(JSON.parse(read("edit.json")));
    const words = JSON.parse(read("audio/captions.json"));
    assert.equal(plan.scene, spec.scene);
    assert.deepEqual(
      edit.shots.map((s) => s.beat),
      timing.beats.map((b) => b.id),
    );
    const cues: number[] = [];
    for (const [i, b] of timing.beats.entries()) {
      const s = spec.beats[i];
      assert.deepEqual(plan.beats[i].view, s.view);
      for (const [k] of s.cues) cues.push(Math.round(words[b.words![0] + k].start * 30));
      const first = shotTime(timing, plan, b.start_frame);
      assert.equal(first.phase(b.id), 0);
      assert.equal(shotTime(timing, plan, b.start_frame + b.frames - 1).phase(b.id), 1);
    }
    assert.deepEqual(
      edit.sfx?.map((e) => e.at),
      cues,
    );
    for (let i = 0; i < timing.total_frames; i++) {
      const { cam } = shotTime(timing, plan, i);
      assert.ok(cam.w > 0 && [cam.x, cam.y, cam.w].every(Number.isFinite));
      assert.deepEqual(shotTime(timing, plan, i).cam, cam);
    }
  });
}
