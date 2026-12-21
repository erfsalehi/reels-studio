import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { EditFile, Timing, SAFE, type TranslationOverlay } from "../src/schema";
import { resolveEdit } from "../src/lib/edit";

const dir = "reels/silo-fa";
const json = (name: string) => JSON.parse(readFileSync(dir + "/" + name + ".json", "utf8"));
const edit = EditFile.parse(json("edit"));
const timing = Timing.parse(json("timing"));
const props = resolveEdit({ dir, edit, timing });
const plates = (props.overlays ?? []).filter((o): o is TranslationOverlay => o.type === "translation");

test("silo dub keeps the full single source shot and all 2,127 frames", () => {
  assert.equal(props.shots.length, 1);
  assert.equal(props.shots[0].frames, 2127);
  assert.equal(timing.total_frames, 2127);
  assert.equal(props.shots[0].type, "video");
  assert.equal(props.caption?.style, "none");
  assert.equal(props.vo, "audio/vo.wav");
});
test("localization covers every caption frame, including breaths, and follows the Persian word timings", () => {
  const groups = plates.filter((o) => !o.detail);
  let next = 0;
  for (const p of groups) {
    assert.equal(p.from, next);
    next += p.frames;
    assert.ok(p.words.every((w) => w.at < p.frames));
  }
  assert.equal(next, timing.total_frames);
  assert.deepEqual(
    groups.flatMap((g) => g.words.map((w) => [w.text, g.from + w.at])),
    props.captions!.map((w) => [w.text, Math.round(w.start * 30)]),
  );
});
test("nine source labels are localized and all translation plates stay inside the safe area", () => {
  const callouts = plates.filter((p) => p.detail);
  assert.equal(callouts.length, 9);
  for (const p of plates) {
    assert.ok(p.x - p.width / 2 >= SAFE.x0 && p.x + p.width / 2 <= SAFE.x1);
    assert.ok(p.y - p.height / 2 >= SAFE.y0 && p.y + p.height / 2 <= SAFE.y1);
    assert.ok(p.from + p.frames <= timing.total_frames);
    assert.doesNotMatch(p.words.map((w) => w.text).join(" ") + (p.detail ?? ""), /[a-z]/i);
  }
});
