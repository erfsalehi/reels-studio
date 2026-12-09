import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { measureMatte, subjectChecks, type MatteStats } from "../src/lib/matte";

/** A w x h RGB matte with one rectangle [x0, x1) x [y0, y1) in channel `c` (0 red, 1 green, 2 blue). */
function matte(w: number, h: number, x0: number, y0: number, x1: number, y1: number, c = 0, into: Uint8Array = new Uint8Array(w * h * 3)): Uint8Array {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) into[(y * w + x) * 3 + c] = 255;
  return into;
}
const stats = (height: number, inside = 1, area = 0.05): MatteStats => ({ height, inside, area });

describe("measureMatte", () => {
  test("an empty matte has no subject", () => {
    assert.deepEqual(measureMatte(new Uint8Array(108 * 192 * 3), 108, 192), { height: 0, inside: 0, area: 0 });
  });

  test("height is the bounding box over the frame height", () => {
    // 108x192 is the frame at 1/10: the safe zone is x 9-99, y 25-142
    const s = measureMatte(matte(108, 192, 40, 50, 60, 114), 108, 192);
    assert.equal(s.height, 64 / 192);
    assert.equal(s.inside, 1);
    assert.equal(s.area, (20 * 64) / (108 * 192));
  });

  test("area below the safe zone counts as outside", () => {
    // rows 100-180: 42 rows inside (100-141), 38 outside
    const s = measureMatte(matte(108, 192, 40, 100, 60, 180), 108, 192);
    assert.equal(s.inside, 42 / 80);
  });

  test("subjects in the same channel measure as one, from the top of one to the bottom of the other", () => {
    const g = matte(108, 192, 20, 30, 30, 50);
    matte(108, 192, 70, 100, 80, 120, 0, g);
    assert.equal(measureMatte(g, 108, 192).height, 90 / 192);
  });

  test("subjects in different channels are measured apart: the tallest one counts", () => {
    const g = matte(108, 192, 20, 30, 30, 50, 0);
    matte(108, 192, 70, 100, 80, 130, 1, g);
    const s = measureMatte(g, 108, 192);
    assert.equal(s.height, 30 / 192);
    assert.equal(s.area, (10 * 20 + 10 * 30) / (108 * 192));
  });
});

describe("subjectChecks", () => {
  const frames = (...h: number[]) => h.map((height, i) => ({ frame: i * 10, stats: height ? stats(height) : { height: 0, inside: 0, area: 0 } }));

  test("a shot with no subject is skipped, not failed", () => {
    const r = subjectChecks(frames(0, 0, 0));
    assert.equal(r.length, 1);
    assert.equal(r[0].passed, null);
  });

  test("the size rule needs most of the sampled frames", () => {
    assert.equal(subjectChecks(frames(0.1, 0.4, 0.5))[0].passed, true);
    assert.equal(subjectChecks(frames(0.1, 0.2, 0.5))[0].passed, false);
    assert.match(subjectChecks(frames(0.1, 0.2, 0.5))[0].detail, /f0 10%, f10 20%, f20 50% \(1 of 3 frames, need 2\)/);
  });

  test("a frame without the subject counts against the size rule", () => {
    assert.equal(subjectChecks(frames(0, 0, 0.6))[0].passed, false);
  });

  test("a subject mostly outside the safe zone fails", () => {
    const r = subjectChecks([{ frame: 0, stats: stats(0.5, 0.3) }, { frame: 9, stats: stats(0.5, 0.9) }]);
    assert.equal(r[0].passed, true);
    assert.equal(r[1].passed, false);
  });
});
