import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";
import { EditFile, Timing, ReelSpec, SAFE } from "../src/schema";
import { alignScriptToWords, computeTiming } from "../src/lib/timing";
import { storyboard } from "../src/three/chetoori/schema";
import { shotTime } from "../src/three/chetoori/clock";
import { places } from "../src/three/chetoori/places";
import { drumParticles } from "../src/three/chetoori/rainwheel";
import { railPoint, run, rise, spacing, cars } from "../src/three/chetoori/rail";
import { makeSpec } from "./helpers";

test("a missing Persian conjunction can share the previous syllable without moving either external boundary", () => {
  const spec = makeSpec([{ id: "clock", vo: "پنج و پنجاه" }]);
  const words = [
    { text: "پنج", start: 0.52, end: 0.82 },
    { text: "و", start: 0.82, end: 0.82 },
    { text: "پنجاه", start: 0.82, end: 1.32 },
  ];
  const changed = alignScriptToWords(spec, words);
  assert.deepEqual(
    changed.words.map((w) => [w.start, w.end]),
    [
      [0.52, 0.76],
      [0.76, 0.82],
      [0.82, 1.32],
    ],
  );
  assert.equal(words[0].end, 0.82);
  const separate = alignScriptToWords(
    makeSpec([
      { id: "one", vo: "پنج" },
      { id: "two", vo: "و پنجاه" },
    ]),
    words,
  );
  assert.deepEqual(separate.words, words);
});
test("the train rises exactly one turn with no jump at the tunnel mouths", () => {
  assert.ok(spacing * cars > run);
  assert.ok(Math.abs(railPoint(run).y - railPoint(0).y - rise) < 1e-8);
  assert.ok(Math.abs(railPoint(run).x - railPoint(0).x) < 1e-8);
  for (let d = -60; d < run + 60; d += 2) {
    assert.ok(Math.abs(railPoint(d).distanceTo(railPoint(d + 1)) - 1) < 0.01);
  }
});
test("rain drum replays even if a worker seeks backwards", () => {
  for (const rate of [1.07, 2.48]) {
    const snapshot = structuredClone(drumParticles(1.03, rate));
    for (let i = 0; i < 12; i++) {
      const ps = drumParticles(i + 0.34, rate);
      assert.equal(ps.length, 42);
      assert(ps.every((q) => Math.hypot(q.x, q.y) < 87));
    }
    assert.deepEqual(drumParticles(1.03, rate), snapshot);
  }
});
describe("Persian cutaways", () => {
  const archive = "channels/chetoori/episodes/";
  for (const n of ["04", "05", "07", "15", "22", "24", "25", "26", "27", "28", "33", "34", "35", "36", "37", "38", "39", "41"]) {
    const load = (path: string) => readFileSync("reels/chetoori-" + n + "/" + path, "utf8");
    const read = (name: string) => JSON.parse(load(name + ".json"));
    test(n + " uses the selected script, camera keys, word cues and matching Persian text", () => {
      const raw = parse(load("reel.yaml"));
      const source = readdirSync(archive).find((file) => file.startsWith(n + "-"))!;
      assert.deepEqual(raw, parse(readFileSync(archive + source + "/reel.yaml", "utf8")));
      const spec = ReelSpec.parse(raw);
      const time = Timing.parse(read("timing")),
        caps = read("audio/captions");
      const plan = storyboard.parse(read("plan")),
        edit = EditFile.parse(read("edit"));
      assert.deepEqual(computeTiming(spec, read("audio/vo_words")), { timing: time, captions: caps });
      assert.equal(plan.scene, raw.scene);
      assert.ok(places[plan.scene]);
      assert.deepEqual(
        time.beats.map((b) => b.id),
        plan.beats.map((b) => b.id),
      );
      assert.deepEqual(
        time.beats.map((b) => b.id),
        edit.shots.map((s) => s.beat),
      );
      assert.equal(edit.caption?.style, "none");
      const titles = edit.overlays!.filter((o) => o.type === "translation" && o.detail);
      assert.equal(titles.length, time.beats.length);
      for (const [i, b] of time.beats.entries()) {
        const s = plan.beats[i];
        assert.deepEqual(raw.beats[i].view, s.view);
        assert.deepEqual(s.marker, [titles[i].from - b.start_frame, titles[i].from - b.start_frame + titles[i].frames]);
        assert.deepEqual(
          s.words,
          caps.slice(...b.words!).map((w: { start: number }) => Math.round(w.start * 30) - b.start_frame),
        );
        for (let k = 0; k < b.frames; k += 5) {
          const f = shotTime(time, plan, b.start_frame + k);
          assert.equal(f.id, b.id);
          assert.ok(f.cam.w > 0 && Number.isFinite(f.cam.x + f.cam.y));
        }
      }
      const phrases = edit.overlays!.filter((o) => o.type === "translation" && !o.detail);
      let count = 0,
        end = 0;
      for (const o of edit.overlays!) {
        assert(o.type === "translation");
        assert(o.x - o.width / 2 >= SAFE.x0 && o.x + o.width / 2 <= SAFE.x1);
        assert(o.y - o.height / 2 >= SAFE.y0 && o.y + o.height / 2 <= SAFE.y1);
        if (!o.detail) {
          assert.equal(o.from, end);
          end = o.from + o.frames;
          for (const w of o.words) {
            assert.equal(w.text, caps[count].text);
            assert.equal(o.from + w.at, Math.round(caps[count].start * 30));
            assert.ok(w.at < o.frames);
            count++;
          }
        }
      }
      assert.equal(end, time.total_frames);
      assert.equal(count, caps.length);
      assert(phrases.length > 45);
      assert.equal(edit.sfx?.filter((c) => c.src === "audio/ambient.wav").length, 1);
      assert(edit.sfx?.every((cue) => cue.at >= 0 && cue.at < end));
    });
  }
});
