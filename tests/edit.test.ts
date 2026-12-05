import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CAPTION, EditFile, StylePack } from "../src/schema";
import { mergeCaption, resolveEdit } from "../src/lib/edit";
import { computeTiming } from "../src/lib/timing";
import { makeSpec, wordsFor } from "./helpers";

const spec = makeSpec(
  [
    { id: "intro", vo: "", hold_s: 1 },
    { id: "b1", vo: "one two", emphasis: ["two"] },
    { id: "b2", vo: "three four", emphasis: ["Four"] },
  ],
  {
    captions: { style: "subtitle", emphasis_color: "#FF0000", font_size: 70 },
    on_screen_text: [
      { text: "HELLO", beat: "b1", at_s: 0.2, animate: "slam" },
      { text: "BYE", beat: "b2", for_s: 0.5 },
    ],
  },
);
const { timing, captions } = computeTiming(spec, wordsFor("one two three four"));
const style = StylePack.parse({ name: "cartoon", caption: { font: "Bangers", y: 1100, emphasisColor: "#00FF00" } });

test("beat-linked shots take their frames from timing; several beats are summed", () => {
  const edit = EditFile.parse({
    shots: [
      { type: "color", color: "#000", beat: "intro" },
      { type: "image", src: "frames/a.png", beat: ["b1", "b2"] },
    ],
    vo: "audio/vo.wav",
    captions: "audio/captions.json",
    emphasis: ["one", "TWO"],
  });
  const files: string[] = [];
  const props = resolveEdit({ edit, dir: "/reel", spec, style, timing, readCaptions: (f) => (files.push(f), captions) });
  assert.deepEqual(props.shots.map((s) => s.frames), [30, timing.total_frames - 30]);
  assert.equal(props.shots.reduce((n, s) => n + s.frames, 0), timing.total_frames);
  assert.deepEqual(props.captions, captions);
  assert.match(files[0].split("\\").join("/"), /\/reel\/audio\/captions\.json$/);
  assert.equal(props.voStartFrame, 30);
  // Edit emphasis first, then beat emphasis, de-duplicated by normalised form.
  assert.deepEqual(props.emphasis, ["one", "TWO", "Four"]);
});

test("caption style merges DEFAULT < style pack < reel.yaml < edit", () => {
  const merged = mergeCaption(style, spec, { fontSize: 64 });
  assert.deepEqual(merged, {
    ...DEFAULT_CAPTION,
    font: "Bangers", // style pack
    y: 1100, // style pack (reel.yaml does not set y)
    style: "subtitle", // reel.yaml
    emphasisColor: "#FF0000", // reel.yaml beats style pack
    fontSize: 64, // edit beats reel.yaml
  });
  assert.deepEqual(mergeCaption(), DEFAULT_CAPTION);
});

test("on_screen_text becomes text overlays timed from its beat, in the look's caption font", () => {
  const edit = EditFile.parse({ shots: [{ type: "color", color: "#000", frames: timing.total_frames }], voStartFrame: 5 });
  const props = resolveEdit({ edit, dir: "/reel", spec, timing });
  const b1 = timing.beats[1];
  const b2 = timing.beats[2];
  assert.deepEqual(props.overlays, [
    { type: "text", text: "HELLO", from: b1.start_frame + 6, frames: b1.start_frame + b1.frames - (b1.start_frame + 6), animate: "slam", font: DEFAULT_CAPTION.font },
    { type: "text", text: "BYE", from: b2.start_frame, frames: 15, font: DEFAULT_CAPTION.font },
  ]);
  assert.equal(props.voStartFrame, 5); // the edit's own value wins
});

test("a beat-linked shot without timing is an error", () => {
  const edit = EditFile.parse({ shots: [{ type: "color", color: "#000", beat: "b1" }] });
  assert.throws(() => resolveEdit({ edit, dir: "/reel" }), /timing\.json is missing/);
});
