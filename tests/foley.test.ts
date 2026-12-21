import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { resolveFoley, run } from "../src/cli/commands/foley";
import { loadEditFile, loadReelSpec, loadTiming } from "../src/lib/spec";
import { computeTiming } from "../src/lib/timing";
import { shotTime } from "../src/three/chetoori/clock";
import { basketState } from "../src/three/chetoori/library-machines";
import { storyboard } from "../src/three/chetoori/schema";
import { makeSpec, wordsFor } from "./helpers";

const testBank: Record<string, [number, string]> = { drops: [5, "drops in a cave"] };
const beat = { id: "water", vo: "one two three" };
const cue = { sound: "drops", beat: "water", gainDb: -21 };
const spec = makeSpec([beat], { foley: { cues: [cue, { ...cue, word: 1, offset: -0.05, seed: 55 }] } });
const { timing, captions } = computeTiming(spec, wordsFor(beat.vo));

test("local cues follow either a beat or a word, with per-take seeds", () => {
  const [a, b] = resolveFoley(spec, timing, captions, testBank);
  assert.equal(a.at, 0);
  assert.equal(b.at, captions[1].start - 0.05);
  assert.equal(a.model, "stable");
  assert.match(a.file, /drops-38\.wav$/);
  assert.match(b.file, /drops-55\.wav$/);
});

test("missing sounds, stale timing, invalid trim and bad word indices stop the mix", async () => {
  for (const bad of [{ beat: "nope" }, { word: 3 }, { trim: 6 }, { sound: "other" }, { offset: -2 }, { offset: 120 }]) {
    const modified = makeSpec([beat], { foley: { cues: [{ ...cue, ...bad }] } });
    assert.throws(() => resolveFoley(modified, timing, captions, testBank));
  }
  assert.throws(() => resolveFoley(spec, { ...timing, beats: [] }, captions, testBank));
  assert.throws(() => makeSpec([beat], { foley: { cues: [{ ...cue, sound: "../invalid" }] } }));
  await assert.rejects(run(["--generate", "waterfall", "--model", "cloud", "--dry-run"]));
  assert.equal(await run(["--generate", "drops,paper", "--dry-run"]), 0);
});

test("library revision preserves the recorded script and replaces the old effects with one synced stereo bed", () => {
  const dir = "reels/chetoori-38";
  const s = loadReelSpec(dir),
    edit = loadEditFile(dir);
  assert.deepEqual(
    s.beats.map((b) => b.vo),
    loadReelSpec("reels/chetoori-24").beats.map((b) => b.vo),
  );
  assert.deepEqual(
    edit.sfx?.map((c) => c.src),
    ["audio/ambient.wav"],
  );
  assert.equal(edit.vo, "audio/vo.wav");
  const definitions = Object.assign(
    {},
    ...["core", "texture"].map((n) => JSON.parse(readFileSync("scripts/foley/" + n + ".json", "utf8"))),
  );
  const cues = resolveFoley(s, loadTiming(dir), JSON.parse(readFileSync(dir + "/audio/captions.json", "utf8")), definitions);
  assert.equal(cues.filter((c) => c.sound === "stamp").length, 1);
  assert.ok(cues.every((c) => c.model === "stable" && c.sound !== "fan"));
});

test("the cable unwinds to the floor before a new book comes up and then holds", () => {
  const dir = "reels/chetoori-38",
    t = loadTiming(dir),
    p = storyboard.parse(JSON.parse(readFileSync(dir + "/plan.json", "utf8")));
  const section = t.beats.find((b) => b.id === "stamp")!;
  const state = (u: number) => basketState(shotTime(t, p, section.start_frame + Math.round((section.frames - 1) * u)));
  assert.equal(state(0).height, 449);
  assert.equal(state(0.35).loaded, 0);
  assert.equal(state(0.46).height, 31);
  assert.equal(state(0.7).loaded, 1);
  assert.equal(state(1).height, 449);
  for (let j = 0; j < section.frames; j++) {
    const c = state(j / (section.frames - 1));
    assert.ok(c.height >= 31 && c.height <= 449);
    if (c.loaded > 0 && c.loaded < 1) assert.equal(c.height, 31);
  }
});
