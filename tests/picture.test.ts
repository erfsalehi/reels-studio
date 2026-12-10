import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { measurePicture, pictureNotes, PICTURE_LIMITS, type PictureStats } from "../src/lib/picture";

const W = 90;
const H = 160;
/** A W x H RGB picture from a function of the pixel. */
function picture(at: (x: number, y: number) => [number, number, number]): Uint8Array {
  const out = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out.set(at(x, y), (y * W + x) * 3);
  return out;
}

describe("measurePicture", () => {
  test("one flat colour: no information, no edges, no contrast", () => {
    assert.deepEqual(measurePicture(picture(() => [40, 120, 60]), W, H), { entropy: 0, dominant: 1, edges: 0, contrast: 0 });
  });

  test("two halves: one bit, half the frame each, full contrast, edges only along the seam", () => {
    const s = measurePicture(picture((x) => (x < W / 2 ? [0, 0, 0] : [255, 255, 255])), W, H);
    assert.equal(s.entropy, 1);
    assert.equal(s.dominant, 0.5);
    assert.ok(Math.abs(s.contrast - 255) < 1e-6);
    assert.equal(s.edges, (H - 1) / ((W - 1) * (H - 1))); // one column of the grid touches the seam
  });

  test("a checkerboard is all edges", () => {
    assert.equal(measurePicture(picture((x, y) => ((x + y) % 2 ? [255, 255, 255] : [0, 0, 0])), W, H).edges, 1);
  });

  test("a step smaller than 12/255 in luminance is not an edge", () => {
    assert.equal(measurePicture(picture((x) => (x < W / 2 ? [100, 100, 100] : [110, 110, 110])), W, H).edges, 0);
  });
});

describe("pictureNotes", () => {
  const ok: PictureStats = { entropy: 6, dominant: 0.12, edges: 0.3, contrast: 160 };

  test("a normal frame is one line of numbers and no warning", () => {
    const lines = pictureNotes([{ frame: 0, stats: ok }]);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /NOTE {2}picture, frame 0 .*colours 6\.0 bits, one colour 12%, edges 0\.30, contrast 160/);
  });

  test("each number past its limit gets its own warning", () => {
    const bare: PictureStats = { entropy: PICTURE_LIMITS.entropy - 0.5, dominant: 0.7, edges: 0.01, contrast: 20 };
    const lines = pictureNotes([{ frame: 12, stats: bare }]);
    assert.equal(lines.filter((l) => l.includes("WARN")).length, 4);
  });

  test("a number exactly on its limit does not warn", () => {
    const edge: PictureStats = { entropy: PICTURE_LIMITS.entropy, dominant: PICTURE_LIMITS.dominant, edges: PICTURE_LIMITS.edges, contrast: PICTURE_LIMITS.contrast };
    assert.equal(pictureNotes([{ frame: 0, stats: edge }]).length, 1);
  });
});
